"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { ShieldAlert, CheckCircle2, ArrowRight } from 'lucide-react';
import { forensicQuestions } from '../data/forensicQuestions';

interface ForensicDiagnosticWizardProps {
  companyName: string;
  activePillar: 'IGF' | 'AVS' | 'HAI';
  role?: string;
  persona?: string;
  onComplete: (answers: Record<string, string>) => void;
}

// 🎯 ALIAS NORMALIZER FOR WIZARD TRACK RESOLUTION
export const normalizeTrackRole = (raw?: string): 'EXECUTIVE' | 'TECH_MGMT' | 'OPS_MGMT' | 'SYSTEM_USER' => {
  const r = String(raw || '').toUpperCase().trim();

  // 1. Executive Track Aliases
  if (r.includes('EXEC') || r.includes('STRATEGIC') || r === 'IGF') {
    return 'EXECUTIVE';
  }

  // 2. Technical Track Aliases
  if (r.includes('TECH') || r.includes('DEVOPS') || r === 'AVS') {
    return 'TECH_MGMT';
  }

  // 3. Operations / Managerial Track Aliases
  if (r.includes('OPS') || r.includes('MANAG') || r.includes('MGR') || r === 'HAI') {
    return 'OPS_MGMT';
  }

  // 4. System User / Operator Track Aliases
  if (r.includes('USER') || r.includes('SYS') || r.includes('OPERAT') || r.includes('TERMINAL')) {
    return 'SYSTEM_USER';
  }

  // Baseline Safeguard
  return 'EXECUTIVE';
};

