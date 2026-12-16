// Figures shown on the cockpit, worked out once on the server and read by every screen and export.
// Nothing here uses a benchmark, a fixed dollar amount or a typed percentage.
import { calculateForensicMetrics } from './forensicCalculus';

// Same question-id shape the Quad survey saves (for example quad_IGF-01-EXEC).
const QUAD_KEY = /^(quad_)?(IGF|AVS|HAI)-\d{2}-(EXEC|MGMT|TECH|USER)$/i;

export interface EvidenceFigures {
  answered: number;            // Quad answers recorded (A to D)
  gaps: number;                // answers that describe a gap: C or D (same rule as nodeEvidenceGap)
  quality: {
    audited: number;
    dashboards: number;
    informal: number;
    none: number;
    total: number;             // answers the quality counts are based on
  };
}

export function computeEvidenceFigures(raw: unknown): EvidenceFigures | null {
  if (!raw || typeof raw !== 'object') return null;
  const responses = raw as Record<string, unknown>;
  let answered = 0;
  let gaps = 0;
  for (const [key, value] of Object.entries(responses)) {
    if (!QUAD_KEY.test(key)) continue;
    const letter = String(value ?? '').trim().toUpperCase();
    if (!/^[A-D]$/.test(letter)) continue;
    answered++;
    if (letter === 'C' || letter === 'D') gaps++;
  }
  if (answered === 0) return null;

  const m = calculateForensicMetrics('', responses as Record<string, string>, 'SERVICES');
  const d = m.evidenceDistribution;
  return {
    answered,
    gaps,
    quality: {
      audited: d.AUDITED_ARTIFACT,
      dashboards: d.DASHBOARD_TELEMETRY,
      informal: d.TRIBAL_KNOWLEDGE,
      none: d.COMPLETE_OPACITY,
      total: m.sampleSize,
    },
  };
}

// One plain label for where the scope numbers came from, taken from the lines that carry figures.
export function describeScopeSource(lines: Array<{ status?: string; source?: string }> | null | undefined): string | null {
  const provided = (lines || []).filter((l) => l && l.status === 'PROVIDED');
  if (provided.length === 0) return null;
  const src = provided.map((l) => String(l.source || 'provided by BMR'));
  const isClientHours = (s: string) => s === 'provided by client' || s === 'hours provided by client; salary provided by BMR';
  if (src.every((s) => s === 'provided by BMR')) return 'provided by BMR';
  if (src.every(isClientHours)) {
    return src.some((s) => s !== 'provided by client') ? 'hours provided by client; salary provided by BMR' : 'provided by client';
  }
  return 'client with BMR changes';
}
