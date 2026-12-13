// Pure validation helpers for the public survey routes. No I/O, no imports.

// Access codes are generated from letters and digits only. Anything else is refused before any
// database lookup, so pattern characters (% and _) can never reach a search.
export function cleanAccessCode(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const code = input.trim().toUpperCase();
  return /^[A-Z0-9]{4,32}$/.test(code) ? code : null;
}

export const QUAD_MARKER_KEYS = ['QUAD_EXE_COMPLETE', 'QUAD_TEC_COMPLETE', 'QUAD_MGR_COMPLETE', 'QUAD_SYS_COMPLETE'] as const;
// The survey saves each answer under the question id with a quad_ prefix (for example quad_IGF-01-EXEC).
const QUAD_QUESTION_KEY = /^(quad_)?(IGF|AVS|HAI)-\d{2}-(EXEC|MGMT|TECH|USER)$/;

const MAX_JSON_BYTES = 100_000;
const MAX_KEYS = 200;
const MAX_VALUE_CHARS = 500;

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

// Three-track survey answers (stored per operator). Shape is free-form, so only size is limited.
export function parseTrackAnswers(raw: unknown): Parsed<Record<string, any>> {
  let obj: unknown = raw;
  if (typeof raw === 'string') {
    try { obj = JSON.parse(raw); } catch { return { ok: false, error: 'Answers were not valid JSON.' }; }
  }
  if (obj === undefined || obj === null) return { ok: true, value: {} };
  if (typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, error: 'Answers must be an object.' };
  if (Object.keys(obj as object).length > MAX_KEYS) return { ok: false, error: 'Too many answers.' };
  let size = 0;
  try { size = JSON.stringify(obj).length; } catch { return { ok: false, error: 'Answers could not be read.' }; }
  if (size > MAX_JSON_BYTES) return { ok: false, error: 'Answers are too large.' };
  return { ok: true, value: obj as Record<string, any> };
}

// Quad answers: only known question ids plus the four completion markers, short string values.
export function parseQuadAnswers(raw: unknown): Parsed<Record<string, string>> {
  if (raw === undefined || raw === null) return { ok: true, value: {} };
  if (typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, error: 'Answers must be an object.' };
  const entries = Object.entries(raw as Record<string, unknown>);
  if (entries.length > MAX_KEYS) return { ok: false, error: 'Too many answers.' };
  const out: Record<string, string> = {};
  for (const [k, v] of entries) {
    const known = QUAD_QUESTION_KEY.test(k) || (QUAD_MARKER_KEYS as readonly string[]).includes(k);
    if (!known) return { ok: false, error: 'Unknown answer key: ' + k.slice(0, 40) };
    if (typeof v !== 'string' || v.length > MAX_VALUE_CHARS) return { ok: false, error: 'Invalid answer value for ' + k };
    out[k] = v;
  }
  return { ok: true, value: out };
}

export function isQuadMarker(key: unknown): key is (typeof QUAD_MARKER_KEYS)[number] {
  return typeof key === 'string' && (QUAD_MARKER_KEYS as readonly string[]).includes(key);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuidString = (v: unknown): v is string => typeof v === 'string' && UUID_RE.test(v);
