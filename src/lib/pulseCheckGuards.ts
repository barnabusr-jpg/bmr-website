// Pure helpers for the pulse-check route. No I/O, no imports.
// The score is worked out here from the answers. A figure sent by the browser is never used.

export const PULSE_QUESTION_IDS = [
  'NODE_01_AVS_01', 'NODE_01_AVS_02', 'NODE_01_AVS_03',
  'NODE_02_AVS_01', 'NODE_02_AVS_02', 'NODE_02_AVS_03', 'NODE_02_AVS_04',
  'NODE_03_AVS_01', 'NODE_03_AVS_02', 'NODE_03_AVS_03',
] as const;

// The four answer weights the page offers for every question.
const ALLOWED_WEIGHTS = new Set(['2', '4', '6', '10']);

export const PULSE_SECTORS = ['FINANCE', 'HEALTHCARE', 'INDUSTRIAL', 'SERVICES'] as const;
export const PULSE_LENSES = ['EXECUTIVE', 'MANAGERIAL', 'TECHNICAL'] as const;

// Exactly the 10 known questions, each with one of the four weights. Anything else is refused.
// Returns the answers as strings (as the page has always sent them), or null.
export function cleanPulseAnswers(input: unknown): Record<string, string> | null {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return null;
  const src = input as Record<string, unknown>;
  const keys = Object.keys(src);
  if (keys.length !== PULSE_QUESTION_IDS.length) return null;
  const out: Record<string, string> = {};
  for (const id of PULSE_QUESTION_IDS) {
    if (!Object.prototype.hasOwnProperty.call(src, id)) return null;
    const v = src[id];
    if (typeof v !== 'string' && typeof v !== 'number') return null;
    const s = String(v).trim();
    if (!ALLOWED_WEIGHTS.has(s)) return null;
    out[id] = s;
  }
  return out;
}

// Same formulas the pulse-check page uses, now run on the server.
export function computePulseMetrics(answers: Record<string, string>): { decay: number; rework: number } {
  const totalSum = Object.values(answers).reduce((a, b) => a + parseInt(b || '0', 10), 0);
  const decayRaw = Math.round((1 - 1 / (1 + (totalSum * 0.05) / 10)) * 100);
  return {
    decay: Math.min(decayRaw, 98),
    rework: Number((totalSum * 0.04).toFixed(2)),
  };
}

function oneLine(input: unknown, min: number, max: number): string | null {
  if (typeof input !== 'string') return null;
  const v = input.trim().replace(/\s+/g, ' ');
  if (v.length < min || v.length > max) return null;
  if (/[\u0000-\u001f\u007f]/.test(v)) return null;
  return v;
}

export function cleanPulseName(input: unknown): string | null {
  const v = oneLine(input, 2, 80);
  return v ? v.toUpperCase() : null;
}

export function cleanPulseEntity(input: unknown): string | null {
  const v = oneLine(input, 2, 120);
  return v ? v.toUpperCase() : null;
}

export function cleanPulseEmail(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const v = input.trim().toLowerCase();
  if (v.length < 5 || v.length > 254) return null;
  if (/[\u0000-\u001f\u007f\s]/.test(v)) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v : null;
}

// Sector and lens: one of the page's fixed options. A missing sector keeps the old default (FINANCE).
export function cleanPulseSector(input: unknown): string | null {
  if (input === undefined || input === null || input === '') return 'FINANCE';
  if (typeof input !== 'string') return null;
  const v = input.trim().toUpperCase();
  return (PULSE_SECTORS as readonly string[]).includes(v) ? v : null;
}

export function cleanPulseLens(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const v = input.trim().toUpperCase();
  return (PULSE_LENSES as readonly string[]).includes(v) ? v : null;
}
