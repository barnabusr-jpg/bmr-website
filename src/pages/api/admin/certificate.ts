import type { NextApiRequest, NextApiResponse } from 'next';
import { randomBytes } from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { isAdminRequest } from '@/lib/routeGuards';
import { isUuidString } from '@/lib/submitGuards';
import { evaluateCertificate, CertAudit } from '@/lib/certificateRules';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function makeCode(): string {
  const bytes = randomBytes(8);
  const chars = Array.from(bytes, (b: number) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
  return `PG-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

// Optional hand signature, kept in a server setting (CERT_SIGNATURE_DATA_URL, a small PNG as a data: address)
// and handed only to signed-in admins. It is never part of the public site files.
function signatureFromEnv(): string | null {
  const v = process.env.CERT_SIGNATURE_DATA_URL || '';
  return /^data:image\/(png|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 200000 ? v : null;
}

async function loadAudit(id: string): Promise<CertAudit | null> {
  const { data, error } = await supabaseAdmin
    .from('audits').select('id, org_name, created_at, raw_responses').eq('id', id).maybeSingle();
  if (error) throw error;
  return (data as CertAudit) || null;
}

// Admin-only.
//   GET  ?code=<code>                  -> { certificate, signature }  (open an issued certificate)
//   GET  ?before=<uuid>&after=<uuid>   -> { evaluation, existing, signature }  (does nothing, only checks the rules)
//   POST { before, after }             -> { code }  issues the certificate if the rules are met
//   POST { revoke: "<code>" }          -> { ok: true }
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (!(await isAdminRequest(req))) return res.status(401).json({ error: 'Unauthorized' });

  try {
    if (req.method === 'GET') {
      const { before, after, code } = req.query;
      if (typeof code === 'string') {
        const c = code.toUpperCase();
        if (!/^PG-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(c)) return res.status(400).json({ error: 'Invalid code.' });
        const { data, error } = await supabaseAdmin
          .from('certificates').select('code, org_name, issued_at, revoked_at').eq('code', c).maybeSingle();
        if (error) throw error;
        if (!data) return res.status(404).json({ error: 'No certificate with that code.' });
        return res.status(200).json({ certificate: data, signature: signatureFromEnv() });
      }
      if (typeof before !== 'string' || typeof after !== 'string' || !isUuidString(before) || !isUuidString(after)) {
        return res.status(400).json({ error: 'Provide the ids of the first and later review.' });
      }
      const [b, a] = await Promise.all([loadAudit(before), loadAudit(after)]);
      const evaluation = evaluateCertificate(b, a);
      const { data: existing, error } = await supabaseAdmin
        .from('certificates').select('code, org_name, issued_at, revoked_at').eq('before_audit_id', before).eq('after_audit_id', after).maybeSingle();
      if (error) throw error;
      return res.status(200).json({ evaluation, existing: existing || null, signature: signatureFromEnv() });
    }

    if (req.method === 'POST') {
      const revoke = req.body?.revoke;
      if (typeof revoke === 'string') {
        if (!/^PG-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(revoke)) return res.status(400).json({ error: 'Invalid code.' });
        const { data, error } = await supabaseAdmin
          .from('certificates').update({ revoked_at: new Date().toISOString() }).eq('code', revoke).select('code').maybeSingle();
        if (error) throw error;
        if (!data) return res.status(404).json({ error: 'No certificate with that code.' });
        return res.status(200).json({ ok: true });
      }

      const before = req.body?.before;
      const after = req.body?.after;
      if (typeof before !== 'string' || typeof after !== 'string' || !isUuidString(before) || !isUuidString(after)) {
        return res.status(400).json({ error: 'Provide the ids of the first and later review.' });
      }
      const [b, a] = await Promise.all([loadAudit(before), loadAudit(after)]);
      const evaluation = evaluateCertificate(b, a);
      if (!evaluation.eligible || !evaluation.before || !evaluation.after) {
        return res.status(422).json({ error: 'Not eligible.', reasons: evaluation.reasons });
      }
      const { data: existing } = await supabaseAdmin
        .from('certificates').select('code').eq('before_audit_id', before).eq('after_audit_id', after).maybeSingle();
      if (existing) return res.status(200).json({ code: existing.code, alreadyIssued: true });

      for (let attempt = 0; attempt < 3; attempt++) {
        const code = makeCode();
        const { error } = await supabaseAdmin.from('certificates').insert({
          code,
          org_name: evaluation.orgName,
          before_audit_id: before,
          after_audit_id: after,
          answered_before: evaluation.before.answered,
          gaps_before: evaluation.before.gaps,
          answered_after: evaluation.after.answered,
          gaps_after: evaluation.after.gaps,
        });
        if (!error) return res.status(200).json({ code });
        if (error.code !== '23505') throw error;
      }
      return res.status(500).json({ error: 'Could not create a unique code. Try again.' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('certificate route error');
    return res.status(500).json({ error: 'Something went wrong.' });
  }
}
