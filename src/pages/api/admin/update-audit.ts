import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabaseAdmin = createClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY!);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_STATUS = ['COMPLETE', 'COMPLETED', 'ARCHIVED'];

// Only the owner may call this route. The caller must send a Supabase sign-in token,
// and the signed-in email must be on the ADMIN_EMAILS (or ADMIN_EMAIL) list.
// If the list is empty the route refuses everyone.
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

// Only these fields can be changed, and only to valid values.
function cleanUpdates(input: any): Record<string, unknown> | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    switch (key) {
      case 'is_released':
      case 'is_paid':
      case 'sow_sent':
        if (typeof value !== 'boolean') return null;
        out[key] = value;
        break;
      case 'status':
        if (typeof value !== 'string' || !ALLOWED_STATUS.includes(value)) return null;
        out[key] = value;
        break;
      case 'ai_spend':
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0.1 || value > 25) return null;
        out[key] = value;
        break;
      case 'roi_pct':
        if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 250) return null;
        out[key] = value;
        break;
      default:
        return null; // any other field is refused
    }
  }
  return Object.keys(out).length > 0 ? out : null;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!(await isAuthorizedAdmin(req))) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  try {
    const { auditId, updates } = req.body ?? {};

    if (typeof auditId !== 'string' || !UUID_RE.test(auditId)) {
      return res.status(400).json({ error: 'Missing or invalid parameters' });
    }

    const safeUpdates = cleanUpdates(updates);
    if (!safeUpdates) {
      return res.status(400).json({ error: 'Missing or invalid parameters' });
    }

    const { error } = await supabaseAdmin.from('audits').update(safeUpdates).eq('id', auditId);
    if (error) throw error;

    return res.status(200).json({ success: true });
  } catch (err: any) {
    console.error('Admin update audit error:', err?.message || err);
    return res.status(500).json({ error: 'Database update failed' });
  }
}
