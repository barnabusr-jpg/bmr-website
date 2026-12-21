// Builds the sections of the capstone report from saved answers and the saved scope.
// Pure functions: no database, no network. Every figure is a count or a range taken from saved data.
// No score, no dollar figure, no benchmark.
import { computeEvidenceFigures } from './cockpitFigures';

const QUAD_KEY = /^(?:quad_)?(IGF|AVS|HAI)-(\d{2})-(EXEC|MGMT|TECH|USER)$/i;

export const AREA_LABELS: Record<string, string> = {
  IGF: 'Governance and records',
  AVS: 'Automated workflows',
  HAI: 'People and AI working together',
};
export const ROLE_LABELS: Record<string, string> = {
  EXEC: 'Executive',
  MGMT: 'Management',
  TECH: 'Technical',
  USER: 'User',
};
const AREA_ORDER = ['IGF', 'AVS', 'HAI'];

// Two perspectives are flagged when their share of gaps in one area differs by at least this many points,
// and each has at least MIN_ANSWERS answers in that area.
export const DIVERGENCE_POINTS = 40;
export const MIN_ANSWERS = 3;

export interface QuestionInfo {
  subarea?: string;
  choices?: Record<string, { text?: string }>;
}

export interface ScopeInfo {
  hoursLow: number | null;
  hoursLikely: number | null;
  hoursHigh: number | null;
  complete: boolean;
  sourceLabel: string | null;
}

export interface GapItem {
  id: string;
  role: string;       // label, for example Technical
  letter: string;     // C or D
  topic: string;      // the question's topic name, when known
  text: string;       // the chosen answer, in the survey's own words
}

export interface ReportSections {
  generatedOn: string;                       // ISO date
  perspectives: {
    areasCompared: number;
    differing: Array<{ area: string; a: { role: string; pct: number }; b: { role: string; pct: number } }>;
    text: string;
  };
  evidence: { answered: number; text: string } | null;
  gapsByArea: Array<{ area: string; count: number; items: GapItem[] }>;
  totalGaps: number;
  startOrder: Array<{ area: string; count: number }>;
  hours: { text: string; low: number | null; likely: number | null; high: number | null };
  atAGlance: string;                         // plain-language opening made only from the counts above
  questions: string[];                       // questions for the leadership team to discuss
  teamView?: boolean;                        // true when roles and per-perspective figures have been removed
}

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

