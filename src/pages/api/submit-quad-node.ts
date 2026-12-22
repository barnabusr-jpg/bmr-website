import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { cleanAccessCode, isQuadMarker, isUuidString, parseQuadAnswers } from '@/lib/submitGuards';
import { isAdminRequest, rateLimitOk } from '@/lib/routeGuards';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!(await rateLimitOk(req, 'quad-submit', 60, '10 m'))) {
    return res.status(429).json({ error: 'TOO_MANY_REQUESTS' });
  }

  const { auditId, accessCode, markerKey, personaAnswers } = req.body ?? {};

  if (!isUuidString(auditId) || !isQuadMarker(markerKey)) {
    return res.status(400).json({ error: 'MISSING_REQUIRED_FIELDS' });
  }

  const parsed = parseQuadAnswers(personaAnswers);
  if (!parsed.ok) {
    return res.status(400).json({ error: 'INVALID_ANSWERS', message: parsed.error });
  }

  try {
    // Who is calling? Either the signed-in admin, or a stakeholder whose access code belongs to
    // this audit. Anyone else is refused before anything is read or written.
    const isAdmin = await isAdminRequest(req);
    let operatorId: string | null = null;

    if (!isAdmin) {
      const code = cleanAccessCode(accessCode);
      if (!code) return res.status(403).json({ error: 'Forbidden' });

      const { data: op, error: opErr } = await supabaseAdmin
        .from('operators')
        .select('id, audit_id')
        .ilike('access_code', code)
        .eq('audit_id', auditId)
        .maybeSingle();

      if (opErr) throw opErr;
      if (!op) return res.status(403).json({ error: 'Forbidden' });
      operatorId = op.id;
    }

    // Save in one database step so two stakeholders submitting at the same moment cannot overwrite each other.
    const patch = { ...parsed.value, [markerKey]: new Date().toISOString() };
    let mergedResponses: Record<string, unknown> | null = null;

    const { data: merged, error: rpcErr } = await supabaseAdmin.rpc('merge_audit_responses', {
      p_audit_id: auditId,
      p_patch: patch,
    });

    if (!rpcErr) {
      mergedResponses = merged as Record<string, unknown> | null;
      if (!mergedResponses) return res.status(404).json({ error: 'NOT_FOUND' });
    } else if (rpcErr.code === 'PGRST202' || rpcErr.code === '42883') {
      // The database function is not installed yet: use the earlier read-merge-write save.
      const { data: currentAudit, error: fetchErr } = await supabaseAdmin
        .from('audits')
        .select('raw_responses')
        .eq('id', auditId)
        .single();
      if (fetchErr) throw fetchErr;

      const existingRaw =
        currentAudit?.raw_responses &&
        typeof currentAudit.raw_responses === 'object' &&
        !Array.isArray(currentAudit.raw_responses)
          ? currentAudit.raw_responses
          : {};
      mergedResponses = { ...existingRaw, ...patch };

      const { error: updateErr } = await supabaseAdmin
        .from('audits')
        .update({ raw_responses: mergedResponses })
        .eq('id', auditId);
      if (updateErr) throw updateErr;
    } else {
      throw rpcErr;
    }

    if (operatorId) {
      await supabaseAdmin
        .from('operators')
        .update({ survey_completed: true, status: 'completed' })
        .eq('id', operatorId);
    }

    return res.status(200).json({ status: 'SUCCESS', raw_responses: mergedResponses });
  } catch (err: any) {
    console.error('SUBMIT_QUAD_NODE_ERROR:', err?.code || 'unknown');
    return res.status(500).json({ error: 'Failed to save quad node response' });
  }
}
