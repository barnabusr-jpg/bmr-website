import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import sgMail from '@sendgrid/mail';
import { Redis } from '@upstash/redis';
import { Ratelimit } from '@upstash/ratelimit';

// Sends the pulse-check results link to the address saved with the audit.
// The caller supplies only the audit id. The recipient, company name and link
// come from the database, so this route cannot be used to email other people.

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

sgMail.setApiKey(process.env.BMR_SENDGRID_KEY as string);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_AGE_MS = 15 * 60 * 1000; // only audits created in the last 15 minutes

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  const auditId = String(req.body?.auditId || '').trim();
  if (!UUID_RE.test(auditId)) return res.status(400).json({ error: 'Invalid request' });

  // Rate limit and send-once guard. If Upstash is not reachable, the time window below still applies.
  let redis: Redis | null = null;
  try {
    redis = Redis.fromEnv();
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
    const limiter = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(10, '1 h'), prefix: 'rl:vault' });
    const { success } = await limiter.limit(ip);
    if (!success) return res.status(429).json({ error: 'Too many requests' });
  } catch {
    redis = null;
  }

  try {
    const { data: audit, error } = await supabaseAdmin
      .from('audits')
      .select('id, org_name, lead_email, created_at')
      .eq('id', auditId)
      .maybeSingle();

    if (error || !audit || !audit.lead_email) return res.status(404).json({ error: 'Not found' });

    const created = audit.created_at ? new Date(audit.created_at).getTime() : 0;
    if (!created || Date.now() - created > MAX_AGE_MS) return res.status(410).json({ error: 'Expired' });

    if (redis) {
      try {
        const first = await redis.set(`vault:sent:${auditId}`, '1', { nx: true, ex: 86400 });
        if (!first) return res.status(200).json({ success: true, alreadySent: true });
      } catch {
        // continue; the 15 minute window still limits repeats
      }
    }

    const base = (process.env.NEXT_PUBLIC_SITE_URL || 'https://bmradvisory.co').replace(/\/$/, '');
    const link = `${base}/results/${auditId}`;
    const org = esc(String(audit.org_name || 'your organization'));

    await sgMail.send({
      to: audit.lead_email,
      from: process.env.SENDGRID_FROM_EMAIL || 'hello@bmradvisory.co',
      subject: 'Your BMR Solutions pulse check results',
      text: `Your pulse check results for ${audit.org_name || 'your organization'} are ready:\n\n${link}\n\nBMR Solutions, LLC`,
      html: `<div style="font-family: Arial, Helvetica, sans-serif; max-width: 560px; margin: auto; color: #0f172a;">
        <h2 style="margin-bottom: 8px;">Your pulse check results are ready</h2>
        <p>The results for <strong>${org}</strong> are available here:</p>
        <p><a href="${link}" style="display:inline-block;padding:12px 20px;background:#0f172a;color:#ffffff;text-decoration:none;border-radius:4px;">View your results</a></p>
        <p style="font-size: 12px; color: #64748b;">If the button does not work, copy this address into your browser:<br/>${link}</p>
        <p style="font-size: 12px; color: #64748b;">BMR Solutions, LLC</p>
      </div>`,
    });

    return res.status(200).json({ success: true });
  } catch (err: any) {
    console.error('send-vault-link error:', err?.message || err);
    return res.status(500).json({ error: 'Could not send' });
  }
}
