// Validates the request body for the capstone route. Pure; no I/O.
// Never echoes salary back in an error message.
import { ACTIVITY_KEYS, type ActivityInput, type ActivityKey } from './capstoneCalc';

export interface ParsedCapstoneBody {
  auditId: string;
  scopeLabel: string | null;
  engagementFee: number | null;
  activities: ActivityInput[];
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === 'string' && UUID_RE.test(v);

const MAX_PEOPLE = 100000;
const MAX_SALARY = 10_000_000;
const MAX_FEE = 100_000_000;

const numOrNull = (v: unknown): number | null | 'BAD' => {
  if (v === null || v === undefined || v === '') return null;
  return typeof v === 'number' && Number.isFinite(v) ? v : 'BAD';
};

export function parseCapstoneBody(body: any): { ok: true; value: ParsedCapstoneBody } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Missing body' };
  if (!isUuid(body.auditId)) return { ok: false, error: 'Invalid audit id' };

  let scopeLabel: string | null = null;
  if (body.scopeLabel !== undefined && body.scopeLabel !== null) {
    if (typeof body.scopeLabel !== 'string' || body.scopeLabel.length > 120) return { ok: false, error: 'Scope label must be text, 120 characters or fewer' };
    scopeLabel = body.scopeLabel.trim() || null;
  }

  const fee = numOrNull(body.engagementFee);
  if (fee === 'BAD' || (fee !== null && (fee < 0 || fee > MAX_FEE))) return { ok: false, error: 'Engagement fee must be a number of 0 or more' };

  if (!Array.isArray(body.activities) || body.activities.length !== ACTIVITY_KEYS.length) return { ok: false, error: 'Four activities are required' };
  const seen = new Set<string>();
  const activities: ActivityInput[] = [];
  for (const raw of body.activities) {
    if (!raw || typeof raw !== 'object') return { ok: false, error: 'Invalid activity' };
    const key = raw.key as ActivityKey;
    if (!ACTIVITY_KEYS.includes(key) || seen.has(key)) return { ok: false, error: 'Invalid or repeated activity' };
    seen.add(key);

    const people = numOrNull(raw.people);
    if (people === 'BAD' || (people !== null && (people < 0 || people > MAX_PEOPLE))) return { ok: false, error: key + ': people must be a whole number from 0 to ' + MAX_PEOPLE };

    const hours = raw.hours && typeof raw.hours === 'object' ? raw.hours : {};
    const low = numOrNull(hours.low), likely = numOrNull(hours.likely), high = numOrNull(hours.high);
    if (low === 'BAD' || likely === 'BAD' || high === 'BAD') return { ok: false, error: key + ': hours must be numbers' };

    const salary = numOrNull(raw.salary);
    if (salary === 'BAD' || (salary !== null && (salary <= 0 || salary > MAX_SALARY))) return { ok: false, error: key + ': salary figure is not valid' };

    activities.push({ key, people, hours: { low, likely, high }, salary });
  }
  return { ok: true, value: { auditId: body.auditId, scopeLabel, engagementFee: fee, activities } };
}

export interface ParsedClientScope {
  auditId: string;
  accessCode: string;
  activities: ActivityInput[];
}

// The client form (Operations Manager track). People and weekly hours only.
// A salary field is never read: whatever is sent in it is ignored and nothing is stored.
export function parseClientScopeBody(body: any): { ok: true; value: ParsedClientScope } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Missing body' };
  if (!isUuid(body.auditId)) return { ok: false, error: 'Invalid audit id' };
  if (typeof body.accessCode !== 'string') return { ok: false, error: 'Missing access code' };

  if (!Array.isArray(body.activities) || body.activities.length !== ACTIVITY_KEYS.length) return { ok: false, error: 'Four activities are required' };
  const seen = new Set<string>();
  const activities: ActivityInput[] = [];
  for (const raw of body.activities) {
    if (!raw || typeof raw !== 'object') return { ok: false, error: 'Invalid activity' };
    const key = raw.key as ActivityKey;
    if (!ACTIVITY_KEYS.includes(key) || seen.has(key)) return { ok: false, error: 'Invalid or repeated activity' };
    seen.add(key);

    const people = numOrNull(raw.people);
    if (people === 'BAD' || (people !== null && (!Number.isInteger(people) || people < 0 || people > MAX_PEOPLE))) {
      return { ok: false, error: key + ': people must be a whole number from 0 to ' + MAX_PEOPLE };
    }
    const hours = raw.hours && typeof raw.hours === 'object' ? raw.hours : {};
    const low = numOrNull(hours.low), likely = numOrNull(hours.likely), high = numOrNull(hours.high);
    if (low === 'BAD' || likely === 'BAD' || high === 'BAD') return { ok: false, error: key + ': hours must be numbers' };
    activities.push({ key, people, hours: { low, likely, high }, salary: null });
  }
  return { ok: true, value: { auditId: body.auditId, accessCode: body.accessCode, activities } };
}
