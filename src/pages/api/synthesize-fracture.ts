import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { FORENSIC_MATRIX } from '../../lib/forensicMatrix';

// TRIANGULATION SYNTHESIS (method v1)
//
// Input: the answers each of the three tracks (Executive, Managerial, Technical) saved on
// their own operators row. Each answer is {answer: 'Yes' | 'No', evidence: '<evidence type>'}.
// The questions are grouped in 10 sets (T1 to T10), one question per track in each set.
//
// For each set:
//   CONFIRMED        all three say Yes and every Yes is backed by documented evidence.
//   UNSUPPORTED      all three say Yes, but at least one Yes rests on weak evidence
//                    (verbal assurance, anecdote, manual workaround, or none).
//   CONTRADICTION    the tracks disagree (at least one Yes and at least one No).
//                    Severity CRITICAL when the Executive says Yes and the Technical track says No.
//   ACKNOWLEDGED_GAP all three say No. Everyone agrees the control is missing.
//
// Score (sfi_score, 0 to 100, higher means more gap):
//   100 x (weight of sets that are not CONFIRMED) / (weight of all evaluated sets)
//   A set's weight is the sum of the weights of its three questions (from forensicMatrix).
//   Readiness shown on the dashboard is 100 minus this score.
//
// Nothing here is random and no text is invented: each finding quotes the tracks' own answers.

const WEAK_EVIDENCE = new Set(['NONE', 'VERBAL_ASSURANCE', 'VERBAL_POLICY', 'ANECDOTAL', 'MANUAL_REBUILDS']);

const SET_TITLES: Record<string, string> = {
  T1: 'Contracts & Approval Gates',
  T2: 'Rework & Wasted Effort',
  T3: 'Company Data Shared With AI Tools',
  T4: 'Ownership of Data & Work Product',
  T5: 'Personal Data Protection',
  T6: 'Protection From Vendor & Data Changes',
  T7: 'AI Error Controls',
  T8: 'AI Cost Visibility',
  T9: 'Human Review Quality',
  T10: 'Vendor Backup Plans',
};

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseAdmin = createClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
});

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function isAuthorizedAdmin(req: NextApiRequest): Promise<boolean> {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token || !supabaseUrl || !supabaseAnonKey) return false;
  const authClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data?.user) return false;
  const allowed = (process.env.ADMIN_EMAILS || process.env.ADMIN_EMAIL || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (allowed.length === 0) return false;
  return allowed.includes((data.user.email || '').toLowerCase());
}

type Lens = 'EXE' | 'MGR' | 'TEC';
type Answer = { answer: 'Yes' | 'No'; evidence: string };

function lensOfPersona(persona: unknown): Lens | null {
  const p = String(persona || '').toUpperCase();
  if (p.includes('EXEC')) return 'EXE';
  if (p.includes('MANAG') || p.includes('OPS')) return 'MGR';
  if (p.includes('TECH')) return 'TEC';
  return null;
}

function parseResponses(raw: unknown): Record<string, any> {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof raw === 'object' ? (raw as Record<string, any>) : {};
}

function readAnswer(responses: Record<string, any>, questionId: string): Answer | null {
  const entry = responses[questionId];
  if (!entry || typeof entry !== 'object') return null;
  const a = String(entry.answer || '').trim().toLowerCase();
  if (a !== 'yes' && a !== 'no') return null;
  return { answer: a === 'yes' ? 'Yes' : 'No', evidence: String(entry.evidence || 'NONE').toUpperCase() };
}

const LENS_NAME: Record<Lens, string> = { EXE: 'Executive', MGR: 'Managerial', TEC: 'Technical' };
const ACRONYMS = new Set(['SOP', 'SIEM', 'DLP', 'API', 'RLHF', 'RAG', 'PII', 'SME', 'SLA', 'HR', 'BCP', 'CI', 'IP', 'DB', 'P&L', 'R&D', 'RLHF', 'ID']);
const LABEL_OVERRIDES: Record<string, string> = { WASTE_TAX_LEDGER: 'Rework Cost Ledger', PROMISE_GAP_MODEL: 'Gap Analysis Model' };
const label = (s: string) =>
  LABEL_OVERRIDES[s] ? LABEL_OVERRIDES[s] : s
    .split('_')
    .map((w) => {
      const up = w.toUpperCase();
      if (up === 'STEERCO') return 'SteerCo';
      return ACRONYMS.has(up) ? up : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    })
    .join(' ');
