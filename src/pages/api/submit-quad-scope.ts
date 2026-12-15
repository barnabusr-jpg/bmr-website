import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { calcCapstone, toStorable, summarize, carryForwardCosts, type ActivityResult } from '@/lib/capstoneCalc';
import { parseClientScopeBody } from '@/lib/capstoneInput';
import { cleanAccessCode } from '@/lib/submitGuards';
import { rateLimitOk } from '@/lib/routeGuards';
import { SRC_CLIENT, SRC_CLIENT_PENDING, labelClientLines } from '@/lib/capstoneSource';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
);

const OPS_PERSONAS = ['MANAGERIAL', 'OPS_MGMT'];

// The Operations Manager's scope numbers (people and weekly hours). No salary and no personal detail is read.
// Allowed while the audit is set to "client provides" and only the client has entered figures (a later save replaces the earlier one).
// Once BMR has changed any figure, the client can no longer overwrite it.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  if (!(await rateLimitOk(req, 'quad-scope', 20, '10 m'))) {
    return res.status(429).json({ error: 'Too many attempts. Please try again later.' });
  }

  const parsed = parseClientScopeBody(req.body);
  if (!parsed.ok) return res.status(400).json({ error: parsed.error });
  const { auditId, accessCode, activities } = parsed.value;

  const code = cleanAccessCode(accessCode);
  if (!code) return res.status(403).json({ error: 'Not allowed' });

  try {
    const { data: op, error: opErr } = await supabaseAdmin
      .from('operators').select('audit_id, persona_type').ilike('access_code', code).maybeSingle();
    if (opErr) throw opErr;
    if (!op || op.audit_id !== auditId || !OPS_PERSONAS.includes(String(op.persona_type || '').toUpperCase())) {
      return res.status(403).json({ error: 'Not allowed' });
    }

    const { data: latest, error: readErr } = await supabaseAdmin
      .from('audit_capstone').select('id, scope_source, activities, frozen_at').eq('audit_id', auditId)
      .order('version', { ascending: false }).limit(1).maybeSingle();
    if (readErr) throw readErr;
    if (!latest || latest.frozen_at || (latest.scope_source !== SRC_CLIENT_PENDING && latest.scope_source !== SRC_CLIENT)) {
      return res.status(409).json({ error: 'Scope numbers are not being collected for this audit.' });
    }

    const calc = calcCapstone(activities);
    const invalid = calc.activities.filter((a) => a.status === 'INVALID');
    if (invalid.length > 0) {
      return res.status(400).json({
        error: 'Some figures are not valid',
        problems: invalid.map((a) => ({ key: a.key, problem: a.problem })),
      });
    }
    if (!calc.activities.some((a) => a.status === 'PROVIDED')) {
      return res.status(400).json({ error: 'Enter at least one line, or continue without numbers.' });
    }

    // A line whose people and hours are unchanged keeps any cost BMR already added (salary itself is never stored).
    const storable = toStorable(summarize(carryForwardCosts(calc.activities, latest.activities as ActivityResult[])));
    const lines = labelClientLines(storable.activities);
    const { error: upErr } = await supabaseAdmin.from('audit_capstone').update({
      scope_source: SRC_CLIENT,
      activities: lines,
      total_hours_low: storable.totalHoursPerYear?.low ?? null,
      total_hours_likely: storable.totalHoursPerYear?.likely ?? null,
      total_hours_high: storable.totalHoursPerYear?.high ?? null,
      total_cost_low: storable.totalCostPerYear?.low ?? null,
      total_cost_likely: storable.totalCostPerYear?.likely ?? null,
      total_cost_high: storable.totalCostPerYear?.high ?? null,
      inputs_complete: storable.completeness === 'COMPLETE',
      updated_at: new Date().toISOString(),
    }).eq('id', latest.id).eq('scope_source', latest.scope_source);
    if (upErr) throw upErr;

    return res.status(200).json({ status: 'SAVED' });
  } catch (err: any) {
    console.error('Quad scope error:', err?.code || 'unknown');
    return res.status(500).json({ error: 'Could not save. Please try again.' });
  }
}
