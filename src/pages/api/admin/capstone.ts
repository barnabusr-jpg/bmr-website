import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { calcCapstone, summarize, toStorable, feeAsMonthsOfCost, carryForwardCosts, type ActivityResult } from '@/lib/capstoneCalc';
import { parseCapstoneBody, isUuid } from '@/lib/capstoneInput';
import { labelAdminLines } from '@/lib/capstoneSource';
import { computeEvidenceFigures } from '@/lib/cockpitFigures';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseAdmin = createClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
});

// Same owner check as the other admin routes: Supabase sign-in token + ADMIN_EMAILS list.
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
    .split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (allowed.length === 0) return false;
  return allowed.includes((data.user.email || '').toLowerCase());
}

function shape(row: any) {
  const lines: ActivityResult[] = Array.isArray(row.activities) ? row.activities : [];
  const result = summarize(lines);
  const fee = row.engagement_fee === null || row.engagement_fee === undefined ? null : Number(row.engagement_fee);
  return {
    version: row.version,
    scopeLabel: row.scope_label,
    scopeSource: row.scope_source,
    frozen: !!row.frozen_at,
    engagementFee: fee,
    result,
    // Admin-only. Months of the estimated CURRENT cost that the fee equals; not a savings forecast.
    feeAsMonthsOfCost: result.totalCostPerYear
      ? {
          low: feeAsMonthsOfCost(fee, result.totalCostPerYear.low),
          likely: feeAsMonthsOfCost(fee, result.totalCostPerYear.likely),
          high: feeAsMonthsOfCost(fee, result.totalCostPerYear.high),
        }
      : null,
  };
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }
  if (!(await isAuthorizedAdmin(req))) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  try {
    if (req.method === 'GET') {
      const auditId = req.query.auditId;
      if (!isUuid(auditId)) return res.status(400).json({ error: 'Invalid audit id' });
      const { data, error } = await supabaseAdmin
        .from('audit_capstone').select('*').eq('audit_id', auditId)
        .order('version', { ascending: false }).limit(1).maybeSingle();
      if (error) throw error;
      // Answer-based figures for the cockpit, worked out here so every screen and export reads the same numbers.
      const { data: auditRow, error: auditErr } = await supabaseAdmin
        .from('audits').select('raw_responses').eq('id', auditId).maybeSingle();
      if (auditErr) throw auditErr;
      return res.status(200).json({
        capstone: data ? shape(data) : null,
        evidence: computeEvidenceFigures(auditRow?.raw_responses),
      });
    }

    // POST: validate, calculate, save. Salary is used here only and is never stored or logged.
    const parsed = parseCapstoneBody(req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });
    const { auditId, scopeLabel, engagementFee, activities } = parsed.value;

    const calc = calcCapstone(activities);
    const invalid = calc.activities.filter((a) => a.status === 'INVALID');
    if (invalid.length > 0) {
      return res.status(400).json({
        error: 'Some activity inputs are not valid',
        problems: invalid.map((a) => ({ key: a.key, problem: a.problem })),
      });
    }

    const { data: latest, error: readErr } = await supabaseAdmin
      .from('audit_capstone').select('id, version, frozen_at, activities, scope_source').eq('audit_id', auditId)
      .order('version', { ascending: false }).limit(1).maybeSingle();
    if (readErr) throw readErr;
    if (latest?.frozen_at) {
      return res.status(409).json({ error: 'This version has been released and is frozen.' });
    }

    // Keep a line's earlier cost when its people and hours are unchanged and no salary was re-entered.
    const storable = toStorable(summarize(carryForwardCosts(calc.activities, latest?.activities as ActivityResult[] | undefined)));

    // Each line keeps its client label only when its people and hours were not changed.
    const { lines, rowSource } = labelAdminLines(storable.activities, latest?.activities as any[] | undefined, (latest as any)?.scope_source);
    const fields = {
      scope_label: scopeLabel,
      scope_source: rowSource,
      activities: lines,
      total_hours_low: storable.totalHoursPerYear?.low ?? null,
      total_hours_likely: storable.totalHoursPerYear?.likely ?? null,
      total_hours_high: storable.totalHoursPerYear?.high ?? null,
      total_cost_low: storable.totalCostPerYear?.low ?? null,
      total_cost_likely: storable.totalCostPerYear?.likely ?? null,
      total_cost_high: storable.totalCostPerYear?.high ?? null,
      engagement_fee: engagementFee,
      inputs_complete: storable.completeness === 'COMPLETE',
      updated_at: new Date().toISOString(),
    };

    let saved;
    if (latest) {
      const { data, error } = await supabaseAdmin
        .from('audit_capstone').update(fields).eq('id', latest.id).select('*').single();
      if (error) throw error;
      saved = data;
    } else {
      const { data, error } = await supabaseAdmin
        .from('audit_capstone').insert({ audit_id: auditId, version: 1, ...fields }).select('*').single();
      if (error) throw error;
      saved = data;
    }
    return res.status(200).json({ capstone: shape(saved) });
  } catch (err: any) {
    // Deliberately logs no request data (the body may contain salary figures).
    console.error('Capstone route error:', err?.code || 'unknown');
    return res.status(500).json({ error: 'Could not save capstone inputs' });
  }
}
