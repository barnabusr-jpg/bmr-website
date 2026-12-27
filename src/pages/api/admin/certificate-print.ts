import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { isAdminRequest } from '@/lib/routeGuards';
import { renderCertificateHtml } from '@/lib/certificateHtml';
import { certificateExpired } from '@/lib/certificateExpiry';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Optional hand signature kept in a server setting, same rule as the certificate route.
function signatureFromEnv(): string | null {
  const v = process.env.CERT_SIGNATURE_DATA_URL || '';
  return /^data:image\/(png|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 200000 ? v : null;
}

// Admin-only. GET ?code=PG-XXXX-XXXX returns the certificate as one plain printable page.
// The admin page fetches it with the admin sign-in and opens it in its own tab, like the PDF dossier.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (!(await isAdminRequest(req))) return res.status(401).json({ error: 'Unauthorized' });

  const code = typeof req.query.code === 'string' ? req.query.code.toUpperCase() : '';
  if (!/^PG-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(code)) return res.status(400).json({ error: 'Invalid code.' });

  try {
    const { data, error } = await supabaseAdmin
      .from('certificates')
      .select('code, org_name, issued_at, revoked_at')
      .eq('code', code)
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'No certificate with that code.' });
    if (data.revoked_at) return res.status(410).json({ error: 'This certificate was revoked.' });
    if (certificateExpired(data.issued_at)) return res.status(410).json({ error: 'This certificate has expired.' });

    const html = renderCertificateHtml({
      orgName: data.org_name,
      issuedAt: data.issued_at,
      code: data.code,
      signature: signatureFromEnv(),
    });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(200).send(html);
  } catch {
    console.error('certificate print route error');
    return res.status(500).json({ error: 'Something went wrong.' });
  }
}
