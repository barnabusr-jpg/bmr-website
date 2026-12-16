"use client";
import React, { useState } from 'react';
import { Printer, FileText, Download, Layers, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  computeRegulatoryAuditItems,
  resolveClientIndustry,
  CLIENT_INDUSTRY_OPTIONS,
  analyzeFrictionProfile,
  type ClientIndustry
} from '@/lib/forensicRegulatoryCalculus';
import { generatePdf } from '@/lib/generatePdf';
import { deriveDynamicDiagnosticSnapshot } from '@/lib/playbookExportAdapter';
import { describeScopeSource, type EvidenceFigures } from '@/lib/cockpitFigures';
import { ACTIVITY_COPY } from '@/lib/capstoneCopy';
import ScopeLedgerTable from '@/components/ScopeLedgerTable';

// What the cockpit shows comes from the saved scope and the Quad answers, loaded by the page.
export interface CockpitFigures {
  status: 'loading' | 'ready' | 'unavailable';
  capstone: any | null;
  evidence: EvidenceFigures | null;
}

export interface ForensicMetricsPayload {
  complianceScore?: number;
  annualSalaryLeakage?: number;
  unhedgedLegalExposure?: number;
  multiplier?: number;
  isTierThreeExposure?: boolean;
  regulatoryAlertActive?: boolean;
}

type PersonaKey = 'EXECUTIVE' | 'TECH_MGMT' | 'OPS_MGMT' | 'SYSTEM_USER';

interface ForensicCommandCockpitProps {
  companyName?: string;
  sector?: ClientIndustry | string;
  metrics?: ForensicMetricsPayload;
  completions?: Record<PersonaKey, boolean>;
  responses?: Record<string, any>;
  onSelectSOW?: () => void;
  complianceScore?: number;
  annualSalaryLeakage?: number;
  unhedgedLegalExposure?: number;
  figures?: CockpitFigures;
}

