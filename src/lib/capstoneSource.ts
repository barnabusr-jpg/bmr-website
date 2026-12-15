// Where each scope number came from. Pure functions, no I/O.
// Row level (audit_capstone.scope_source) and line level (inside each activity line).
import type { ActivityResult } from './capstoneCalc';

export const SRC_BMR = 'provided by BMR';
export const SRC_CLIENT_PENDING = 'client to provide';       // client will enter numbers; nothing entered yet
export const SRC_CLIENT = 'provided by client';
export const SRC_MIXED = 'client with BMR changes';

export const LINE_BMR = 'provided by BMR';
export const LINE_CLIENT = 'provided by client';
export const LINE_CLIENT_SALARY = 'hours provided by client; salary provided by BMR';

export type ScopeMode = 'CLIENT' | 'BMR';

export const scopeModeFromSource = (source: unknown): ScopeMode =>
  source === SRC_CLIENT_PENDING || source === SRC_CLIENT || source === SRC_MIXED ? 'CLIENT' : 'BMR';

export const isClientLine = (source: unknown): boolean => source === LINE_CLIENT || source === LINE_CLIENT_SALARY;

// A zero-people line has a zero cost with no salary behind it, so only count lines with people.
const hasSalaryCost = (n: ActivityResult): boolean => !!n.costPerYear && (n.people || 0) > 0;

const nn = (v: unknown) => (v === undefined ? null : v);
const sameInputs = (p: any, n: ActivityResult): boolean =>
  !!p && !!p.hoursPerPersonPerWeek &&
  nn(p.people) === nn(n.people) &&
  nn(p.hoursPerPersonPerWeek.low) === nn(n.hoursPerPersonPerWeek?.low) &&
  nn(p.hoursPerPersonPerWeek.likely) === nn(n.hoursPerPersonPerWeek?.likely) &&
  nn(p.hoursPerPersonPerWeek.high) === nn(n.hoursPerPersonPerWeek?.high);

// Admin save: a line keeps its client label only when its people and hours are unchanged.
// The row label follows: all entered lines from the client, a mix, or all BMR.
export function labelAdminLines(next: ActivityResult[], prev: any[] | null | undefined, prevRowSource: string | null | undefined) {
  const lines = next.map((n) => {
    const p = Array.isArray(prev) ? prev.find((x) => x && x.key === n.key) : undefined;
    const keepsClient = n.status === 'PROVIDED' && !!p && p.status === 'PROVIDED' && isClientLine(p.source) && sameInputs(p, n);
    const source = keepsClient ? (hasSalaryCost(n) ? LINE_CLIENT_SALARY : LINE_CLIENT) : LINE_BMR;
    return { ...n, source };
  });
  const provided = lines.filter((l) => l.status === 'PROVIDED');
  let rowSource: string;
  if (provided.length === 0) rowSource = prevRowSource || SRC_BMR;
  else if (provided.every((l) => isClientLine(l.source))) rowSource = SRC_CLIENT;
  else if (provided.some((l) => isClientLine(l.source))) rowSource = SRC_MIXED;
  else rowSource = SRC_BMR;
  return { lines, rowSource };
}

// Client save: every entered line is the client's. A cost carried forward from a BMR salary keeps that label.
export function labelClientLines(next: ActivityResult[]) {
  return next.map((n) => ({ ...n, source: hasSalaryCost(n) ? LINE_CLIENT_SALARY : LINE_CLIENT }));
}