export function buildReportSections(
  answers: unknown,
  scope: ScopeInfo | null,
  questions: Record<string, QuestionInfo>,
  today: Date = new Date()
): ReportSections {
  const responses = answers && typeof answers === 'object' ? (answers as Record<string, unknown>) : {};

  // area -> role -> { answered, gaps }
  const tally: Record<string, Record<string, { answered: number; gaps: number }>> = {};
  const gapItems: Record<string, GapItem[]> = {};

  for (const [key, value] of Object.entries(responses)) {
    const m = QUAD_KEY.exec(key);
    if (!m) continue;
    const letter = String(value ?? '').trim().toUpperCase();
    if (!/^[A-D]$/.test(letter)) continue;
    const area = m[1].toUpperCase();
    const role = m[3].toUpperCase();
    const id = `${area}-${m[2]}-${role}`;
    tally[area] = tally[area] || {};
    tally[area][role] = tally[area][role] || { answered: 0, gaps: 0 };
    tally[area][role].answered++;
    if (letter === 'C' || letter === 'D') {
      tally[area][role].gaps++;
      const q = questions[id];
      (gapItems[area] = gapItems[area] || []).push({
        id,
        role: ROLE_LABELS[role],
        letter,
        topic: q?.subarea || '',
        text: q?.choices?.[letter]?.text || '',
      });
    }
  }

  // 1. Differing perspectives
  const differing: ReportSections['perspectives']['differing'] = [];
  let areasCompared = 0;
  for (const area of AREA_ORDER) {
    const roles = Object.entries(tally[area] || {}).filter(([, t]) => t.answered >= MIN_ANSWERS);
    if (roles.length < 2) continue;
    areasCompared++;
    const withPct = roles.map(([r, t]) => ({ role: ROLE_LABELS[r], pct: Math.round((t.gaps / t.answered) * 100) }));
    for (let i = 0; i < withPct.length; i++) {
      for (let j = i + 1; j < withPct.length; j++) {
        if (Math.abs(withPct[i].pct - withPct[j].pct) >= DIVERGENCE_POINTS) {
          const [hi, lo] = withPct[i].pct >= withPct[j].pct ? [withPct[i], withPct[j]] : [withPct[j], withPct[i]];
          differing.push({ area: AREA_LABELS[area], a: hi, b: lo });
        }
      }
    }
  }
  differing.sort((x, y) => (y.a.pct - y.b.pct) - (x.a.pct - x.b.pct));
  const perspectivesText =
    areasCompared === 0
      ? 'There are not enough answers from more than one perspective to compare yet.'
      : differing.length === 0
        ? 'The perspectives we heard are broadly alike in the areas compared.'
        : `In ${new Set(differing.map((d) => d.area)).size} of ${areasCompared} areas, the differing perspectives we heard describe noticeably different pictures. When perspectives differ, the work is often done in more than one way, or not everyone sees the same part of it. This is a starting point for a conversation, not a judgment about anyone.`;

  // 2. Evidence
  const fig = computeEvidenceFigures(responses);
  const evidence = fig
    ? {
        answered: fig.answered,
        text: `Of ${fig.quality.total} answers, ${fig.quality.audited} are backed by audited records, ${fig.quality.dashboards} by dashboards, ${fig.quality.informal} by informal knowledge and ${fig.quality.none} by nothing written down. Answers backed by records give a clearer picture than answers based on memory.`,
      }
    : null;

  // 3 and 4. Gaps grouped by area, and the order to start
  const gapsByArea = AREA_ORDER.filter((a) => (gapItems[a] || []).length > 0).map((a) => ({
    area: AREA_LABELS[a],
    count: gapItems[a].length,
    items: gapItems[a].slice().sort((x, y) => x.id.localeCompare(y.id)),
  }));
  const totalGaps = gapsByArea.reduce((n, g) => n + g.count, 0);
  const startOrder = gapsByArea.map(({ area, count }) => ({ area, count })).sort((x, y) => y.count - x.count);

  // 5. Rework Tax in hours (a range, as entered)
  let hours: ReportSections['hours'];
  if (!scope || scope.hoursLikely === null) {
    hours = { text: 'Scope numbers have not been provided yet, so no hours estimate is shown.', low: null, likely: null, high: null };
  } else {
    const range =
      scope.hoursLow !== null && scope.hoursHigh !== null
        ? `between about ${fmt(scope.hoursLow)} and ${fmt(scope.hoursHigh)} hours a year, with ${fmt(scope.hoursLikely)} the likely figure`
        : `about ${fmt(scope.hoursLikely)} hours a year`;
    hours = {
      text: `Based on the numbers entered for this audit${scope.sourceLabel ? ` (${scope.sourceLabel})` : ''}, checking and fixing AI output takes ${range}${scope.complete ? '' : ' for the activities that have figures so far'}. This is an estimate from those numbers, not a measurement of your systems.`,
      low: scope.hoursLow,
      likely: scope.hoursLikely,
      high: scope.hoursHigh,
    };
  }

  // Opening, written only from the counts. BMR's own reading of where the organization stands goes in the commentary.
  const rolesHeard = new Set<string>();
  for (const area of Object.keys(tally)) for (const r of Object.keys(tally[area])) rolesHeard.add(r);
  const answeredCount = fig ? fig.answered : 0;
  let atAGlance: string;
  if (!fig || answeredCount === 0) {
    atAGlance = 'No answers are saved yet, so there is nothing to reflect back.';
  } else {
    const pct = Math.round((totalGaps / answeredCount) * 100);
    const topArea = startOrder.length > 0 ? ` The most gaps are in ${startOrder[0].area.toLowerCase()}.` : '';
    const hrs = hours.likely === null ? ' No hours estimate is shown yet.' : ` The numbers entered point to about ${fmt(hours.likely)} hours a year spent checking and fixing AI output.`;
    atAGlance = `${answeredCount} answers were saved, from ${rolesHeard.size} ${rolesHeard.size === 1 ? 'perspective' : 'perspectives'}. ${pct}% of them describe a gap (answers marked C or D).${topArea}${hrs}`;
  }

  const discussion: string[] = [REPORT_COPY.q_expectation];
  for (const g of gapsByArea) {
    discussion.push(`In ${g.area.toLowerCase()}, ${g.count} ${g.count === 1 ? 'answer describes' : 'answers describe'} a gap. What would need to change for the people closest to the work to describe this area differently?`);
  }
  for (const area of new Set(differing.map((d) => d.area))) {
    discussion.push(`The perspectives we heard differ in ${area.toLowerCase()}. What might each group be seeing that the others are not?`);
  }
  if (fig && fig.quality.total > 0 && (fig.quality.informal + fig.quality.none) / fig.quality.total >= 0.4) {
    discussion.push('Many answers rest on informal knowledge or nothing written down. Which of them could be checked against records?');
  }
  if (hours.likely !== null) {
    discussion.push('If these hours are close to right, how do they compare with what was expected when the investment was approved?');
  }

  return {
    generatedOn: today.toISOString().slice(0, 10),
    perspectives: { areasCompared, differing, text: perspectivesText },
    evidence,
    gapsByArea,
    totalGaps,
    startOrder,
    hours,
    atAGlance,
    questions: discussion,
  };
}

// A version that is safer to share with the wider team. With one person per perspective, naming a perspective
// can point at one person, so this removes the perspective names and per-perspective figures.
export function toTeamView(s: ReportSections): ReportSections {
  const areas = new Set(s.perspectives.differing.map((d) => d.area));
  return {
    ...s,
    teamView: true,
    perspectives: {
      areasCompared: s.perspectives.areasCompared,
      differing: [],
      text:
        s.perspectives.differing.length === 0
          ? s.perspectives.text
          : `In ${areas.size} of ${s.perspectives.areasCompared} areas, the differing perspectives we heard describe noticeably different pictures. When perspectives differ, the work is often done in more than one way, or not everyone sees the same part of it. This is a starting point for a conversation, not a judgment about anyone.`,
    },
    gapsByArea: s.gapsByArea.map((g) => ({ ...g, items: g.items.map((it, i) => ({ ...it, id: `item-${i + 1}`, role: '' })) })),
  };
}

export const REPORT_COPY = {
  q_expectation: 'What was each AI investment expected to deliver, and has anyone compared that with what it has delivered?',
  glanceTitle: 'At a glance',
  questionsTitle: 'Questions for your leadership team',
  questionsIntro: 'These come from the answers above. They are for discussion, not instructions.',
  commentaryHint: "Where this organization stands in its AI journey, in BMR's own words.",
  gapsIntro:
    'These are the points where the answers describe a gap. Closing them can lower the chance that more AI spending adds to rework instead of reducing it.',
  startIntro: 'A suggested order, based on where the most gaps are. This is a suggestion. Your team knows constraints we cannot see.',
  commentaryNote: "These comments reflect BMR's reading of the answers and are advisory.",
  method: (dateIso: string, version: number) =>
    `This report uses the answers your team saved and the numbers entered for this audit as of ${dateIso}. We did not connect to your systems or check records. Hours are estimates from the numbers entered. Version ${version}.`,
};
