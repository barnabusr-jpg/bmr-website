// Recommended Statement of Work for the triangulation process.
// Builds the phases from the audit's saved findings (written by synthesize-fracture).
// The mapping below is the one place to change which topic leads to which phase.

export type PhaseId = 'P01' | 'P02' | 'GOV' | 'PGA';

export const SOW_PHASES: Record<PhaseId, { order: number; label: string; title: string; description: string }> = {
  P01: {
    order: 1,
    label: 'PHASE 01',
    title: 'STABILIZE DATA PIPELINES & VENDOR CHANGES',
    description: 'Prevents AI errors and silent pipeline breaks caused by third-party changes.',
  },
  P02: {
    order: 2,
    label: 'PHASE 02',
    title: 'COST VISIBILITY & REVIEW QUALITY',
    description: 'Makes AI spend visible and keeps human review focused on the exceptions that matter.',
  },
  GOV: {
    order: 3,
    label: 'BOARD APPROVAL',
    title: 'GOVERNANCE SUPPLEMENT',
    description: 'Enforces data-protection policies, contract terms and approval gates for AI use.',
  },
  PGA: {
    order: 4,
    label: 'CONTINUOUS',
    title: 'ONGOING CONTROLS CHECK',
    description: 'Ongoing verification that agreed controls stay in place and match what teams report.',
  },
};

// Topic (triangulation set) to phase. DRAFT mapping: owner to confirm.
export const TOPIC_TO_PHASE: Record<string, PhaseId> = {
  T1: 'GOV', // Contracts & Approval Gates
  T2: 'P01', // Rework & Wasted Effort
  T3: 'GOV', // Company Data Shared With AI Tools
  T4: 'GOV', // Ownership of Data & Work Product
  T5: 'GOV', // Personal Data Protection
  T6: 'P01', // Protection From Vendor & Data Changes
  T7: 'P01', // AI Error Controls
  T8: 'P02', // AI Cost Visibility
  T9: 'P02', // Human Review Quality
  T10: 'P01', // Vendor Backup Plans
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

export function buildTriangulationSow(fractures: any[] | null | undefined, sfiScore: number | null | undefined, synthesized: boolean = true): SowResult {
  const list = Array.isArray(fractures) ? fractures : [];

  if (list.length === 0) {
    // Synthesized with a score and no findings: everything confirmed. Otherwise not synthesized yet.
    return !synthesized || sfiScore === null || sfiScore === undefined ? { state: 'PENDING', phases: [] } : { state: 'NONE', phases: [] };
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
