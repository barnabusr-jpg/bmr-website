import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { isAdminRequest } from '@/lib/routeGuards';
import { isUuidString } from '@/lib/submitGuards';
import { forensicQuestions } from '@/data/forensicQuestions';
import { buildReportSections, ScopeInfo } from '@/lib/capstoneReport';
import { describeScopeSource } from '@/lib/cockpitFigures';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const MAX_COMMENTARY = 4000;

async function loadAll(auditId: string) {
  const { data: audit, error: aErr } = await supabaseAdmin
    .from('audits').select('id, org_name, raw_responses').eq('id', auditId).maybeSingle();
  if (aErr) throw aErr;
  if (!audit) return null;
  const { data: cap, error: cErr } = await supabaseAdmin
    .from('audit_capstone')
    .select('total_hours_low, total_hours_likely, total_hours_high, inputs_complete, activities')
    .eq('audit_id', auditId).order('version', { ascending: false }).limit(1).maybeSingle();
  if (cErr) throw cErr;
  const { data: report, error: rErr } = await supabaseAdmin
    .from('capstone_reports')
    .select('version, commentary, released_at, snapshot')
    .eq('audit_id', auditId).order('version', { ascending: false }).limit(1).maybeSingle();
  if (rErr) throw rErr;
  const scope: ScopeInfo | null = cap
    ? {
        hoursLow: cap.total_hours_low === null ? null : Number(cap.total_hours_low),
        hoursLikely: cap.total_hours_likely === null ? null : Number(cap.total_hours_likely),
        hoursHigh: cap.total_hours_high === null ? null : Number(cap.total_hours_high),
        complete: !!cap.inputs_complete,
        sourceLabel: describeScopeSource(Array.isArray(cap.activities) ? (cap.activities as any[]) : []),
      }
    : null;
  return { audit, scope, report };
}

function cleanCommentary(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const t = v.replace(/\r\n/g, '\n').trim();
  return t.length <= MAX_COMMENTARY ? t : null;
}

// Admin-only. The report is for BMR to review; nothing here is sent to the client.
//   GET  ?auditId=<uuid>                                   -> { org, status, version, commentary, releasedAt, sections }
//   POST { auditId, action: 'save', commentary }           -> saves the commentary on the draft
//   POST { auditId, action: 'release' }                    -> freezes the draft as a released version
//   POST { auditId, action: 'newVersion' }                 -> starts the next draft after a release
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (!(await isAdminRequest(req))) return res.status(401).json({ error: 'Unauthorized' });

  try {
    if (req.method === 'GET') {
      const auditId = req.query.auditId;
      if (typeof auditId !== 'string' || !isUuidString(auditId)) return res.status(400).json({ error: 'Invalid audit id' });
      const all = await loadAll(auditId);
      if (!all) return res.status(404).json({ error: 'Audit not found' });
      const { audit, scope, report } = all;
      const released = !!report?.released_at;
      const sections = released && report?.snapshot
        ? report.snapshot
        : buildReportSections(audit.raw_responses, scope, forensicQuestions as any);
      return res.status(200).json({
        org: String(audit.org_name || '').replace(/_/g, ' '),
        status: released ? 'RELEASED' : 'DRAFT',
        version: report?.version ?? 1,
        commentary: report?.commentary ?? '',
        releasedAt: report?.released_at ?? null,
        sections,
      });
    }

    if (req.method === 'POST') {
      const auditId = req.body?.auditId;
      const action = req.body?.action;
      if (typeof auditId !== 'string' || !isUuidString(auditId)) return res.status(400).json({ error: 'Invalid audit id' });
      const all = await loadAll(auditId);
      if (!all) return res.status(404).json({ error: 'Audit not found' });
      const { audit, scope, report } = all;
      const released = !!report?.released_at;

      if (action === 'save') {
        const commentary = cleanCommentary(req.body?.commentary);
        if (commentary === null) return res.status(400).json({ error: `Commentary must be text of at most ${MAX_COMMENTARY} characters.` });
        if (released) return res.status(409).json({ error: 'This version is released and frozen. Start a new version to change it.' });
        if (!report) {
          const { error } = await supabaseAdmin.from('capstone_reports').insert({ audit_id: auditId, version: 1, commentary });
          if (error) throw error;
        } else {
          const { error } = await supabaseAdmin
            .from('capstone_reports').update({ commentary }).eq('audit_id', auditId).eq('version', report.version);
          if (error) throw error;
        }
        return res.status(200).json({ ok: true });
      }

      if (action === 'release') {
        if (released) return res.status(409).json({ error: 'This version is already released.' });
        const sections = buildReportSections(audit.raw_responses, scope, forensicQuestions as any);
        if (!report) {
          const { error } = await supabaseAdmin.from('capstone_reports').insert({
            audit_id: auditId, version: 1, commentary: '', snapshot: sections, released_at: new Date().toISOString(),
          });
          if (error) throw error;
        } else {
          const { error } = await supabaseAdmin
            .from('capstone_reports')
            .update({ snapshot: sections, released_at: new Date().toISOString() })
            .eq('audit_id', auditId).eq('version', report.version);
          if (error) throw error;
        }
        return res.status(200).json({ ok: true });
      }

      if (action === 'newVersion') {
        if (!report || !released) return res.status(409).json({ error: 'There is no released version to build on.' });
        const { error } = await supabaseAdmin
          .from('capstone_reports').insert({ audit_id: auditId, version: report.version + 1, commentary: report.commentary || '' });
        if (error) {
          if ((error as any).code === '23505') return res.status(409).json({ error: 'A new version already exists.' });
          throw error;
        }
        return res.status(200).json({ ok: true });
      }

      return res.status(400).json({ error: 'Unknown action.' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch {
    console.error('capstone-report route error');
    return res.status(500).json({ error: 'Something went wrong.' });
  }
}
