import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { rateLimitOk } from '@/lib/routeGuards';
import {
  cleanPulseAnswers,
  cleanPulseEmail,
  cleanPulseEntity,
  cleanPulseLens,
  cleanPulseName,
  cleanPulseSector,
  computePulseMetrics,
} from '@/lib/pulseCheckGuards';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  // Each pulse check creates an audit and an entity, so the number per visitor address is limited.
  if (!(await rateLimitOk(req, 'pulse-check', 20, '1 h'))) {
    return res.status(429).json({ error: 'TOO_MANY_REQUESTS' });
  }

  try {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};

    // 1. Check every field. Anything outside what the page offers is refused.
    const formattedEntity = cleanPulseEntity(body.entityName);
    const formattedEmail = cleanPulseEmail(body.email);
    const formattedOperator = cleanPulseName(body.operatorName);
    const personaType = cleanPulseLens(body.selectedLens);
    const sectorType = cleanPulseSector(body.sector);
    const safeAnswers = cleanPulseAnswers(body.answers);

    if (!formattedEntity || !formattedEmail || !formattedOperator || !personaType || !sectorType) {
      return res.status(400).json({ error: 'Missing or invalid intake fields.' });
    }
    if (!safeAnswers) {
      return res.status(400).json({ error: 'Invalid answers payload.' });
    }

    // 2. The score comes from the answers. Figures sent by the browser (body.metrics) are ignored.
    const { decay: decayPct, rework: reworkTax } = computePulseMetrics(safeAnswers);

    // Attach metadata to raw_responses JSONB block
    const enrichedResponses = {
      ...safeAnswers,
      OPERATOR_NAME: formattedOperator,
      PULSE_CHECK_COMPLETE: 'true',
    };

    // 3. Upsert Entity
    const { data: ent, error: entErr } = await supabaseAdmin
      .from('entities')
      .upsert({ name: formattedEntity }, { onConflict: 'name' })
      .select('id')
      .maybeSingle();

    if (entErr) throw entErr;
    if (!ent?.id) throw new Error('Entity upsert failed to return a valid ID');

    // 4. Insert snapshot audit.
    // roi_pct 6 and ai_spend 1.2 are the intake defaults the results page, dashboard and PDF fall back to.
    // They are kept for now so nothing visible changes (to be removed with the results page rework).
    const { data: auditData, error: auditErr } = await supabaseAdmin
      .from('audits')
      .insert([
        {
          org_name: formattedEntity,
          lead_email: formattedEmail,
          sector: sectorType,
          decay_pct: decayPct,
          rework_tax: reworkTax,
          raw_responses: enrichedResponses,
          status: 'COMPLETED',
          roi_pct: 6,
          ai_spend: 1.2,
        },
      ])
      .select('id')
      .maybeSingle();

    if (auditErr) throw auditErr;
    if (!auditData?.id) throw new Error('Audit creation failed to return a valid ID');

    return res.status(200).json({ success: true, auditId: auditData.id });
  } catch (error: any) {
    // The cause goes to the server log only.
    console.error('PULSE_CHECK_ERROR:', error?.code || 'unknown', error?.message || '');
    return res.status(500).json({ error: 'Request failed' });
  }
}