export default function ForensicDiagnosticWizard({
  companyName,
  activePillar,
  role,
  persona,
  onComplete,
}: ForensicDiagnosticWizardProps) {
  const [activeRole, setActiveRole] = useState<string>(persona || role || 'EXECUTIVE');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentStep, setCurrentStep] = useState(0);

  // 📥 GLOBAL MOUNT HYDRATION & SECURE PAIRING (PROPS/URL PRECEDENCE OVER SESSION CACHE)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const emailParam = params.get('email');

      // 🎯 STRICT PRECEDENCE: Explicit props/URL params win over stale session cache
      const explicitRole = persona || role || params.get('role') || params.get('persona');
      const resolvedTrack = normalizeTrackRole(explicitRole || 'EXECUTIVE');

      if (emailParam) {
        window.sessionStorage.setItem('stakeholder_runtime_email', emailParam);
      }

      if (explicitRole) {
        window.sessionStorage.setItem('stakeholder_runtime_role', explicitRole);
        setActiveRole(explicitRole);
      } else {
        const cachedRole = window.sessionStorage.getItem('stakeholder_runtime_role');
        if (cachedRole) setActiveRole(cachedRole);
      }

      setCurrentStep(0);

      const cached = window.sessionStorage.getItem(`quad_cache_${resolvedTrack}`);
      if (cached) {
        try {
          setAnswers(JSON.parse(cached));
        } catch (e) {
          setAnswers({});
        }
      } else {
        setAnswers({});
      }
    }
  }, [activePillar, persona, role]);

  // Each track answers every question written for its role, across all three topic groups.
  // The role is read from the question id (for example IGF-01-EXEC ends in EXEC), which is how the
  // data file labels each question. Executive 21, Tech Mgmt 21, Ops Mgmt 24, Frontline 24: 90 in all,
  // each asked exactly once.
  const activeQuestions = useMemo(() => {
    const rawList = Object.values(forensicQuestions);
    const canonicalKey = normalizeTrackRole(activeRole);

    const ROLE_SUFFIX: Record<string, string> = {
      EXECUTIVE: 'EXEC',
      TECH_MGMT: 'TECH',
      OPS_MGMT: 'MGMT',
      SYSTEM_USER: 'USER',
    };
    const PILLAR_ORDER: Record<string, number> = { IGF: 0, AVS: 1, HAI: 2 };
    const suffix = ROLE_SUFFIX[canonicalKey];

    const filtered = rawList
      .filter(q => String(q.id || '').toUpperCase().endsWith('-' + suffix))
      .sort((a, b) => {
        const pa = PILLAR_ORDER[String(a.pillar || '').toUpperCase()] ?? 9;
        const pb = PILLAR_ORDER[String(b.pillar || '').toUpperCase()] ?? 9;
        if (pa !== pb) return pa - pb;
        return String(a.id).localeCompare(String(b.id));
      });

    if (filtered.length === 0) {
      console.error('[Wizard] No questions found for track', canonicalKey, '(role suffix', suffix + ')');
      return rawList.filter(q => q.pillar?.toUpperCase() === activePillar.toUpperCase());
    }
    return filtered;
  }, [activePillar, activeRole]);

  const currentQuestion = activeQuestions[currentStep];
  const isLastQuestion = currentStep === activeQuestions.length - 1;

  const handleSelectOption = (choiceKey: 'A' | 'B' | 'C' | 'D') => {
    if (!currentQuestion) return;

    const questionId = currentQuestion.id;
    const prefixedKey = `quad_${questionId}`;
    const updatedAnswers: Record<string, string> = { ...answers, [prefixedKey]: choiceKey };
    setAnswers(updatedAnswers);

    if (typeof window !== 'undefined') {
      const trackKey = normalizeTrackRole(activeRole);
      window.sessionStorage.setItem(`quad_cache_${trackKey}`, JSON.stringify(updatedAnswers));
    }

    if (isLastQuestion) {
      onComplete(updatedAnswers);
    } else {
      setCurrentStep(prev => prev + 1);
    }
  };

  if (!currentQuestion) {
    return (
      <div className="w-full max-w-lg border border-slate-200 bg-white p-8 text-center rounded-lg shadow-sm">
        <ShieldAlert size={36} className="text-amber-600 mx-auto mb-4" />
        <h3 className="text-lg font-extrabold text-slate-900 uppercase">Diagnostic Initializing</h3>
        <p className="text-xs text-slate-500 font-mono mt-2">
          Loading matrix questions for track: {activeRole}
        </p>
      </div>
    );
  }

  const trackDisplayLabel = normalizeTrackRole(activeRole).replace('_', ' ');

  return (
    <div className="w-full max-w-3xl border border-slate-200 bg-white p-8 md:p-10 text-left rounded-lg shadow-sm">
      <div className="border-b border-slate-100 pb-5 mb-8 flex justify-between items-center">
        <div>
          <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest block mb-1">
            QUAD NODE DIAGNOSTIC // {trackDisplayLabel} TRACK
          </span>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">{companyName}</h2>
        </div>
        <span className="text-xs font-mono font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded">
          {currentStep + 1} / {activeQuestions.length}
        </span>
      </div>

      <div className="space-y-6">
        <div>
          <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider block mb-2">
            NODE: {currentQuestion.subarea || currentQuestion.pillar}
          </span>
          <p className="text-base font-medium text-slate-900 leading-relaxed">
            {currentQuestion.symptomatic_scenario}
          </p>
        </div>

        <div className="space-y-3 pt-2">
          {Object.entries(currentQuestion.choices || {}).map(([key, choice]: [string, any]) => {
            const choiceTyped = key as 'A' | 'B' | 'C' | 'D';
            const selected = answers[`quad_${currentQuestion.id}`] === choiceTyped;

            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectOption(choiceTyped)}
                className={`w-full p-4 rounded-md border text-left text-xs font-medium transition-colors flex items-start gap-3 cursor-pointer ${
                  selected 
                    ? 'border-slate-900 bg-slate-900 text-white' 
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-400 hover:bg-slate-100'
                }`}
              >
                <span className={`font-mono font-bold px-2 py-0.5 rounded text-[10px] ${
                  selected ? 'bg-slate-800 text-white' : 'bg-slate-200 text-slate-700'
                }`}>
                  {key}
                </span>
                <span className="flex-1 leading-normal">{choice.text}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
