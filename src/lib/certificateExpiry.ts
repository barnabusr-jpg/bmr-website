// A Certificate of Progress is valid for six months from the date it was issued.
// Nothing is stored for this: the end date is worked out from the issue date each time it is needed,
// so the rule can be read, tested and changed in this one file.
export const CERTIFICATE_VALID_MONTHS = 6;

// The moment the certificate stops being valid: the issue date plus six calendar months, same time of day.
// If the target month is shorter (for example 31 August), the last day of that month is used.
export function certificateExpiresAt(issuedAt: string | Date): Date {
  const start = new Date(issuedAt);
  const day = start.getUTCDate();
  const end = new Date(start.getTime());
  end.setUTCDate(1);
  end.setUTCMonth(end.getUTCMonth() + CERTIFICATE_VALID_MONTHS);
  const lastDay = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();
  end.setUTCDate(Math.min(day, lastDay));
  return end;
}

// True once the six months have passed. A date that cannot be read counts as expired.
export function certificateExpired(issuedAt: string | Date, now: Date = new Date()): boolean {
  const end = certificateExpiresAt(issuedAt).getTime();
  if (Number.isNaN(end)) return true;
  return now.getTime() >= end;
}
