import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { isAdminRequest } from '@/lib/routeGuards';
import { isUuidString } from '@/lib/submitGuards';
import { cleanOrgName, cleanSector, escapeLike } from '@/lib/adminAuditGuards';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const STORED_SECTOR: Record<string, string> = {
  FINANCIAL_SERVICES: 'FINANCE',
  FINANCE: 'FINANCE',
  HEALTHCARE_LIFE_SCIENCES: 'HEALTHCARE',
  HEALTHCARE: 'HEALTHCARE',
  INDUSTRIAL_MANUFACTURING: 'INDUSTRIAL',
  INDUSTRIAL: 'INDUSTRIAL',
  SERVICES: 'SERVICES',
};

const READ_FIELDS = ['id', 'org_name', 'sfi_score', 'decay_pct', 'sector', 'status', 'raw_responses'] as const;

function pickFields(row: Record<string, any> | null) {
  if (!row) return null;
  const out: Record<string, any> = {};
  for (const f of READ_FIELDS) if (f in row) out[f] = row[f];
  return out;
}

// Admin-only read and create for the Quad monitor.
//   GET  ?id=<uuid>   or  ?org=<name>   -> { audit } (the newest audit of that name, matched as plain text)
//   POST { orgName, sector }            -> { id } (creates a new, empty audit)
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (!(await isAdminRequest(req))) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    if (req.method === 'GET') {
      const id = req.query.id;
      const org = req.query.org;

      if (typeof id === 'string' && id) {
        if (!isUuidString(id)) return res.status(400).json({ error: 'Invalid id' });
        const { data, error } = await supabaseAdmin.from('audits').select('*').eq('id', id).maybeSingle();
        if (error) throw error;
        return res.status(200).json({ audit: pickFields(data as any) });
      }

      const name = cleanOrgName(org);
      if (!name) return res.status(400).json({ error: 'Provide an id or an organization name' });
      const { data, error } = await supabaseAdmin
        .from('audits')
        .select('*')
        .ilike('org_name', escapeLike(name))
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return res.status(200).json({ audit: pickFields(data as any) });
    }

    if (req.method === 'POST') {
      const orgName = cleanOrgName(req.body?.orgName);
      const sector = cleanSector(req.body?.sector);
      if (!orgName || !sector) return res.status(400).json({ error: 'Organization name and sector are required' });

      // The audits table only accepts FINANCE, HEALTHCARE, INDUSTRIAL or SERVICES (check_valid_sector),
      // or an empty sector. The intake screen sends longer names, so they are converted here.
      const storedSector = STORED_SECTOR[sector.toUpperCase()] ?? null;

      const { data, error } = await supabaseAdmin
        .from('audits')
        .insert({ org_name: orgName, sector: storedSector, status: 'IN_PROGRESS', raw_responses: {} })
        .select('id')
        .single();
      if (error) throw error;
      return res.status(200).json({ id: data.id });
    }

    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (err: any) {
    console.error('QUAD_AUDIT_ERROR:', err?.code || 'unknown', err?.message || '');
    // Admin-only route: include the database code and message so a failure can be diagnosed from the screen.
    return res.status(500).json({
      error: `Request failed (${err?.code || 'no code'}${err?.message ? `: ${String(err.message).slice(0, 160)}` : ''})`,
    });
  }
}
