// Capstone calculation library. Pure functions, no I/O, no imports.
// Rules (owner-approved):
//  - Hours are always computed: people x weekly hours per person x 52.
//  - Dollars only when a salary was given for that activity:
//      people x weekly hours x (annual salary / 2080) x 52
//  - Salary is used for the calculation and is NEVER returned or stored.
//  - Total is a sum of activity lines. No averages, no blended rate.
//  - Missing inputs show as "not provided", never as zero and never invented.

export const WEEKS_PER_YEAR = 52;
export const WORK_HOURS_PER_YEAR = 2080;
// At or above this many hours per person per week on one activity, the line is
// still calculated but flagged: that level of overtime points to other issues.
export const HOURS_FLAG_THRESHOLD = 60;
// A week has 168 hours. Anything above this is impossible and is rejected.
export const HOURS_HARD_MAX = 168;

export const ACTIVITY_KEYS = ['REDOING_WORK', 'CHECKING_OUTPUT', 'WORKAROUNDS', 'ESCALATIONS'] as const;
export type ActivityKey = (typeof ACTIVITY_KEYS)[number];

export interface HoursRange { low: number | null; likely: number | null; high: number | null }

export interface ActivityInput {
  key: ActivityKey;
  people: number | null;        // null = not answered; 0 = answered "none"
  hours: HoursRange;            // weekly hours per person
  salary?: number | null;       // typical annual salary; used once, never returned
}

export interface Range { low: number; likely: number; high: number }

export interface ActivityResult {
  key: ActivityKey;
  status: 'PROVIDED' | 'NOT_PROVIDED' | 'INVALID';
  problem?: string;
  warnings: string[];
  people: number | null;
  hoursPerPersonPerWeek: HoursRange;
  hoursPerYear: Range | null;
  costPerYear: Range | null;    // null when no salary given
  costNote?: string;            // set when the cost was carried forward from the previous save
}

