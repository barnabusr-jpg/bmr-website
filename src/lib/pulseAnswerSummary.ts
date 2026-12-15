// Reads the ten pulse-check answers saved on an audit and picks the areas where the person's own
// answers pointed to a gap. Used by the audit data route so the results page can show them.
// The answer wording below is copied from the pulse-check page (pages/pulse-check.tsx); if that
// wording is edited there, update it here too.
import { PULSE_QUESTION_IDS } from '@/lib/pulseCheckGuards';

export const PULSE_ANSWER_LABELS: Record<string, Record<string, string>> = {
  NODE_01_AVS_01: {
    '10': "No safety rules or verification checks present",
    '6': "Informal developer fixes and manual scripts",
    '4': "Documented data format guidelines",
    '2': "Automated continuous validation and safety gates",
  },
  NODE_01_AVS_02: {
    '10': "System changes and data risks are unmonitored",
    '6': "Informal review guidelines are used",
    '4': "Formal approval gates exist before deployment",
    '2': "Automated continuous risk checks are active",
  },
  NODE_01_AVS_03: {
    '10': "System failure costs are not tracked",
    '6': "Costs are calculated only after major incidents occur",
    '4': "Defined risk budgets are set aside for potential failures",
    '2': "Real-time financial loss tracking with automated reporting",
  },
  NODE_02_AVS_01: {
    '10': "External data connects directly without safety filters",
    '6': "Basic data checking tools are active",
    '4': "Isolated staging environments handle data entry",
    '2': "Strong access controls and network isolation gateways",
  },
  NODE_02_AVS_02: {
    '10': "Manual fixing during active outages",
    '6': "Basic error logging and alert notifications",
    '4': "Automated testing environments catch changes early",
    '2': "Continuous monitoring with automated circuit breakers",
  },
  NODE_02_AVS_03: {
    '10': "Models use unverified external data sources",
    '6': "A mix of internal and external sources is used",
    '4': "Verified internal data pipelines feed models",
    '2': "Fully governed and secure internal record stores",
  },
  NODE_02_AVS_04: {
    '10': "Unfiltered alert noise floods technical teams",
    '6': "Basic routing rules group alerts by priority",
    '4': "Automated rules combine repetitive alerts",
    '2': "Actionable alerts only with automated escalation controls",
  },
  NODE_03_AVS_01: {
    '10': "Completely unwritten processes based on employee memory",
    '6': "Informal notes and basic procedure guides",
    '4': "Centralized operational documentation archives",
    '2': "Continuous automated process tracking and mapping",
  },
  NODE_03_AVS_02: {
    '10': "Lost engineering time is completely unmeasured",
    '6': "Rough estimates discussed during team meetings",
    '4': "Formal tracking of engineering rework hours",
    '2': "Real-time automated calculations of wasted resources",
  },
  NODE_03_AVS_03: {
    '10': "No playbooks or response guides available",
    '6': "Basic service recovery guidelines exist",
    '4': "Formal human approval escalation protocols",
    '2': "Automated self-executing fallback playbooks",
  },
};

export interface FocusArea {
  node_id: string;
  weight: number;
  answer: string;
}

export interface FocusSummary {
  items: FocusArea[];   // weakest areas first, at most four, only answers that indicate a gap
  gap_count: number;    // how many of the ten areas indicate a gap
  answered: number;     // how many of the ten answers were readable
}

// A weight of 6 or 10 means the person described informal or missing controls.
const GAP_MIN_WEIGHT = 6;
const MAX_ITEMS = 4;

export function summarizeFocusAreas(raw: unknown): FocusSummary | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;
  const found: FocusArea[] = [];
  for (const id of PULSE_QUESTION_IDS) {
    const v = rec[id];
    const key = typeof v === 'number' ? String(v) : typeof v === 'string' ? v.trim() : '';
    const label = PULSE_ANSWER_LABELS[id]?.[key];
    if (!label) continue;
    found.push({ node_id: id, weight: Number(key), answer: label });
  }
  if (found.length === 0) return null;
  const gaps = found.filter((f) => f.weight >= GAP_MIN_WEIGHT);
  const ordered = gaps
    .map((f, i) => ({ f, i }))
    .sort((a, b) => b.f.weight - a.f.weight || a.i - b.i)
    .map((x) => x.f);
  return { items: ordered.slice(0, MAX_ITEMS), gap_count: gaps.length, answered: found.length };
}
