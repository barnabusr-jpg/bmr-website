import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { Redis } from '@upstash/redis';
import { Ratelimit } from '@upstash/ratelimit';

// Sends the results-link email after a pulse check.
// The layout is the same as the earlier version. The wording was revised on Dec 9, 2026.
// What changed: the recipient, company name and link come from the saved audit,
// not from the request, so this route cannot be used to email other people.

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_AGE_MS = 15 * 60 * 1000; // only audits created in the last 15 minutes

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Plain text for the subject line: no line breaks or control characters, limited length.
const oneLine = (s: string, max: number) =>
  s.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  const auditId = String(req.body?.auditId || '').trim();
  if (!UUID_RE.test(auditId)) {
    return res.status(400).json({ error: 'MISSING_REQUIRED_PARAMETERS' });
  }

  // The first name or label shown in the subject. It is not stored with the audit, so it
  // is accepted from the page but cleaned, and it only ever goes to the saved lead email.
  const userNameRaw = oneLine(String(req.body?.userName || ''), 60);

  // Rate limit and send-once guard. If Upstash is not reachable, the 15 minute window still applies.
  let redis: Redis | null = null;
  try {
    redis = Redis.fromEnv();
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
    const limiter = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(10, '1 h'), prefix: 'rl:vault' });
    const { success } = await limiter.limit(ip);
    if (!success) return res.status(429).json({ error: 'TOO_MANY_REQUESTS' });
  } catch {
    redis = null;
  }

  const apiKey = process.env.BMR_SENDGRID_KEY || process.env.SENDGRID_API_KEY;

  try {
    const { data: audit, error } = await supabaseAdmin
      .from('audits')
      .select('id, org_name, lead_email, created_at')
      .eq('id', auditId)
      .maybeSingle();

    if (error || !audit || !audit.lead_email) {
      return res.status(404).json({ error: 'NOT_FOUND' });
    }

    const created = audit.created_at ? new Date(audit.created_at).getTime() : 0;
    if (!created || Date.now() - created > MAX_AGE_MS) {
      return res.status(410).json({ error: 'EXPIRED' });
    }

    if (redis) {
      try {
        const first = await redis.set(`vault:sent:${auditId}`, '1', { nx: true, ex: 86400 });
        if (!first) return res.status(200).json({ success: true, alreadySent: true });
      } catch {
        // continue; the 15 minute window still limits repeats
      }
    }

    const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://bmradvisory.co').replace(/\/$/, '');
    const secureUrl = `${baseUrl}/results/${auditId}`;

    const targetEmail = String(audit.lead_email).toLowerCase().trim();
    const orgText = oneLine(String(audit.org_name || ''), 120) || 'Your Organization';
    const formattedOrg = esc(orgText);
    const namePrefixText = userNameRaw ? `${userNameRaw}: ` : '';
    const namePrefix = esc(namePrefixText);

    const sendgridPayload = {
      personalizations: [
        {
          to: [{ email: targetEmail }],
          subject: `${namePrefixText}Your pulse check results - ${orgText}`
        }
      ],
      from: {
        email: process.env.SENDGRID_FROM_EMAIL || 'hello@bmradvisory.co',
        name: 'BMR Solutions'
      },
      content: [
        {
          type: 'text/html',
          value: `
            <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
              <tr>
                <td align="center" style="padding: 40px 20px;">
                  <div style="max-width: 600px; width: 100%; background: #ffffff; color: #0f172a; padding: 40px; border: 1px solid #e2e8f0; border-top: 6px solid #0f172a; border-radius: 6px; box-sizing: border-box; text-align: left;">

                    <table width="100%" border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td align="left" style="text-align: left;">

                          <div style="margin-bottom: 24px;">
                            <h2 style="color: #0f172a; font-weight: 800; margin: 0; letter-spacing: -0.5px; font-size: 20px; line-height: 1.3;">
                              ${namePrefix}Your results are ready
                            </h2>
                            <p style="color: #64748b; font-family: monospace; font-size: 11px; margin: 4px 0 0 0; font-weight: 600;">
                              Organization: ${formattedOrg}
                            </p>
                          </div>

                          <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 20px 0;">

                          <p style="font-size: 14px; line-height: 1.6; color: #334155; font-weight: 400; margin: 0 0 24px 0;">
                            Thanks for taking the BMR Solutions pulse check. Your results are based on your answers and give you an initial estimate, not a formal assessment. To see your results, just click the button below.
                          </p>

                          <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 24px; margin: 24px 0; text-align: center; border-radius: 4px;">
                            <p style="font-size: 11px; font-family: monospace; color: #64748b; margin-bottom: 16px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em;">
                              Reference: ${auditId}
                            </p>

                            <a href="${secureUrl}" target="_blank" style="background: #0f172a; color: #ffffff; padding: 14px 28px; font-weight: 700; text-decoration: none; display: inline-block; text-transform: uppercase; font-size: 12px; letter-spacing: 1px; border-radius: 4px;">
                              View your results &rarr;
                            </a>
                          </div>

                          <div style="margin: 0 0 24px 0; text-align: center;">
                            <a href="https://calendly.com/hello-bmradvisory/forensic-briefing" target="_blank" style="background: #ffffff; color: #0f172a; padding: 14px 28px; font-weight: 700; text-decoration: none; display: inline-block; font-size: 14px; border: 2px solid #0f172a; border-radius: 4px;">
                              Schedule a Conversation
                            </a>
                          </div>

                          <p style="font-size: 13px; line-height: 1.6; color: #475569; margin: 0 0 8px 0;">
                            Anyone who has the link can see your results. Only share it with people you want to have access.
                          </p>

                          <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 20px 0;">

                          <p style="font-size: 11px; color: #94a3b8; line-height: 1.6; font-family: monospace; margin: 12px 0 0 0; text-transform: uppercase;">
                            BMR Solutions, LLC &middot; Confidential
                          </p>

                        </td>
                      </tr>
                    </table>

                  </div>
                </td>
              </tr>
            </table>
          `
        }
      ]
    };

    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify(sendgridPayload)
    });

    if (!response.ok) {
      console.error('send-vault-link SendGrid error:', response.status, await response.text());
      return res.status(500).json({ error: 'SENDGRID_ERROR' });
    }

    return res.status(200).json({ success: true });
  } catch (err: any) {
    console.error('send-vault-link error:', err?.message || err);
    return res.status(500).json({ error: 'SERVER_EXCEPTION' });
  }
}
