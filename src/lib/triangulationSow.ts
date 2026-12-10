// Recommended Statement of Work for the triangulation process.
// Builds the phases from the audit's saved findings (written by synthesize-fracture).
// The mapping below is the one place to change which topic leads to which phase.

export type PhaseId = 'P01' | 'P02' | 'GOV' | 'PGA';

export const SOW_PHASES: Record<PhaseId, { order: number; label: string; title: string; description: string }> = {
  P01: {
    order: 1,
    label: 'PHASE 01',
    title: 'PIPELINE HARDENING & SCHEMA DRIFT INSULATION',
    description: 'Prevents model hallucinations and silent pipeline breaks caused by third-party API mutations.',
  },
  P02: {
    order: 2,
    label: 'PHASE 02',
    title: 'TELEMETRY DECOUPLING & OVERSIGHT OPTIMIZATION',
    description: 'Suppresses alert desensitization and ensures executives only sign off on critical exceptions.',
  },
  GOV: {
    order: 3,
    label: 'BOARD GATE',
    title: 'GOVERNANCE SUPPLEMENT',
    description: 'Enforces Purview DLP policies and API mutation circuit breakers.',
  },
  PGA: {
    order: 4,
    label: 'CONTINUOUS',
    title: 'PROMISE GAP™ AUDIT',
    description: 'Continuous verification of machine-readable data guardrails.',
  },
};

// Topic (triangulation set) to phase. DRAFT mapping: owner to confirm.
export const TOPIC_TO_PHASE: Record<string, PhaseId> = {
  T1: 'GOV', // Indemnity & Governance Gates
  T2: 'P01', // Process Waste Tax & Rework
  T3: 'GOV', // Unhedged AI & Context Exposure
  T4: 'GOV', // IP & Context Ownership
  T5: 'GOV', // PII Masking & Purview DLP
  T6: 'P01', // Schema & Model Drift Insulation
  T7: 'GOV', // Hallucination & Circuit Breakers
  T8: 'P02', // Cost Transparency & Token Spend
  T9: 'P02', // Validation Fatigue & Oversight
  T10: 'P01', // Vendor Resilience & Multi-Model Redundancy
};

export type SowPhase = {
  id: PhaseId;
  label: string;
  title: string;
  description: string;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'CONTINUOUS';
  topics: string[];
};

export type SowResult =
  | { state: 'PENDING'; phases: [] }
  | { state: 'LEGACY'; phases: [] }
  | { state: 'NONE'; phases: [] }
  | { state: 'OK'; phases: SowPhase[] };

const RANK: Record<string, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2 };

export function buildTriangulationSow(fractures: any[] | null | undefined, sfiScore: number | null | undefined): SowResult {
  const list = Array.isArray(fractures) ? fractures : [];

  if (list.length === 0) {
    // Score present with no findings: everything confirmed. No score yet: not synthesized.
    return sfiScore === null || sfiScore === undefined ? { state: 'PENDING', phases: [] } : { state: 'NONE', phases: [] };
  }

  const current = list.filter((f) => f && typeof f.basis === 'string' && TOPIC_TO_PHASE[f.basis]);
  if (current.length === 0) return { state: 'LEGACY', phases: [] };

  const byPhase = new Map<PhaseId, { sev: string; topics: string[] }>();
  let promiseGap = false;

  for (const f of current) {
    const phaseId = TOPIC_TO_PHASE[f.basis];
    const sev = String(f.severity || 'MEDIUM').toUpperCase();
    const entry = byPhase.get(phaseId) || { sev: 'MEDIUM', topics: [] };
    if ((RANK[sev] ?? 2) < (RANK[entry.sev] ?? 2)) entry.sev = sev;
    entry.topics.push(String(f.id || f.basis));
    byPhase.set(phaseId, entry);
    if (f.status === 'CONTRADICTION' && sev === 'CRITICAL') promiseGap = true;
  }

  const phases: SowPhase[] = [];
  (Object.keys(SOW_PHASES) as PhaseId[])
    .filter((id) => id !== 'PGA')
    .sort((a, b) => SOW_PHASES[a].order - SOW_PHASES[b].order)
    .forEach((id) => {
      const entry = byPhase.get(id);
      if (!entry) return;
      phases.push({
        id,
        ...SOW_PHASES[id],
        priority: entry.sev as SowPhase['priority'],
        topics: entry.topics,
      });
    });

  if (promiseGap) {
    const critical = current.filter((f) => f.status === 'CONTRADICTION' && String(f.severity).toUpperCase() === 'CRITICAL');
    phases.push({
      id: 'PGA',
      ...SOW_PHASES.PGA,
      priority: 'CONTINUOUS',
      topics: critical.map((f) => String(f.id || f.basis)),
    });
  }

  return { state: 'OK', phases };
}
