import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { cleanAccessCode, parseTrackAnswers } from '@/lib/submitGuards';
import { rateLimitOk } from '@/lib/routeGuards';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('CRITICAL_ENV_ERROR: Missing SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_URL');
    return res.status(500).json({ error: 'SERVER_CONFIG_ERROR', message: 'Service role key not configured.' });
  }

  if (!(await rateLimitOk(req, 'diag-submit', 20, '10 m'))) {
    return res.status(429).json({ error: 'TOO_MANY_REQUESTS', message: 'Please try again later.' });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  const { accessCode, responses, rawResponses } = req.body ?? {};

  const cleanCode = cleanAccessCode(accessCode);
  if (!cleanCode) {
    return res.status(400).json({ error: 'INVALID_ACCESS_CODE', message: 'Missing or invalid access code.' });
  }

  const parsed = parseTrackAnswers(responses ?? rawResponses ?? {});
  if (!parsed.ok) {
    return res.status(400).json({ error: 'INVALID_ANSWERS', message: parsed.error });
  }
  const answers = parsed.value;

  try {
    // 1. Locate operator by access code (service role; the code is letters and digits only)
    const { data: op, error: lookupError } = await supabaseAdmin
      .from('operators')
      .select('id, audit_id, status, persona_type, survey_completed')
      .ilike('access_code', cleanCode)
      .maybeSingle();

    if (lookupError) {
      console.error('OPERATOR_LOOKUP_ERROR:', lookupError.code || 'unknown');
      return res.status(500).json({ error: 'DB_LOOKUP_ERROR', message: 'Lookup failed.' });
    }

    if (!op) {
      return res.status(404).json({ error: 'INVALID_ACCESS_CODE', message: 'Operator not found.' });
    }

    const alreadyDone = {
      success: true,
      message: 'ALREADY_COMPLETED',
      isFinished: true,
      auditId: op.audit_id || null,
    };

    if (op.status === 'completed' || op.survey_completed === true) {
      return res.status(200).json(alreadyDone);
    }

    // 2. Save this track's answers on the operator and mark it complete.
    //    The survey_completed = false condition makes a double submit a no-op.
    const { data: updated, error: opError } = await supabaseAdmin
      .from('operators')
      .update({
        raw_responses: answers,
        status: 'completed',
        survey_completed: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', op.id)
      .eq('survey_completed', false)
      .select('id');

    if (opError) {
      console.error('OPERATOR_UPDATE_ERROR:', opError.code || 'unknown');
      return res.status(500).json({ error: 'OPERATOR_UPDATE_ERROR', message: 'Could not save answers.' });
    }
    if (!updated || updated.length === 0) {
      return res.status(200).json(alreadyDone);
    }

    // 3. Update the audit's track flags and status.
    //    audits.raw_responses is NOT written here: it holds the pulse-check answers (and Quad
    //    answers later), and each track's answers already live on its operator row.
    if (op.audit_id) {
      const persona = String(op.persona_type || '').toUpperCase();
      const auditPatch: Record<string, any> = { updated_at: new Date().toISOString() };

      if (persona.includes('TECH')) auditPatch.has_technical = true;
      else if (persona.includes('MANAGE')) auditPatch.has_managerial = true;
      else if (persona.includes('EXEC')) auditPatch.has_executive = true;

      const { data: activeNodes } = await supabaseAdmin
        .from('operators')
        .select('persona_type, status')
        .eq('audit_id', op.audit_id);

      const completedPersonas = new Set(
        activeNodes
          ?.filter((n) => n.status === 'completed' || n.persona_type === op.persona_type)
          .map((n) => String(n.persona_type).toUpperCase())
      );

      const isComplete =
        completedPersonas.has('TECHNICAL') &&
        completedPersonas.has('MANAGERIAL') &&
        completedPersonas.has('EXECUTIVE');

      if (isComplete || (activeNodes && activeNodes.filter((n) => n.status === 'completed').length >= 3)) {
        auditPatch.status = 'PENDING_RELEASE';
      }

      await supabaseAdmin.from('audits').update(auditPatch).eq('id', op.audit_id);

      return res.status(200).json({
        success: true,
        message: isComplete ? 'TRIANGULATION_COMPLETE' : 'SIGNAL_RECORDED',
        isFinished: isComplete,
        auditId: op.audit_id,
      });
    }

    return res.status(200).json({ success: true, message: 'SIGNAL_RECORDED', isFinished: false, auditId: null });
  } catch (error: any) {
    console.error('SUBMISSION_EXCEPTION:', error?.code || 'unknown');
    return res.status(500).json({ error: 'PROCESSING_FAILURE', message: 'Could not process the submission.' });
  }
}
