"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { generatePdf } from '../../lib/generatePdf';
import { deriveDynamicDiagnosticSnapshot } from '../../lib/playbookExportAdapter';
import { 
  Terminal, Briefcase, Download, ShieldAlert, 
  CheckCircle, Eye, EyeOff, BarChart2, FileText
} from 'lucide-react';
import { GovernanceSupplementView } from '@/components/GovernanceSupplementView';
import { computeEvidenceFigures } from '@/lib/cockpitFigures';

interface AnomalyRemediationNode {
  title: string;
  scope: string;
  business_impact: string;
  root_cause_technical: string;
  technical_runbook: string[];
  root_cause_operational: string;
  operational_playbook: string[];
  investment_tier: string;
}

// The page reads one audit by its id, through the admin-only server routes. Nothing about the
// client (answers, scores, dollars) travels in the web address.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function sendWithSession(url: string) {
  let token: string | undefined;
  try {
    const { data } = await supabase.auth.getSession();
    token = data?.session?.access_token;
  } catch {
    token = undefined;
  }
  return fetch(url, { cache: 'no-store', headers: token ? { Authorization: `Bearer ${token}` } : {} });
}

export default function SOWBuilderStandalone() {
  const [diagnosticData, setDiagnosticData] = useState<any>(null);
  const [capstone, setCapstone] = useState<any>(null);
  const [error, setError] = useState('');
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [selectedDirectives, setSelectedDirectives] = useState<string[]>([]);
  const [includeGovernance, setIncludeGovernance] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const auditId = new URLSearchParams(window.location.search).get('audit') || '';
    let cancelled = false;

    (async () => {
      try {
        const who = await sendWithSession('/api/admin/whoami');
        if (!who.ok) {
          if (!cancelled) setNeedsSignIn(true);
          return;
        }
        if (!UUID_RE.test(auditId)) {
          if (!cancelled) setError('Open this page from the Quad cockpit so it knows which audit to load.');
          return;
        }
        const res = await sendWithSession(`/api/admin/quad-audit?id=${encodeURIComponent(auditId)}`);
        const body = res.ok ? await res.json() : null;
        const audit = body?.audit;
        if (!audit) {
          if (!cancelled) setError('That audit could not be loaded.');
          return;
        }
        let cap: any = null;
        try {
          const capRes = await sendWithSession(`/api/admin/capstone?auditId=${encodeURIComponent(auditId)}`);
          if (capRes.ok) cap = (await capRes.json())?.capstone ?? null;
        } catch {
          cap = null;
        }
        if (cancelled) return;
        setCapstone(cap);
        setDiagnosticData({
          org: audit.org_name || 'Target Organization',
          sector: audit.sector || '',
          ans: audit.raw_responses && typeof audit.raw_responses === 'object' ? audit.raw_responses : {},
        });
        setError('');
      } catch (err) {
        console.error(err);
        if (!cancelled) setError('That audit could not be loaded.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Counts taken straight from the saved Quad answers. No benchmark, no made-up score.
  const evidence = useMemo(() => (diagnosticData ? computeEvidenceFigures(diagnosticData.ans) : null), [diagnosticData]);

  // DYNAMIC SECTION 6 QUAD-NODE MATRIX SNAPSHOT
  const diagnosticSnapshot = useMemo(() => {
    if (!diagnosticData) return null;

    const rawResponses =
      diagnosticData.ans && typeof diagnosticData.ans === 'object' && !Array.isArray(diagnosticData.ans)
        ? diagnosticData.ans
        : {};

    return deriveDynamicDiagnosticSnapshot({
      companyName: (diagnosticData.org || 'Target Organization').replace(/_/g, ' '),
      sector: String(diagnosticData.industry || diagnosticData.sector || 'SERVICES'),
      rawResponses,
      readinessValue: 0,
      wasteTaxValue: 0,
      promiseGapValue: 0,
      activeStabilizationFocus: 'Active Stabilization [Primary focus: containment of repeat operational rework]',
      unmanagedDriftImpact:
        'Without verification gates and workflow stabilization criteria, Phase 02 automation may increase the probability of repeat rework and downstream reporting inconsistency.',
    });
  }, [diagnosticData]);

  // PRE-AUTOMATION AI READINESS TRACKS
  const activeRemediations = useMemo((): AnomalyRemediationNode[] => {
    if (!diagnosticData) return [];
    const entries: AnomalyRemediationNode[] = [];

    entries.push({
      title: "Track 01: Pipeline Hardening & Schema Drift Insulation",
      scope: "Pre-Automation Data Foundation & Context Isolation",
      business_impact: "Prevents model hallucinations and silent pipeline breaks caused by third-party API mutations.",
      root_cause_technical: "Unmapped third-party software updates and schema shifts inject unstructured noise directly into internal application interfaces.",
      technical_runbook: [
        "Context Isolation Gate: Deploy interface proxies to sanitize third-party data payloads before model ingestion.",
        "Ingestion Contracts: Enforce code-level validation rules so automated agents never receive corrupted schemas.",
        "Integration SLA Enforcement: Contractually mandate breaking-change notification windows in all vendor service agreements."
      ],
      root_cause_operational: "Lack of pre-automation guardrails allows third-party vendor updates to trigger silent workflow breakdowns without structural warning.",
      operational_playbook: [
        "Architecture Governance Board: Establish an internal AI Steering Committee to review third-party schema changes before deployment.",
        "SLA Contract Updates: Insert mandatory breaking-change notification requirements into Master Service Agreements.",
        "Capacity Reallocation: Mandate reallocating 15% of operational sprint metrics strictly to platform insulation."
      ],
      investment_tier: "Phase 01 Alignment"
    });

    entries.push({
      title: "Track 02: Telemetry Decoupling & Oversight Optimization",
      scope: "Automation Telemetry Control & Validation Fatigue Suppression",
      business_impact: "Suppresses alert desensitization and ensures executives only sign off on critical exceptions.",
      root_cause_technical: "Unfiltered operational alert noise floods monitoring channels, desensitizing infrastructure responses and masking critical signals.",
      technical_runbook: [
        "Telemetry Noise Suppression: Configure sliding window aggregation rules to silence repeating background traces and eliminate alert exhaustion.",
        "Human-in-the-Loop Thresholds: Define explicit escalation boundaries where automated workflows pause and request managerial sign-off.",
        "Systemic Noise Audits: Implement automatic filtering hooks to continuously prune legacy tracking rule sets."
      ],
      root_cause_operational: "Engineering staff exhaust manual labor cycles firefighting unprioritized operational alerts, driving burnout and response lag.",
      operational_playbook: [
        "Actionable Alert Standards: Enforce strict actionable-alert guidelines across all executive and operational dashboards.",
        "On-Call Rotation Redesign: Restructure internal escalation rotation thresholds to eliminate team burnout patterns.",
        "Eliminate Tribal Workflows: Replace undocumented firefighting loops with version-controlled operational runbooks."
      ],
      investment_tier: "Phase 02 Alignment"
    });

    return entries;
  }, [diagnosticData]);

  useEffect(() => {
    if (activeRemediations.length > 0 && selectedDirectives.length === 0) {
      setSelectedDirectives(activeRemediations.map((r: AnomalyRemediationNode) => r.title));
    }
  }, [activeRemediations, selectedDirectives.length]);

  const filteredRemediations = useMemo((): AnomalyRemediationNode[] => {
    return activeRemediations.filter((r: AnomalyRemediationNode) => selectedDirectives.includes(r.title));
  }, [activeRemediations, selectedDirectives]);

  const toggleDirective = (title: string) => {
    setSelectedDirectives(prev => prev.includes(title) ? prev.filter(t => t !== title) : [...prev, title]);
  };

  const handleDownloadPDF = async () => {
    if (!diagnosticData || filteredRemediations.length === 0) return;
    setIsGeneratingPdf(true);
    try {
      const blob = await generatePdf({
        company: (diagnosticData.org || 'Target Organization').replace(/_/g, ' '),
        sector: String(diagnosticData.industry || diagnosticData.sector || 'ENTERPRISE CONTROL PLANE'),
        nodeMatrix: diagnosticSnapshot?.nodeMatrix,
        evidence,
        capstone,
        directives: filteredRemediations.map((r: AnomalyRemediationNode) => ({
          title: r.title,
          scope: r.scope,
          businessImpact: r.business_impact,
        })),
      });
      const downloadUrl = window.URL.createObjectURL(blob);
      const linkAnchor = document.createElement('a');
      linkAnchor.href = downloadUrl;
      linkAnchor.download = `BMR_SOLUTIONS_SOW_${diagnosticData.org || 'EXPORT'}.pdf`;
      document.body.appendChild(linkAnchor);
      linkAnchor.click();
      linkAnchor.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (pdfError) {
      console.error(pdfError);
    }
    setIsGeneratingPdf(false);
  };

  return (
    <div className="bg-slate-50 min-h-screen text-slate-900 font-sans p-6 md:p-12 text-left">
      <main className="max-w-7xl mx-auto space-y-8">
        
        <div className="border-b border-slate-200 pb-6 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
              Statement of Work <span className="text-slate-500 font-normal">Builder</span>
            </h1>
            <span className="text-xs font-mono font-medium text-slate-500 tracking-wider block mt-2">
              BMR Solutions // Closing The Promise Gap(TM) // Pre-Automation Control Plane
            </span>
          </div>

          {diagnosticData && (
            <div className="flex flex-col sm:flex-row items-stretch gap-3 w-full lg:w-auto">
              <button
                onClick={handleDownloadPDF}
                disabled={isGeneratingPdf || filteredRemediations.length === 0}
                className="bg-slate-900 text-white font-sans font-bold px-6 py-3 rounded-md text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer shadow-sm border-none"
              >
                <Download size={14} /> {isGeneratingPdf ? "Generating SOW..." : "Export SOW Dossier (PDF)"}
              </button>
            </div>
          )}
        </div>

        {needsSignIn && (
          <div className="border border-slate-200 bg-white p-6 text-slate-600 text-sm font-sans rounded-md shadow-sm space-y-2">
            <p className="font-mono uppercase font-bold text-xs text-slate-900 tracking-wider">Admin sign-in required</p>
            <p>Sign in on the dashboard, then reopen this page.</p>
            <a href="/admin/dashboard" className="inline-block text-xs underline">Go to the dashboard sign-in</a>
          </div>
        )}

        {error && (
          <div className="border border-slate-200 bg-white p-6 flex items-start gap-3 text-slate-600 text-sm font-sans rounded-md shadow-sm">
            <ShieldAlert size={20} className="text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-mono uppercase font-bold text-xs text-slate-900 tracking-wider mb-1">Audit not loaded</p>
              {error}
            </div>
          </div>
        )}

        {diagnosticData && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
            
            <div className="lg:col-span-1 border border-slate-200 bg-white p-6 rounded-lg shadow-sm space-y-6 text-xs">
              <div>
                <span className="text-[10px] font-mono block text-slate-500 uppercase tracking-wider font-bold mb-1">// SOW Control Panel</span>
                <h4 className="text-slate-900 text-xs font-bold uppercase tracking-wider mb-3">Remediation Tracks</h4>
                <div className="space-y-2">
                  {activeRemediations.map((rem: AnomalyRemediationNode) => {
                    const isActive = selectedDirectives.includes(rem.title);
                    return (
                      <button
                        key={rem.title}
                        onClick={() => toggleDirective(rem.title)}
                        className={`w-full text-left p-3 border rounded-md font-mono font-bold tracking-tight text-xs transition-all flex items-center justify-between cursor-pointer ${
                          isActive ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <span className="truncate pr-2">{rem.title}</span>
                        {isActive ? <Eye size={12} className="text-emerald-400 shrink-0" /> : <EyeOff size={12} className="shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <span className="text-[10px] font-mono block text-slate-500 uppercase tracking-wider font-bold mb-2">// Governance Supplement</span>
                <button
                  onClick={() => setIncludeGovernance(prev => !prev)}
                  className={`w-full text-left p-3 border rounded-md font-mono font-bold tracking-tight text-xs transition-all flex items-center justify-between cursor-pointer ${
                    includeGovernance ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <span className="truncate pr-2 flex items-center gap-1.5">
                    <FileText size={12} className="shrink-0" /> Governance Supplement
                  </span>
                  {includeGovernance ? <CheckCircle size={12} className="text-emerald-400 shrink-0" /> : <EyeOff size={12} className="shrink-0" />}
                </button>
              </div>
            </div>

            <div className="lg:col-span-3 space-y-6">
              
              <div className="border border-slate-200 bg-white p-6 rounded-lg shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-mono text-xs text-slate-600">
                <div>
                  <span className="text-[10px] block text-slate-500 uppercase tracking-wider font-bold mb-1">// Target Organization</span>
                  <strong className="text-slate-900 text-lg font-sans font-bold tracking-tight break-words">{diagnosticData.org?.replace(/_/g, ' ')}</strong>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-[10px] block text-slate-500 uppercase tracking-wider font-bold mb-1">// Status</span>
                  <span className="text-emerald-700 font-bold tracking-wider uppercase flex items-center sm:justify-end gap-1.5">
                    <CheckCircle size={14} className="shrink-0" /> Audit record loaded
                  </span>
                </div>
              </div>

              {evidence && (
                <div className="border border-slate-200 bg-white p-6 rounded-lg shadow-sm grid grid-cols-1 md:grid-cols-3 gap-6 font-mono text-xs">
                  <div className="md:col-span-3 border-b border-slate-100 pb-2 flex items-center gap-2">
                    <BarChart2 size={14} className="text-slate-900 shrink-0" />
                    <span className="text-slate-900 font-bold tracking-wider text-[11px] uppercase">// Evidence Summary</span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">Answers recorded</span>
                    <div className="mt-1 text-2xl font-sans font-bold text-slate-900">{evidence.answered}</div>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">Answers marked C or D</span>
                    <div className="mt-1 text-2xl font-sans font-bold text-slate-900">{evidence.gaps}</div>
                    <p className="text-[10px] text-slate-400 tracking-tight mt-1 uppercase">These describe a gap</p>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">Evidence quality</span>
                    <div className="mt-1 text-2xl font-sans font-bold text-slate-900">
                      {evidence.quality.audited} <span className="text-base font-normal text-slate-500">of {evidence.quality.total} rest on audited records</span>
                    </div>
                  </div>
                </div>
              )}

              {filteredRemediations.length === 0 && (
                <div className="p-12 border border-dashed border-slate-200 text-center text-slate-500 text-sm font-sans font-medium rounded-lg bg-white">
                  No remediation tracks selected. Select options in the left control panel to build the SOW scope.
                </div>
              )}

              <div className="space-y-6">
                {filteredRemediations.map((anomaly: AnomalyRemediationNode, idx: number) => (
                  <div key={idx} className="border border-slate-200 bg-white p-6 md:p-8 rounded-lg shadow-sm space-y-6">
                    <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                      <div>
                        <span className="text-[10px] font-mono text-slate-500 block font-bold tracking-wider uppercase mb-1">// Remediation Scope 0{idx + 1}</span>
                        <h2 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight font-sans break-words">{anomaly.title}</h2>
                        <p className="text-xs text-slate-500 font-sans font-medium mt-1">{anomaly.scope}</p>
                      </div>
                      <div className="bg-slate-100 border border-slate-200 text-slate-900 font-mono text-xs px-3.5 py-1.5 font-bold rounded-md tracking-wider uppercase shrink-0">
                        {anomaly.investment_tier}
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 p-4 rounded-md font-sans">
                      <span className="text-[10px] font-mono font-bold text-slate-700 uppercase tracking-wider block mb-1">// Executive Business Impact:</span>
                      <p className="text-xs text-slate-700 font-medium leading-relaxed">{anomaly.business_impact}</p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 font-sans text-sm text-slate-700">
                      <div className="border border-slate-200 bg-slate-50/50 p-5 rounded-md space-y-4">
                        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                          <Terminal size={16} className="text-slate-900 shrink-0" />
                          <h3 className="text-slate-900 font-mono text-xs font-bold uppercase tracking-wider">// Technical Execution Plan</h3>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          <strong className="text-slate-900 block font-bold uppercase tracking-wide text-[10px] font-mono mb-1">Root Cause Profile:</strong>
                          {anomaly.root_cause_technical}
                        </p>
                        <ul className="space-y-3 pt-2">
                          {anomaly.technical_runbook.map((task: string, i: number) => {
                            const [title, description] = task.split(': ');
                            return (
                              <li key={i} className="flex gap-2 items-start text-xs font-medium text-slate-700 leading-relaxed">
                                <span className="text-slate-900 font-mono font-bold shrink-0 mt-0.5">[{i + 1}]</span>
                                <div>
                                  {description ? (
                                    <>
                                      <strong className="text-slate-900 font-bold">{title}: </strong>
                                      <span>{description}</span>
                                    </>
                                  ) : (
                                    <span>{task}</span>
                                  )}
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </div>

                      <div className="border border-slate-200 bg-slate-50/50 p-5 rounded-md space-y-4">
                        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                          <Briefcase size={16} className="text-slate-900 shrink-0" />
                          <h3 className="text-slate-900 font-mono text-xs font-bold uppercase tracking-wider">// Operational Governance Directives</h3>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          <strong className="text-slate-900 block font-bold uppercase tracking-wide text-[10px] font-mono mb-1">Governance Deficit:</strong>
                          {anomaly.root_cause_operational}
                        </p>
                        <ul className="space-y-3 pt-2">
                          {anomaly.operational_playbook.map((task: string, i: number) => {
                            const [title, description] = task.split(': ');
                            return (
                              <li key={i} className="flex gap-2 items-start text-xs font-medium text-slate-700 leading-relaxed">
                                <span className="text-slate-900 font-mono font-bold shrink-0 mt-0.5">[{i + 1}]</span>
                                <div>
                                  {description ? (
                                    <>
                                      <strong className="text-slate-900 font-bold">{title}: </strong>
                                      <span>{description}</span>
                                    </>
                                  ) : (
                                    <span>{task}</span>
                                  )}
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </div>
                  </div>
                ))}

                {includeGovernance && (
                  <GovernanceSupplementView 
                    evidence={evidence}
                    capstone={capstone}
                    orgName={diagnosticData?.org?.replace(/_/g, ' ')}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