const describe = (lens: Lens, a: Answer) => `${LENS_NAME[lens]}: ${a.answer} (evidence: ${label(a.evidence)})`;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }
  if (!(await isAuthorizedAdmin(req))) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  try {
    const auditId = req.body?.auditId;
    if (typeof auditId !== 'string' || !UUID_RE.test(auditId)) {
      return res.status(400).json({ error: 'INVALID_REQUEST' });
    }

    const { data: operators, error: opErr } = await supabaseAdmin
      .from('operators')
      .select('persona_type, survey_completed, status, raw_responses, updated_at')
      .eq('audit_id', auditId);
    if (opErr || !operators) throw new Error('operator lookup failed');

    // Latest completed submission per track.
    const byLens: Partial<Record<Lens, Record<string, any>>> = {};
    const sorted = [...operators].sort(
      (a: any, b: any) => new Date(a.updated_at || 0).getTime() - new Date(b.updated_at || 0).getTime()
    );
    for (const op of sorted) {
      const lens = lensOfPersona(op.persona_type);
      const done = op.survey_completed === true || String(op.status || '').toLowerCase() === 'completed';
      if (!lens || !done) continue;
      const responses = parseResponses(op.raw_responses);
      if (Object.keys(responses).length > 0) byLens[lens] = responses;
    }

    const missing = (['EXE', 'MGR', 'TEC'] as Lens[]).filter((l) => !byLens[l]);
    if (missing.length > 0) {
      return res.status(409).json({
        error: 'WAITING_ON_TRACKS',
        missing: missing.map((l) => LENS_NAME[l]),
      });
    }

    // Group the question set by triangulation set id.
    const sets: Record<string, Partial<Record<Lens, { id: string; weight: number }>>> = {};
    for (const q of FORENSIC_MATRIX as any[]) {
      if (!sets[q.triangulationId]) sets[q.triangulationId] = {};
      sets[q.triangulationId][q.lens as Lens] = { id: q.id, weight: Number(q.weight) || 0 };
    }

    const findings: any[] = [];
    const evaluated: { setId: string; status: string }[] = [];
    const incomplete: string[] = [];
    let totalWeight = 0;
    let gapWeight = 0;

    const orderedSetIds = Object.keys(sets).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
    for (const setId of orderedSetIds) {
      const members = sets[setId];
      const lenses: Lens[] = ['EXE', 'MGR', 'TEC'];
      const answers: Partial<Record<Lens, Answer>> = {};
      let weight = 0;
      let complete = true;
      for (const lens of lenses) {
        const m = members[lens];
        const a = m ? readAnswer(byLens[lens] as Record<string, any>, m.id) : null;
        if (!m || !a) {
          complete = false;
          break;
        }
        answers[lens] = a;
        weight += m.weight;
      }
      if (!complete) {
        incomplete.push(setId);
        continue;
      }

      const exe = answers.EXE as Answer;
      const mgr = answers.MGR as Answer;
      const tec = answers.TEC as Answer;
      const all = [exe, mgr, tec];
      const yes = all.filter((a) => a.answer === 'Yes').length;
      const weakYes = all.some((a) => a.answer === 'Yes' && WEAK_EVIDENCE.has(a.evidence));

      let status: 'CONFIRMED' | 'UNSUPPORTED' | 'CONTRADICTION' | 'ACKNOWLEDGED_GAP';
      if (yes === 3) status = weakYes ? 'UNSUPPORTED' : 'CONFIRMED';
      else if (yes === 0) status = 'ACKNOWLEDGED_GAP';
      else status = 'CONTRADICTION';

      totalWeight += weight;
      evaluated.push({ setId, status });
      if (status === 'CONFIRMED') continue;
      gapWeight += weight;

      const detail = `${describe('EXE', exe)}. ${describe('MGR', mgr)}. ${describe('TEC', tec)}.`;
      let severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
      let summary: string;
      let directive: string;

      if (status === 'CONTRADICTION') {
        const promiseGap = exe.answer === 'Yes' && tec.answer === 'No';
        severity = promiseGap ? 'CRITICAL' : 'HIGH';
        summary = promiseGap
          ? 'The Executive track reports this control in place; the Technical track reports it is not. '
          : 'The tracks disagree on whether this control is in place. ';
        directive = 'Reconcile the tracks and obtain documented evidence for this control.';
      } else if (status === 'UNSUPPORTED') {
        severity = 'MEDIUM';
        summary = 'All tracks report this control in place, but at least one answer rests on weak evidence. ';
        directive = 'Obtain documented evidence for this control.';
      } else {
        severity = 'HIGH';
        summary = 'All three tracks report this control is not in place. ';
        directive = 'Scope this control in the Statement of Work.';
      }

      findings.push({
        id: SET_TITLES[setId] || setId,
        basis: setId,
        status,
        severity,
        description: `${summary}${detail}`,
        directive,
      });
    }

    if (evaluated.length === 0) {
      return res.status(409).json({ error: 'NO_COMPLETE_SETS' });
    }

    const sfiScore = Math.round((gapWeight / totalWeight) * 100);
    const order: Record<string, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2 };
    findings.sort((a, b) => order[a.severity] - order[b.severity]);

    const { error: updateError } = await supabaseAdmin
      .from('audits')
      .update({ status: 'COMPLETE', sfi_score: sfiScore, fractures: findings })
      .eq('id', auditId);
    if (updateError) throw new Error('audit update failed');

    return res.status(200).json({
      success: true,
      sfi_score: sfiScore,
      findings: findings.length,
      sets_evaluated: evaluated.length,
      sets_incomplete: incomplete,
      method: 'TRIANGULATION_V1',
    });
  } catch (err: any) {
    console.error('SYNTHESIS_FAILURE:', err?.message || err);
    return res.status(500).json({ error: 'SYNTHESIS_FAILED' });
  }
}
