import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { isAdminRequest } from '@/lib/routeGuards';
import { isUuidString } from '@/lib/submitGuards';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Admin-only. The stakeholder tracks (operators) of one audit, for the dashboard's expanded row.
//   GET ?auditId=<uuid>
// Replaces the dashboard's direct database read, so the database no longer needs to allow signed-in users to read operators.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (!(await isAdminRequest(req))) return res.status(401).json({ error: 'Unauthorized' });

  const auditId = typeof req.query.auditId === 'string' ? req.query.auditId : '';
  if (!isUuidString(auditId)) return res.status(400).json({ error: 'Invalid audit id.' });

  try {
    const { data, error } = await supabaseAdmin
      .from('operators')
      .select('persona_type, status, email, survey_completed, access_code')
      .or(`group_id.eq.${auditId},audit_id.eq.${auditId}`);
    if (error) throw error;
    return res.status(200).json({ nodes: data || [] });
  } catch {
    console.error('audit-nodes route error');
    return res.status(500).json({ error: 'Something went wrong.' });
  }
}
