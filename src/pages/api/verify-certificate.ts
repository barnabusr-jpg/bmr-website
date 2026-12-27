import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { rateLimitOk } from '@/lib/routeGuards';
import { certificateExpired, certificateExpiresAt } from '@/lib/certificateExpiry';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Public check of a certificate code. Answers only: is there a certificate with this code, which
// organization and issue date it carries, and whether it is still valid (not revoked and within six months of issue). It never returns audit ids,
// answers, counts or the certificate itself.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (!(await rateLimitOk(req, 'certificate-verify', 20, '10 m'))) {
    return res.status(429).json({ error: 'Too many checks. Please try again in a few minutes.' });
  }

  const code = String(req.query.code || '').trim().toUpperCase();
  if (!/^PG-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(code)) return res.status(200).json({ found: false });
  try {
    const { data, error } = await supabaseAdmin
      .from('certificates').select('org_name, issued_at, revoked_at').eq('code', code).maybeSingle();
    if (error) throw error;
    if (!data) return res.status(200).json({ found: false });
    const expired = certificateExpired(data.issued_at);
    return res.status(200).json({
      found: true,
      valid: !data.revoked_at && !expired,
      expired: !data.revoked_at && expired,
      orgName: data.org_name,
      issuedAt: data.issued_at,
      expiresAt: certificateExpiresAt(data.issued_at).toISOString(),
    });
  } catch {
    return res.status(500).json({ error: 'The check is not available right now.' });
  }
}
