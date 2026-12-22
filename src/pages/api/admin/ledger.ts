import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { isAdminRequest } from '@/lib/routeGuards';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const STATUSES = new Set(['ALL', 'TRIANGULATING', 'COMPLETE']);
const ROWS_PER_PAGE = 10;

// Admin-only. One page of the audit list for the dashboard.
//   GET ?status=ALL|TRIANGULATING|COMPLETE&q=<text>&page=<0-based>
// Replaces the dashboard's direct database read, so the database no longer needs to allow signed-in users to read audits.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (!(await isAdminRequest(req))) return res.status(401).json({ error: 'Unauthorized' });

  const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
  if (!STATUSES.has(status)) return res.status(400).json({ error: 'Invalid status.' });

  const rawQ = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  // Search text is matched as plain text: wildcard and escape characters typed by the person are removed.
  const q = rawQ.replace(/[%_\\,()]/g, ' ').trim();

  const pageNum = Number(typeof req.query.page === 'string' ? req.query.page : '0');
  const page = Number.isInteger(pageNum) && pageNum >= 0 && pageNum <= 100000 ? pageNum : 0;

  try {
    let query = supabaseAdmin
      .from('audits')
      .select(
        'id, org_name, status, sfi_score, decay_pct, fractures, is_released, ai_spend, roi_pct, created_at, sow_sent, is_paid, sector',
        { count: 'exact' }
      );
    // Pulse-check snapshots are saved as COMPLETED, so the Completed filter covers both spellings.
    if (status === 'COMPLETE') query = query.in('status', ['COMPLETE', 'COMPLETED']);
    else if (status !== 'ALL') query = query.eq('status', status);
    if (q !== '') query = query.ilike('org_name', `%${q}%`);

    const start = page * ROWS_PER_PAGE;
    const { data, count, error } = await query
      .order('created_at', { ascending: false })
      .range(start, start + ROWS_PER_PAGE - 1);
    if (error) throw error;
    return res.status(200).json({ audits: data || [], count: count || 0 });
  } catch {
    console.error('ledger route error');
    return res.status(500).json({ error: 'Something went wrong.' });
  }
}
