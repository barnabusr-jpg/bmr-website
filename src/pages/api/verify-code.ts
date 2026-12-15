import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { cleanAccessCode } from '@/lib/submitGuards';
import { rateLimitOk } from '@/lib/routeGuards';
import { readScopeFlags } from '@/lib/quadScopeMode';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// Only the fields the survey pages actually read are returned. The rows are fetched whole and
// filtered here, so a column that does not exist on a table can never break the lookup.
const OPERATOR_FIELDS = ['id', 'audit_id', 'group_id', 'persona_type', 'status', 'survey_completed', 'access_code', 'email', 'org_name'];
const AUDIT_FIELDS = ['id', 'org_name', 'sector', 'status'];

function pick(row: any, fields: string[]) {
  const out: Record<string, unknown> = {};
  for (const f of fields) if (row && row[f] !== undefined) out[f] = row[f];
  return out;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!(await rateLimitOk(req, 'verify-code', 30, '10 m'))) {
    return res.status(429).json({ error: 'Too many attempts. Please try again later.' });
  }

  const { code } = req.query;
  if (!code || typeof code !== 'string') {
    return res.status(400).json({ error: 'Missing diagnostic code.' });
  }

  // Letters and digits only, so pattern characters never reach the search.
  const cleanCode = cleanAccessCode(code);
  if (!cleanCode) {
    return res.status(404).json({ error: 'Invalid access code.' });
  }

  try {
    const { data: opRow, error: opError } = await supabaseAdmin
      .from('operators')
      .select('*')
      .ilike('access_code', cleanCode)
      .maybeSingle();

    if (opError) {
      console.error('OPERATOR_LOOKUP_DB_ERROR:', opError.code || 'unknown', opError.message || '');
      return res.status(500).json({ error: 'Database query failure.' });
    }

    if (!opRow) {
      return res.status(404).json({ error: 'Invalid access code.' });
    }
    const op = pick(opRow, OPERATOR_FIELDS);

    let audit: any = null;
    let quadCompletions: Record<string, boolean> | null = null;
    // audits.id is the source of truth for routing in the frontend.
    const auditId = (op as any).audit_id;

    if (auditId) {
      const { data: auditData, error: auditError } = await supabaseAdmin
        .from('audits')
        .select('*')
        .eq('id', auditId)
        .maybeSingle();
      if (!auditError && auditData) {
        audit = pick(auditData, AUDIT_FIELDS);
        // Yes/no flags only: which Quad tracks are finished. The answers themselves are never returned.
        const raw = (auditData as any).raw_responses;
        const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
        quadCompletions = {
          EXECUTIVE: Boolean(r['QUAD_EXE_COMPLETE']),
          TECH_MGMT: Boolean(r['QUAD_TEC_COMPLETE']),
          OPS_MGMT: Boolean(r['QUAD_MGR_COMPLETE']),
          SYSTEM_USER: Boolean(r['QUAD_SYS_COMPLETE']),
        };
      }
    }

    // Operations Manager only: yes/no flags about the scope form. Never the numbers. A failure here never blocks the track.
    let scope: { mode: string; submitted: boolean; frozen: boolean; open: boolean } | null = null;
    const persona = String((op as any).persona_type || '').toUpperCase();
    if (auditId && (persona === 'MANAGERIAL' || persona === 'OPS_MGMT')) {
      try { scope = await readScopeFlags(supabaseAdmin, auditId); } catch { scope = null; }
    }

    if (!audit) {
      audit = {
        id: auditId || 'unlinked_audit',
        org_name: (op as any).org_name || 'Organization',
        status: 'ACTIVE',
      };
    }

    return res.status(200).json({ op, audit, quad_completions: quadCompletions, scope });
  } catch (err: any) {
    console.error('VERIFY_CODE_INTERNAL_ERROR:', err?.code || 'unknown');
    return res.status(500).json({ error: 'Internal server error.' });
  }
}
