import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { isUuidString } from '@/lib/submitGuards';
import { rateLimitOk } from '@/lib/routeGuards';
import { summarizeFocusAreas } from '@/lib/pulseAnswerSummary';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// The only fields the client results page shows. Nothing else is ever returned
// (no emails, no operator data). The pulse-check answers are never returned as stored; only the
// short focus_areas summary below (the weakest areas with the person's own answer wording) is added.
const FIELDS = [
  'id', 'created_at', 'updated_at', 'compiled_at', 'org_name', 'sector', 'sector_multiplier',
  'status', 'decay_pct', 'ai_spend', 'roi_pct', 'fractures', 'anomalies', 'is_released', 'is_locked',
] as const;

// Intake defaults the pulse check writes on every audit. Before release the client must see these,
// never a figure an admin is still adjusting with the workshop sliders.
const INTAKE_AI_SPEND = 1.2;
const INTAKE_ROI_PCT = 6;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const id = req.query.id;
  if (!isUuidString(id)) {
    return res.status(404).json({ error: 'Not found' });
  }

  if (!(await rateLimitOk(req, 'audit-read', 60, '1 m'))) {
    return res.status(429).json({ error: 'TOO_MANY_REQUESTS' });
  }

  try {
    const { data, error } = await supabaseAdmin
      .from('audits')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Not found' });

    const row = data as Record<string, any>;
    const out: Record<string, any> = {};
    for (const f of FIELDS) {
      if (f in row) out[f] = row[f];
    }

    const status = String(row.status || '').toUpperCase();
    const released = Boolean(row.is_released) || status === 'LOCKED' || Boolean(row.is_locked);
    if (!released) {
      out.ai_spend = INTAKE_AI_SPEND;
      out.roi_pct = INTAKE_ROI_PCT;
    }

    out.focus_areas = summarizeFocusAreas(row.raw_responses);

    return res.status(200).json({ audit: out });
  } catch (err: any) {
    console.error('AUDIT_READ_ERROR:', err?.code || 'unknown');
    return res.status(500).json({ error: 'Unable to load results.' });
  }
}
