// Who provides the scope numbers for a Quad audit, kept in the audit_capstone table (server only).
// Mode CLIENT means the Operations Manager is asked for people and hours at the start of their track.
import {
  SRC_BMR, SRC_CLIENT, SRC_CLIENT_PENDING, SRC_MIXED, isClientLine, scopeModeFromSource, type ScopeMode,
} from './capstoneSource';

// open = the Operations Manager may (re)enter figures: nothing entered yet, or only the client has entered them.
export interface ScopeFlags { mode: ScopeMode; submitted: boolean; frozen: boolean; open: boolean }

const hasProvided = (activities: unknown): boolean =>
  Array.isArray(activities) && activities.some((a: any) => a && a.status === 'PROVIDED');

// Only yes/no flags. Never the numbers.
export async function readScopeFlags(db: any, auditId: string): Promise<ScopeFlags> {
  const { data, error } = await db
    .from('audit_capstone').select('scope_source, activities, frozen_at').eq('audit_id', auditId)
    .order('version', { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  if (!data) return { mode: 'BMR', submitted: false, frozen: false, open: false };
  const acts = Array.isArray(data.activities) ? data.activities : [];
  return {
    mode: scopeModeFromSource(data.scope_source),
    submitted: acts.some((a: any) => a && a.status === 'PROVIDED' && isClientLine(a.source)),
    frozen: !!data.frozen_at,
    open: !data.frozen_at && (data.scope_source === SRC_CLIENT_PENDING || data.scope_source === SRC_CLIENT),
  };
}

export type ApplyResult = { ok: true } | { ok: false; reason: 'BMR_VALUES_EXIST' | 'FROZEN' };

// Called by the admin-only send route. CLIENT turns the form on; BMR turns it off if nothing was entered.
export async function applyScopeMode(db: any, auditId: string, mode: ScopeMode): Promise<ApplyResult> {
  const { data: latest, error } = await db
    .from('audit_capstone').select('id, scope_source, activities, frozen_at').eq('audit_id', auditId)
    .order('version', { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;

  if (mode === 'CLIENT') {
    if (!latest) {
      const { error: insErr } = await db.from('audit_capstone').insert({
        audit_id: auditId, version: 1, scope_label: null, scope_source: SRC_CLIENT_PENDING, activities: [],
        total_hours_low: null, total_hours_likely: null, total_hours_high: null,
        total_cost_low: null, total_cost_likely: null, total_cost_high: null,
        engagement_fee: null, inputs_complete: false, updated_at: new Date().toISOString(),
      });
      if (insErr) throw insErr;
      return { ok: true };
    }
    if (latest.frozen_at) return { ok: false, reason: 'FROZEN' };
    const src = latest.scope_source;
    if (src === SRC_CLIENT_PENDING || src === SRC_CLIENT || src === SRC_MIXED) return { ok: true };
    if (hasProvided(latest.activities)) return { ok: false, reason: 'BMR_VALUES_EXIST' };
    const { error: upErr } = await db.from('audit_capstone')
      .update({ scope_source: SRC_CLIENT_PENDING, updated_at: new Date().toISOString() }).eq('id', latest.id);
    if (upErr) throw upErr;
    return { ok: true };
  }

  // BMR: remove an empty placeholder so the form is no longer offered. Anything entered stays.
  if (latest && !latest.frozen_at && latest.scope_source === SRC_CLIENT_PENDING && !hasProvided(latest.activities)) {
    const { error: delErr } = await db.from('audit_capstone').delete().eq('id', latest.id);
    if (delErr) throw delErr;
  }
  return { ok: true };
}

export { SRC_BMR };
