"use client";
import React, { useMemo } from 'react';
import { ShieldCheck, Lock, Layers, Cpu, AlertTriangle } from 'lucide-react';
import { STARTING_POINTS, buildStartingPoints, startingPointInputFrom } from '@/lib/startingPoints';

interface GovernanceSupplementProps {
  // From the Quad answers and the saved scope (see lib/cockpitFigures.ts and /api/admin/capstone).
  evidence?: { gaps: number } | null;
  capstone?: any | null;
  orgName?: string;
}

export function GovernanceSupplementView({
  evidence,
  capstone,
  orgName = "TARGET SPECIFICATION"
}: GovernanceSupplementProps) {

  const cards = useMemo(
    () => buildStartingPoints(startingPointInputFrom(evidence, capstone)),
    [evidence, capstone]
  );

  return (
    <div className="border border-slate-200 bg-white p-6 md:p-8 rounded-lg shadow-sm space-y-6 font-sans text-slate-700 mt-8 text-left">

      {/* HEADER SECTION */}
      <div className="border-b border-slate-100 pb-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-[10px] font-mono text-slate-500 font-bold tracking-wider block uppercase">// PRE-AUTOMATION AI CONTROL PLANE</span>
          <h3 className="text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight mt-1">
            {STARTING_POINTS.heading}
          </h3>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">{STARTING_POINTS.intro}</p>
          <p className="text-xs text-slate-500 font-mono mt-2">
            Entity: {orgName} // {STARTING_POINTS.signOff}
          </p>
        </div>
        <div className="bg-slate-100 border border-slate-200 px-3.5 py-1.5 font-mono text-xs text-slate-800 font-bold rounded-md tracking-wider uppercase flex items-center gap-2 shrink-0">
          <ShieldCheck size={16} className="text-slate-600" /> {STARTING_POINTS.badge}
        </div>
      </div>

      {/* THE THREE STARTING POINTS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs" data-testid="starting-points">
        {cards.map((c) => (
          <div key={c.title} className="border border-slate-200 bg-slate-50 p-4 rounded-md">
            <span className="text-[10px] font-mono text-slate-500 font-bold uppercase block">{c.title}</span>
            <p className="text-slate-800 leading-relaxed mt-1.5">{c.text}</p>
          </div>
        ))}
      </div>

      {/* SYSTEM CONTROL TARGETS */}
      <div className="space-y-3 pt-3 border-t border-slate-100">
        <h4 className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
          <Layers size={14} className="text-slate-900" /> Purview & API Ingestion Contracts
        </h4>
        <div className="space-y-3 font-sans text-xs text-slate-700">
          <div className="flex items-start gap-3 border border-slate-200 bg-slate-50 p-4 rounded-md">
            <Lock size={16} className="text-slate-900 shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-900 font-bold block uppercase font-mono text-[11px] mb-1">Ingestion Contract Gate (Purview / DLP)</strong>
              Enforces automated sensitivity labeling across all downstream AI model context stores before data ingestion.
            </div>
          </div>
          <div className="flex items-start gap-3 border border-slate-200 bg-slate-50 p-4 rounded-md">
            <Cpu size={16} className="text-slate-900 shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-900 font-bold block uppercase font-mono text-[11px] mb-1">Microservice Adapter Decoupling</strong>
              Isolates sliding third-party API data payloads through abstract serialization interfaces to prevent runtime model degradation.
            </div>
          </div>
        </div>
      </div>

      {/* FAILURE BEHAVIOR */}
      <div className="space-y-2 pt-3 border-t border-slate-100 font-mono text-xs text-slate-600">
        <div className="flex items-center gap-2 text-slate-900 font-bold uppercase tracking-wider text-[11px]">
          <AlertTriangle size={14} className="text-amber-600" /> Failure & Recovery Behavior Protocol
        </div>
        <p className="font-sans leading-relaxed text-xs font-normal">{STARTING_POINTS.failure}</p>
      </div>

    </div>
  );
}
