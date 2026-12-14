// Pure helpers for the admin Quad audit routes. No I/O, no imports.

// Escape the characters that mean something inside a LIKE / ILIKE pattern, so an organisation name
// is always matched as plain text (a name containing % or _ can never act as a wildcard).
export function escapeLike(input: string): string {
  return input.replace(/[\\%_]/g, (c) => '\\' + c);
}

// Organisation name: one line of ordinary text, 1 to 120 characters after trimming.
export function cleanOrgName(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const v = input.trim();
  if (v.length < 1 || v.length > 120) return null;
  if (/[\u0000-\u001f\u007f]/.test(v)) return null;
  return v;
}

// Sector is one of the page's fixed labels (letters, digits, underscore, hyphen), at most 40 characters.
export function cleanSector(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const v = input.trim();
  if (v.length < 1 || v.length > 40) return null;
  return /^[A-Za-z0-9_-]+$/.test(v) ? v : null;
}