export interface CapstoneResult {
  activities: ActivityResult[];
  totalHoursPerYear: Range | null;
  totalCostPerYear: Range | null;
  activitiesWithHours: number;
  activitiesWithCost: number;
  activitiesTotal: number;
  warnings: string[];
  completeness: 'COMPLETE' | 'PARTIAL' | 'NONE';
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const round2 = (n: number) => Math.round(n * 100) / 100;

function validate(a: ActivityInput): string | null {
  if (a.people === null) return null;
  if (!isNum(a.people) || a.people < 0 || !Number.isInteger(a.people)) return 'people must be a whole number, 0 or more';
  const { low, likely, high } = a.hours;
  if (a.people === 0) return null;
  if (!isNum(low) || !isNum(likely) || !isNum(high)) return 'hours need low, likely and high';
  if (low < 0 || likely < 0 || high < 0) return 'hours cannot be negative';
  if (low > likely || likely > high) return 'hours must run low <= likely <= high';
  if (high > HOURS_HARD_MAX) return 'hours per person per week cannot exceed ' + HOURS_HARD_MAX;
  if (a.salary != null && (!isNum(a.salary) || a.salary <= 0)) return 'salary must be a positive number';
  return null;
}

export function calcActivity(a: ActivityInput): ActivityResult {
  const warnings: string[] = [];
  const base = { key: a.key, people: a.people, hoursPerPersonPerWeek: a.hours, warnings };
  if (a.people === null) return { ...base, status: 'NOT_PROVIDED', hoursPerYear: null, costPerYear: null };
  const problem = validate(a);
  if (problem) return { ...base, status: 'INVALID', problem, hoursPerYear: null, costPerYear: null };

  if (a.people === 0) {
    const zero = { low: 0, likely: 0, high: 0 };
    return { ...base, status: 'PROVIDED', hoursPerYear: zero, costPerYear: zero };
  }
  const h = a.hours as { low: number; likely: number; high: number };
  if (h.high >= HOURS_FLAG_THRESHOLD) {
    warnings.push('HIGH_WEEKLY_HOURS: ' + h.high + ' hours per person per week on one activity (flag at ' + HOURS_FLAG_THRESHOLD + '). Sustained overtime at this level may point to other issues worth reviewing.');
  }
  const hoursPerYear: Range = {
    low: round2(a.people * h.low * WEEKS_PER_YEAR),
    likely: round2(a.people * h.likely * WEEKS_PER_YEAR),
    high: round2(a.people * h.high * WEEKS_PER_YEAR),
  };
  let costPerYear: Range | null = null;
  if (a.salary != null) {
    // multiply first, divide last, to avoid float drift
    const cost = (hrs: number) => round2((hrs * (a.salary as number)) / WORK_HOURS_PER_YEAR);
    costPerYear = { low: cost(hoursPerYear.low), likely: cost(hoursPerYear.likely), high: cost(hoursPerYear.high) };
  }
  return { ...base, status: 'PROVIDED', hoursPerYear, costPerYear };
}

const addRange = (rs: Range[]): Range | null =>
  rs.length === 0 ? null : {
    low: round2(rs.reduce((s, r) => s + r.low, 0)),
    likely: round2(rs.reduce((s, r) => s + r.likely, 0)),
    high: round2(rs.reduce((s, r) => s + r.high, 0)),
  };

export function summarize(activities: ActivityResult[]): CapstoneResult {
  const withHours = activities.filter(a => a.status === 'PROVIDED' && a.hoursPerYear);
  const withCost = activities.filter(a => a.status === 'PROVIDED' && a.costPerYear);
  const completeness: CapstoneResult['completeness'] =
    withHours.length === 0 ? 'NONE'
    : withHours.length === activities.length && withCost.length === activities.length ? 'COMPLETE'
    : 'PARTIAL';
  return {
    activities,
    totalHoursPerYear: addRange(withHours.map(a => a.hoursPerYear as Range)),
    totalCostPerYear: addRange(withCost.map(a => a.costPerYear as Range)),
    activitiesWithHours: withHours.length,
    activitiesWithCost: withCost.length,
    activitiesTotal: activities.length,
    warnings: activities.flatMap(a => (a.warnings || []).map(w => a.key + ': ' + w)),
    completeness,
  };
}

// Salaries are not stored, so a later save with a blank salary cannot recompute a line's cost.
// If a line's people and hours are unchanged from the previous save, keep that line's
// previously calculated cost instead of dropping it. Nothing here touches salary.
export function carryForwardCosts(next: ActivityResult[], prev: ActivityResult[] | null | undefined): ActivityResult[] {
  if (!Array.isArray(prev)) return next;
  return next.map((n) => {
    if (n.status !== 'PROVIDED' || n.costPerYear || !n.hoursPerYear) return n;
    const p = prev.find((x) => x && x.key === n.key);
    if (!p || p.status !== 'PROVIDED' || !p.costPerYear || !p.hoursPerPersonPerWeek) return n;
    const same =
      p.people === n.people &&
      p.hoursPerPersonPerWeek.low === n.hoursPerPersonPerWeek.low &&
      p.hoursPerPersonPerWeek.likely === n.hoursPerPersonPerWeek.likely &&
      p.hoursPerPersonPerWeek.high === n.hoursPerPersonPerWeek.high;
    if (!same) return n;
    return { ...n, costPerYear: p.costPerYear, costNote: 'carried forward from the previous save (inputs unchanged)' };
  });
}

export function calcCapstone(inputs: ActivityInput[]): CapstoneResult {
  return summarize(inputs.map(calcActivity));
}

// Admin-only break-even view. This is NOT a savings forecast: it states how many
// months of the estimated CURRENT cost the engagement fee equals.
export function feeAsMonthsOfCost(fee: number | null | undefined, annualCost: number | null | undefined): number | null {
  if (!isNum(fee) || !isNum(annualCost) || fee <= 0 || annualCost <= 0) return null;
  return Math.round((fee / (annualCost / 12)) * 10) / 10;
}

// What may be written to the database: the result only. Salary is not an
// output of calcCapstone, and this guard fails loudly if one ever appears.
export function toStorable(result: CapstoneResult) {
  const json = JSON.stringify(result);
  if (/salary/i.test(json)) throw new Error('salary must never be stored');
  return result;
}

// Node flag: two or more weak (C/D) answers. Every weak answer is also
// listed individually by the caller using weakAnswers().
export const NODE_FLAG_MIN_WEAK = 2;
export function nodeEvidenceGap(answers: string[]): { weakCount: number; flagged: boolean } {
  const weakCount = answers.filter(a => a === 'C' || a === 'D').length;
  return { weakCount, flagged: weakCount >= NODE_FLAG_MIN_WEAK };
}
export function weakAnswers<T extends { answer: string }>(items: T[]): T[] {
  return items.filter(i => i.answer === 'C' || i.answer === 'D');
}

// Sign-off tier: any Critical finding means executive sign-off.
export function signOffTier(criticalCount: number): 'EXECUTIVE BOARD LEVEL (CISO / CTO)' | 'PLATFORM STEERCO' {
  return criticalCount > 0 ? 'EXECUTIVE BOARD LEVEL (CISO / CTO)' : 'PLATFORM STEERCO';
}