export default function ForensicCommandCockpit({
  companyName = "TARGET SPECIFICATION",
  sector = "CROSS_SECTOR_ENTERPRISE",
  metrics,
  completions,
  responses = {},
  onSelectSOW,
  complianceScore: flatScore = 62,
  annualSalaryLeakage: flatLeakage = 114750,
  unhedgedLegalExposure: flatExposure = 607500,
  figures
}: ForensicCommandCockpitProps) {
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const resolvedIndustry = resolveClientIndustry(sector);
  const matchedIndustryOption = CLIENT_INDUSTRY_OPTIONS.find(o => o.value === resolvedIndustry);
  const displayIndustryLabel = matchedIndustryOption?.label || "Cross-Sector Enterprise";

  const score = metrics?.complianceScore ?? flatScore;
  const leakage = metrics?.annualSalaryLeakage ?? flatLeakage;
  const exposure = metrics?.unhedgedLegalExposure ?? flatExposure;

  // These three still feed the PDF only. The PDF moves to the saved result in the next step (C6a-2).
  // Nothing on this screen or in the CSV reads them.

  // Figures shown on screen: the saved scope and the Quad answers.
  const evidence = figures?.evidence || null;
  const capstone = figures?.capstone || null;
  const capLines: any[] = capstone?.result?.activities || [];
  const totalHours = capstone?.result?.totalHoursPerYear || null;
  const totalCost = capstone?.result?.totalCostPerYear || null;
  const scopeSource = describeScopeSource(capLines);
  const scopeShown = !!totalHours && !!scopeSource;
  const allLinesCosted = !!capstone && capstone.result?.activitiesWithCost === capstone.result?.activitiesWithHours;
  const dollars = (n: number) => '$' + Math.round(n).toLocaleString();
  const hoursText = (n: number) => Math.round(n).toLocaleString();
  const notLoaded = !figures || figures.status !== 'ready';

  // Dynamic friction signal extraction
  const friction = analyzeFrictionProfile(responses || {});

  const nodeDrivers = {
    NODE_01: [
      friction.hasFiduciaryGap ? 'FIDUCIARY_GAP' : null,
    ].filter(Boolean) as string[],
    NODE_02: [
      friction.hasSchemaDrift ? 'SCHEMA_DRIFT' : null,
    ].filter(Boolean) as string[],
    NODE_03: [
      friction.hasAlertFatigue ? 'ALERT_FATIGUE' : null,
    ].filter(Boolean) as string[],
    NODE_04: [
      friction.hasContextIntegrityGap ? 'CONTEXT_INTEGRITY' : null,
    ].filter(Boolean) as string[],
  };

  const getNodeStatus = (drivers: string[]) => {
    if (!drivers.length) {
      return {
        badgeText: 'Stable signal',
        badgeClass: 'inline-flex items-center gap-1 font-mono text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold uppercase',
        icon: <CheckCircle2 size={12} />,
        signalText: 'Signal(s): None detected',
      };
    }

    return {
      badgeText: 'Evidence gap',
      badgeClass: 'inline-flex items-center gap-1 font-mono text-[10px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded font-bold uppercase',
      icon: <AlertTriangle size={12} />,
      signalText: `Signal(s): ${drivers.join(', ')}`,
    };
  };

  const node01 = getNodeStatus(nodeDrivers.NODE_01);
  const node02 = getNodeStatus(nodeDrivers.NODE_02);
  const node03 = getNodeStatus(nodeDrivers.NODE_03);
  const node04 = getNodeStatus(nodeDrivers.NODE_04);

  const handleGeneratePdf = async () => {
    if (isGeneratingPdf) return;
    setIsGeneratingPdf(true);

    try {
      const safeResponses = (responses || {}) as Record<string, any>;
      const cleanCompany = (companyName || 'Target Organization').replace(/_/g, ' ');
      const roundedReadiness = Math.round(score);
      const roundedLeakage = Math.round(leakage);
      const roundedExposure = Math.round(exposure);

      const snapshot = deriveDynamicDiagnosticSnapshot({
        companyName: cleanCompany,
        sector: String(sector || 'SERVICES'),
        rawResponses: safeResponses,
        readinessValue: roundedReadiness,
        wasteTaxValue: roundedLeakage,
        promiseGapValue: roundedExposure,
        activeStabilizationFocus: 'Active Stabilization [Primary focus: containment of repeat operational rework]',
        unmanagedDriftImpact:
          'Without verification gates and workflow stabilization criteria, Phase 02 automation may increase the probability of repeat rework and downstream reporting inconsistency.',
      });

      const regulatoryItems = computeRegulatoryAuditItems({
        industry: resolvedIndustry,
        responses: safeResponses,
        isTierThreeExposure: metrics?.isTierThreeExposure,
        regulatoryAlertActive: metrics?.regulatoryAlertActive,
      });

      const readinessGap = Math.max(0, Math.min(100, 100 - roundedReadiness));
      const dlpCeiling = `$${(Math.round((roundedLeakage * 0.12) / 1000) * 1000 || 18000).toLocaleString()}`;
      const mutationGate = `${Math.max(1, Math.round(readinessGap / 5))} Mutations / 10k Calls`;

      const blob = await generatePdf({
        company: cleanCompany,
        sector: displayIndustryLabel,
        readinessIndex: roundedReadiness,
        processWasteTax: roundedLeakage,
        promiseGapExposure: roundedExposure,
        nodeMatrix: snapshot.nodeMatrix,
        regulatoryItems: regulatoryItems.map((it) => ({
          standard: it.standard,
          clause: it.clause,
          finding: it.finding,
          statutoryRemedy: it.statutoryRemedy,
          remediationPhase: it.remediationPhase,
        })),
        governanceGates: {
          dlpCeiling,
          mutationGate,
          driftTolerance: '10.8%',
          signOffTier: roundedLeakage > 250000 ? 'EXECUTIVE BOARD LEVEL (CISO / CTO)' : 'PLATFORM STEERCO',
        },
        directives: [
          {
            title: 'Track 01: Pipeline Hardening & Schema Drift Insulation',
            price: 'Phase 01 Alignment',
            scope: 'Pre-Automation Data Foundation & Context Isolation',
            businessImpact: 'Prevents model hallucinations and silent pipeline breaks caused by third-party API mutations.',
          },
          {
            title: 'Track 02: Telemetry Decoupling & Oversight Optimization',
            price: 'Phase 02 Alignment',
            scope: 'Automation Telemetry Control & Validation Fatigue Suppression',
            businessImpact: 'Suppresses alert desensitization and ensures executives only sign off on critical exceptions.',
          },
        ],
      });

      const downloadUrl = window.URL.createObjectURL(blob);
      const safeFilename = `BMR_Diagnostic_${cleanCompany.replace(/\s+/g, '_')}_Dossier.pdf`;

      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = safeFilename;
      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => {
        window.URL.revokeObjectURL(downloadUrl);
      }, 5000);
    } catch (err: any) {
      console.error('Cockpit PDF generation failed:', err);
      alert(`PDF generation failed: ${err?.message || String(err)}`);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleExportCSV = () => {
    const timestamp = new Date().toISOString();

    const escapeCsv = (val: any) => {
      if (val === null || val === undefined) return '""';
      let str = typeof val === 'object' ? JSON.stringify(val) : String(val);
      const MAX_LEN = 6000;
      if (str.length > MAX_LEN) str = str.slice(0, MAX_LEN) + '...';
      return `"${str.replace(/"/g, '""')}"`;
    };

    const allDone = Boolean(
      completions?.EXECUTIVE &&
      completions?.TECH_MGMT &&
      completions?.OPS_MGMT &&
      completions?.SYSTEM_USER
    );

    const safeResponses = (responses || {}) as Record<string, any>;

    const rows: string[][] = [
      ["BMR SOLUTIONS // FORENSIC DIAGNOSTIC AUDIT REPORT", ""],
      ["Generated Timestamp", timestamp],
      ["Target Organization", companyName],
      ["Client Industry Vertical", displayIndustryLabel],
      ["", ""],
      ["OVERALL ASSESSMENT COMPLETION", allDone ? "COMPLETED" : "INCOMPLETE"],
      ["Overall Note", allDone ? "All 4 stakeholder tracks recorded." : "One or more tracks remain pending."],
      ["", ""],
      ["EVIDENCE SUMMARY", ""],
      ["Evidence score", evidence ? `${evidence.gaps} of ${evidence.answered} answers describe a gap` : "Not available"],
      ["Evidence quality: audited records", evidence ? `${evidence.quality.audited} of ${evidence.quality.total}` : "Not available"],
      ["Evidence quality: dashboards", evidence ? `${evidence.quality.dashboards} of ${evidence.quality.total}` : "Not available"],
      ["Evidence quality: informal knowledge", evidence ? `${evidence.quality.informal} of ${evidence.quality.total}` : "Not available"],
      ["Evidence quality: no visibility", evidence ? `${evidence.quality.none} of ${evidence.quality.total}` : "Not available"],
      ["", ""],
      ["TIME SPENT ON REWORK AND RE-CHECKING AI OUTPUT", ""],
    ];
    if (scopeShown && totalHours) {
      rows.push(
        ["Source", scopeSource || ""],
        ["Total hours per year (low / likely / high)", `${hoursText(totalHours.low)} / ${hoursText(totalHours.likely)} / ${hoursText(totalHours.high)}`],
        ["Total cost per year (low / likely / high)", totalCost ? `${dollars(totalCost.low)} / ${dollars(totalCost.likely)} / ${dollars(totalCost.high)}` : "No salary given"],
        ["Activity", "People", "Hours per year (low / likely / high)", "Cost per year", "Source"]
      );
      ACTIVITY_COPY.forEach((c) => {
        const l = capLines.find((x) => x.key === c.key);
        if (!l || l.status !== 'PROVIDED') { rows.push([c.label, "Not provided", "", "", ""]); return; }
        rows.push([
          c.label,
          String(l.people),
          l.hoursPerYear ? `${hoursText(l.hoursPerYear.low)} / ${hoursText(l.hoursPerYear.likely)} / ${hoursText(l.hoursPerYear.high)}` : "",
          l.costPerYear ? `${dollars(l.costPerYear.low)} / ${dollars(l.costPerYear.likely)} / ${dollars(l.costPerYear.high)}` : "No salary given",
          l.source || "provided by BMR",
        ]);
      });
    } else {
      rows.push(["Not calculated", "Scope numbers are missing for this audit."]);
    }
    rows.push(
      ["", ""],
      ["CROSS-LAYER SYSTEMIC TRIANGULATION MATRIX", ""],
      ["Structural Plane", "Vector Scope", "Status", "Observed Signals"],
      ["NODE 01: EXECUTIVE LAYER", "Governance evidence posture", node01.badgeText, node01.signalText],
      ["NODE 02: ENGINEERING LAYER", "Pipeline integrity posture", node02.badgeText, node02.signalText],
      ["NODE 03: OPERATIONS LAYER", "Workflow & alert health posture", node03.badgeText, node03.signalText],
      ["NODE 04: RUNTIME LAYER", "Context handling posture", node04.badgeText, node04.signalText]
    );

    // DYNAMIC CLIENT INDUSTRY REGULATORY AUDIT
    const regulatoryItems = computeRegulatoryAuditItems({
      industry: resolvedIndustry,
      responses: safeResponses,
      isTierThreeExposure: metrics?.isTierThreeExposure,
      regulatoryAlertActive: metrics?.regulatoryAlertActive,
    });

    rows.push(
      ["", ""],
      ["CLIENT INDUSTRY REGULATORY COMPLIANCE AUDIT", ""],
      ["Framework", "Governing Clause / Statutory Basis", "Observed Compliance Finding", "Mandatory SOW Remediation", "Target Phase"]
    );

    if (regulatoryItems.length === 0) {
      rows.push(["N/A", "N/A", "No statutory non-compliance violations triggered under current responses.", "Baseline validation maintained.", "N/A"]);
    } else {
      regulatoryItems.forEach((it) => {
        rows.push([it.standard, it.clause, it.finding, it.statutoryRemedy, it.remediationPhase]);
      });
    }

    // RECORDED DIAGNOSTIC RESPONSES & QUESTION BREAKDOWN
    rows.push(
      ["", ""],
      ["RECORDED DIAGNOSTIC RESPONSES & QUESTION BREAKDOWN", ""],
      ["Question / Field ID", "Recorded Value"]
    );

    const markerKeys = new Set([
      'QUAD_EXE_COMPLETE',
      'QUAD_TEC_COMPLETE',
      'QUAD_MGR_COMPLETE',
      'QUAD_SYS_COMPLETE'
    ]);

    const responseKeys = Object.keys(safeResponses).sort((a, b) => a.localeCompare(b));

    responseKeys.forEach((key) => {
      if (!markerKeys.has(key)) {
        rows.push([key, safeResponses[key]]);
      }
    });

    const csvContent = "data:text/csv;charset=utf-8," + rows.map(r => r.map(escapeCsv).join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `BMR_Diagnostic_${companyName.replace(/\s+/g, '_')}_Dossier.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSOWClick = () => {
    if (onSelectSOW) onSelectSOW();
    setTimeout(() => {
      const sowElement = document.getElementById('sow-section');
      if (sowElement) {
        sowElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 250);
  };

  return (
    <div className="bg-white text-slate-900 border border-slate-200 p-8 md:p-10 rounded-lg shadow-sm space-y-10 font-sans max-w-[1200px] mx-auto text-left">
      
      {/* HEADER BAR & EXECUTIVE TOOLBAR */}
      <div className="border-b border-slate-200 pb-6 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6">
        <div>
          <span className="text-[10px] font-mono text-slate-500 font-bold uppercase tracking-wider block">
            // Pre-Automation Control Plane Forensic Cockpit // {displayIndustryLabel}
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
            Diagnostic Verdict: {companyName}
          </h1>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 no-print w-full xl:w-auto">
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex-1 sm:flex-none bg-white text-slate-700 border border-slate-300 text-xs font-mono font-bold px-3.5 py-2.5 uppercase tracking-wider hover:bg-slate-50 transition-colors cursor-pointer rounded-md flex items-center justify-center gap-1.5 whitespace-nowrap shadow-xs"
          >
            <Download size={13} /> Export CSV
          </button>

          <button
            type="button"
            onClick={handleGeneratePdf}
            disabled={isGeneratingPdf}
            className="flex-1 sm:flex-none bg-slate-100 text-slate-800 border border-slate-300 text-xs font-mono font-bold px-3.5 py-2.5 uppercase tracking-wider hover:bg-slate-200 transition-colors disabled:opacity-50 cursor-pointer rounded-md flex items-center justify-center gap-1.5 whitespace-nowrap shadow-xs"
          >
            <Printer size={13} /> {isGeneratingPdf ? 'Generating...' : 'Generate PDF'}
          </button>

          <button
            type="button"
            onClick={handleSOWClick}
            className="flex-1 sm:flex-none bg-slate-900 text-white text-xs font-mono font-bold px-4 py-2.5 uppercase tracking-wider hover:bg-slate-800 transition-colors cursor-pointer rounded-md flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm"
          >
            <FileText size={13} /> Final SOW
          </button>

        </div>
      </div>

      {/* THREE CARDS: evidence score, time spent (saved scope), evidence quality */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="border border-slate-200 bg-slate-50 p-6 rounded-md space-y-2" data-testid="card-evidence-score">
          <span className="text-[10px] font-mono text-slate-500 font-bold uppercase block">Evidence score</span>
          {evidence ? (
            <>
              <div className="text-3xl font-extrabold text-slate-900">
                {evidence.gaps} <span className="text-base font-normal text-slate-500">of {evidence.answered} answers describe a gap</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                These answers show where controls are missing or only informal across all four tracks. There is no sector comparison.
              </p>
              <div className="text-[10px] font-mono font-bold text-emerald-700 pt-1 uppercase">SOURCE: the four stakeholder tracks</div>
            </>
          ) : (
            <>
              <div className="text-xl font-bold text-slate-500">{notLoaded && figures?.status !== 'unavailable' ? 'Loading' : 'Not available'}</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {figures?.status === 'unavailable' ? 'The figures could not be loaded.' : 'No stakeholder answers are recorded for this audit yet.'}
              </p>
            </>
          )}
        </div>

        <div className="border border-slate-200 bg-slate-50 p-6 rounded-md space-y-2" data-testid="card-time-spent">
          <span className="text-[10px] font-mono text-slate-500 font-bold uppercase block">Time spent on rework and re-checking AI output</span>
          {scopeShown && totalHours ? (
            <>
              <div className="text-3xl font-extrabold text-slate-900">
                {hoursText(totalHours.likely)} <span className="text-base font-normal text-slate-500">hrs / year (likely)</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Range: {hoursText(totalHours.low)} to {hoursText(totalHours.high)} hours.{' '}
                {totalCost
                  ? (allLinesCosted
                      ? `Likely cost: ${dollars(totalCost.likely)}.`
                      : `Likely cost: ${dollars(totalCost.likely)} for the lines with a salary. The other lines do not show a salary, so no cost is listed for them.`)
                  : 'No salary was provided, so no cost is shown.'}
              </p>
              <div className="text-[10px] font-mono font-bold text-emerald-700 pt-1 uppercase">SOURCE: {scopeSource}</div>
            </>
          ) : (
            <>
              <div className="text-xl font-bold text-slate-500">{figures?.status === 'unavailable' ? 'Not available' : notLoaded ? 'Loading' : 'Not calculated'}</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {figures?.status === 'ready'
                  ? 'Scope numbers are missing for this audit. Please enter them in the Capstone panel on the dashboard or ask the Ops Manager to fill out the form.'
                  : figures?.status === 'unavailable' ? 'The figures could not be loaded.' : ''}
              </p>
            </>
          )}
        </div>

        <div className="border border-slate-200 bg-slate-50 p-6 rounded-md space-y-2" data-testid="card-evidence-quality">
          <span className="text-[10px] font-mono text-slate-500 font-bold uppercase block">Evidence quality</span>
          {evidence && evidence.quality.total > 0 ? (
            <>
              <div className="text-3xl font-extrabold text-slate-900">
                {evidence.quality.audited} <span className="text-base font-normal text-slate-500">of {evidence.quality.total} rest on audited records</span>
              </div>
              <div className="flex h-2.5 rounded overflow-hidden my-2" aria-hidden="true">
                <span style={{ width: `${(evidence.quality.audited / evidence.quality.total) * 100}%` }} className="bg-emerald-600" />
                <span style={{ width: `${(evidence.quality.dashboards / evidence.quality.total) * 100}%` }} className="bg-blue-600" />
                <span style={{ width: `${(evidence.quality.informal / evidence.quality.total) * 100}%` }} className="bg-amber-600" />
                <span style={{ width: `${(evidence.quality.none / evidence.quality.total) * 100}%` }} className="bg-red-600" />
              </div>
              <ul className="text-[11px] text-slate-600 leading-relaxed space-y-0.5">
                <li><span className="inline-block w-2 h-2 rounded-full bg-emerald-600 mr-1.5" />Audited records {evidence.quality.audited}</li>
                <li><span className="inline-block w-2 h-2 rounded-full bg-blue-600 mr-1.5" />Dashboards {evidence.quality.dashboards}</li>
                <li><span className="inline-block w-2 h-2 rounded-full bg-amber-600 mr-1.5" />Informal knowledge {evidence.quality.informal}</li>
                <li><span className="inline-block w-2 h-2 rounded-full bg-red-600 mr-1.5" />No visibility {evidence.quality.none}</li>
              </ul>
            </>
          ) : (
            <>
              <div className="text-xl font-bold text-slate-500">{notLoaded && figures?.status !== 'unavailable' ? 'Loading' : 'Not available'}</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {figures?.status === 'unavailable' ? 'The figures could not be loaded.' : 'No stakeholder answers are recorded for this audit yet.'}
              </p>
            </>
          )}
        </div>
      </div>

      {/* SCOPE ENTERED FOR THIS AUDIT */}
      {scopeShown && (
        <div className="border border-slate-200 bg-white rounded-lg p-6 space-y-3">
          <h3 className="text-xs font-mono font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-3">
            Scope entered for this audit
          </h3>
          <ScopeLedgerTable capstone={capstone} />
        </div>
      )}

      {/* CROSS-LAYER SYSTEMIC TRIANGULATION MATRIX */}
      <div className="border border-slate-200 bg-white rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <Layers size={18} className="text-slate-900" />
            <h3 className="text-xs font-mono font-bold text-slate-900 uppercase tracking-wider">
              Cross-Layer Systemic Triangulation Matrix
            </h3>
          </div>
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
            // Non-Attributive Telemetry Verification
          </span>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left font-sans text-xs">
            <thead>
              <tr className="border-b border-slate-200 font-mono text-slate-500 text-[11px] uppercase">
                <th className="pb-3 font-bold">Structural Plane</th>
                <th className="pb-3 font-bold">Vector Scope</th>
                <th className="pb-3 font-bold">Systemic Observed State</th>
                <th className="pb-3 font-bold text-right">Signal Assessment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3 font-bold text-slate-900 font-mono whitespace-nowrap">NODE 01: EXECUTIVE LAYER</td>
                <td className="py-3 text-slate-600">Governance evidence posture</td>
                <td className="py-3 text-slate-700">
                  <div>{node01.badgeText}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-1">{node01.signalText}</div>
                </td>
                <td className="py-3 text-right whitespace-nowrap">
                  <span className={node01.badgeClass}>{node01.icon} {node01.badgeText}</span>
                </td>
              </tr>

              <tr>
                <td className="py-3 font-bold text-slate-900 font-mono whitespace-nowrap">NODE 02: ENGINEERING LAYER</td>
                <td className="py-3 text-slate-600">Pipeline integrity posture</td>
                <td className="py-3 text-slate-700">
                  <div>{node02.badgeText}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-1">{node02.signalText}</div>
                </td>
                <td className="py-3 text-right whitespace-nowrap">
                  <span className={node02.badgeClass}>{node02.icon} {node02.badgeText}</span>
                </td>
              </tr>

              <tr>
                <td className="py-3 font-bold text-slate-900 font-mono whitespace-nowrap">NODE 03: OPERATIONS LAYER</td>
                <td className="py-3 text-slate-600">Workflow & alert health posture</td>
                <td className="py-3 text-slate-700">
                  <div>{node03.badgeText}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-1">{node03.signalText}</div>
                </td>
                <td className="py-3 text-right whitespace-nowrap">
                  <span className={node03.badgeClass}>{node03.icon} {node03.badgeText}</span>
                </td>
              </tr>

              <tr>
                <td className="py-3 font-bold text-slate-900 font-mono whitespace-nowrap">NODE 04: RUNTIME LAYER</td>
                <td className="py-3 text-slate-600">Context handling posture</td>
                <td className="py-3 text-slate-700">
                  <div>{node04.badgeText}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-1">{node04.signalText}</div>
                </td>
                <td className="py-3 text-right whitespace-nowrap">
                  <span className={node04.badgeClass}>{node04.icon} {node04.badgeText}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
