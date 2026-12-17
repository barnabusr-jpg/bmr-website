// Rules for the Promise Gap Progress Certificate. Pure functions, no database access.
// Only counts from the saved answers are used. No score, no dollar figure.
import { computeEvidenceFigures } from './cockpitFigures';

export const MIN_ANSWERS = 20;           // each review needs at least this many saved answers
export const MIN_COVERAGE = 0.8;         // the later review must answer at least 80% as many questions as the first

export interface CertAudit {
  id: string;
  org_name: string | null;
  created_at: string | null;
  raw_responses: unknown;
}

export interface CertEvaluation {
  eligible: boolean;
  reasons: string[];                     // plain reasons it is not eligible (empty when eligible)
  orgName: string;
  before: { answered: number; gaps: number } | null;
  after: { answered: number; gaps: number } | null;
}

export function sameOrg(a: string | null, b: string | null): boolean {
  const norm = (s: string | null) => String(s || '').replace(/_/g, ' ').trim().toLowerCase();
  return norm(a) !== '' && norm(a) === norm(b);
}

export function evaluateCertificate(before: CertAudit | null, after: CertAudit | null): CertEvaluation {
  const reasons: string[] = [];
  const orgName = String(before?.org_name || '').replace(/_/g, ' ').trim();
  if (!before || !after) {
    return { eligible: false, reasons: ['Both audits must be found.'], orgName, before: null, after: null };
  }
  if (before.id === after.id) reasons.push('The first and later review are the same audit.');
  if (!sameOrg(before.org_name, after.org_name)) reasons.push('The two audits are for different organization names.');
  const tb = before.created_at ? Date.parse(before.created_at) : NaN;
  const ta = after.created_at ? Date.parse(after.created_at) : NaN;
  if (!Number.isNaN(tb) && !Number.isNaN(ta) && ta <= tb) reasons.push('The later review must have been created after the first review.');

  const fb = computeEvidenceFigures(before.raw_responses);
  const fa = computeEvidenceFigures(after.raw_responses);
  const b = fb ? { answered: fb.answered, gaps: fb.gaps } : null;
  const a = fa ? { answered: fa.answered, gaps: fa.gaps } : null;
  if (!b || b.answered < MIN_ANSWERS) reasons.push(`The first review needs at least ${MIN_ANSWERS} saved answers.`);
  if (!a || a.answered < MIN_ANSWERS) reasons.push(`The later review needs at least ${MIN_ANSWERS} saved answers.`);
  if (b && a) {
    if (a.answered < Math.ceil(b.answered * MIN_COVERAGE)) reasons.push('The later review answered far fewer questions than the first, so the two cannot be compared fairly.');
    if (!(a.gaps < b.gaps)) reasons.push('The later review does not show fewer gaps than the first.');
    if (!(a.gaps / a.answered < b.gaps / b.answered)) reasons.push('The share of gaps in the later review is not lower than in the first.');
  }
  return { eligible: reasons.length === 0, reasons, orgName, before: b, after: a };
}
