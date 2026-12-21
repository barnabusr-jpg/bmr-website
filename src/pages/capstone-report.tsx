import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { supabase } from '@/lib/supabaseClient';
import { REPORT_COPY, toTeamView } from '@/lib/capstoneReport';

// Admin-only. The capstone report for one audit: review it, add commentary, release (freeze) it.
// Nothing on this page is sent to the client. Open as /capstone-report?audit=<audit id>.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function send(url: string, init?: RequestInit) {
  let token: string | undefined;
  try {
    const { data } = await supabase.auth.getSession();
    token = data?.session?.access_token;
  } catch {
    token = undefined;
  }
  return fetch(url, {
    cache: 'no-store',
    ...init,
    headers: { ...(init?.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2 break-inside-avoid">
      <h2 className="text-sm font-bold text-slate-900 border-b border-slate-300 pb-1">
        {n}. {title}
      </h2>
      <div className="text-sm text-slate-700 leading-relaxed space-y-2">{children}</div>
    </section>
  );
}

export default function CapstoneReportPage() {
  const [auditId, setAuditId] = useState('');
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [commentary, setCommentary] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [teamView, setTeamView] = useState(false);

  async function load(id: string) {
    const res = await send(`/api/admin/capstone-report?auditId=${id}`);
    const body = await res.json().catch(() => null);
    if (!res.ok || !body) {
      setError(body?.error || 'The report could not be loaded.');
      return;
    }
    setData(body);
    setCommentary(body.commentary || '');
  }

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('audit') || '';
    setAuditId(id);
    let cancelled = false;
    (async () => {
      try {
        const who = await send('/api/admin/whoami');
        if (!who.ok) {
          if (!cancelled) setNeedsSignIn(true);
          return;
        }
        if (!UUID_RE.test(id)) {
          if (!cancelled) setError('Open this page from the audit row on the admin dashboard.');
          return;
        }
        if (!cancelled) await load(id);
      } catch {
        if (!cancelled) setError('The report could not be loaded.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function act(action: 'save' | 'release' | 'newVersion') {
    if (action === 'release' && !window.confirm('Release this version? It will be frozen. Later changes need a new version.')) return;
    setBusy(true);
    setError('');
    setNote('');
    try {
      const res = await send('/api/admin/capstone-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ auditId, action, commentary }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error || 'That did not work.');
        return;
      }
      if (action === 'save') {
        // Saving may start the draft; load again so the page and the saved copy agree.
        setNote('Commentary saved.');
      }
      await load(auditId);
    } finally {
      setBusy(false);
    }
  }

  const s = data?.sections ? (teamView ? toTeamView(data.sections) : data.sections) : null;
  const released = data?.status === 'RELEASED';

  return (
    <main className="min-h-screen bg-slate-100 py-10 px-4">
      <Head>
        <title>Capstone report</title>
        <meta name="robots" content="noindex,nofollow" />
        <style>{`@media print { @page { margin: 0.6in; } body { background: #fff !important; } .no-print { display: none !important; } .capstone-sheet, .capstone-sheet * { visibility: visible !important; } .capstone-sheet { position: absolute !important; left: 0 !important; top: 0 !important; width: 100% !important; max-width: none !important; margin: 0 !important; } }`}</style>
      </Head>
      <div className="capstone-sheet max-w-3xl mx-auto space-y-4">
        {loading && !needsSignIn && !error && <div className="text-sm text-slate-500">Loading…</div>}
        {needsSignIn && (
          <div className="bg-white border border-slate-200 rounded-lg p-6 text-sm text-slate-700">
            Admin sign-in required. Sign in at /admin/dashboard, then reopen this page.
          </div>
        )}
        {error && !needsSignIn && <div className="bg-white border border-red-200 rounded-lg p-4 text-sm text-red-800 no-print">{error}</div>}

        {data && s && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-lg border border-slate-200 shadow-sm no-print">
              <span className="text-xs font-mono font-bold text-slate-600">
                Version {data.version} · {released ? `RELEASED ${new Date(data.releasedAt).toLocaleDateString('en-US')}` : 'DRAFT'} · internal, not sent to the client
              </span>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setTeamView(!teamView)} className="border border-slate-300 text-slate-900 bg-white text-xs font-mono font-bold px-4 py-2 rounded-md cursor-pointer">
                  {teamView ? 'Showing: team version' : 'Showing: sponsor version'}
                </button>
                <button type="button" onClick={() => window.print()} className="bg-slate-900 text-white text-xs font-mono font-bold px-4 py-2 rounded-md cursor-pointer">
                  Print or save as PDF
                </button>
                {!released && (
                  <button type="button" disabled={busy} onClick={() => act('release')} className="border border-slate-300 text-slate-900 bg-white text-xs font-mono font-bold px-4 py-2 rounded-md disabled:opacity-50 cursor-pointer">
                    Release (freeze)
                  </button>
                )}
                {released && (
                  <button type="button" disabled={busy} onClick={() => act('newVersion')} className="border border-slate-300 text-slate-900 bg-white text-xs font-mono font-bold px-4 py-2 rounded-md disabled:opacity-50 cursor-pointer">
                    Start new version
                  </button>
                )}
              </div>
            </div>

            <article className="bg-white border border-slate-200 rounded-lg p-8 space-y-6">
              <header className="border-b-2 border-slate-900 pb-3">
                <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500">BMR Solutions · Capstone report</p>
                <h1 className="text-2xl font-bold text-slate-900">{data.org}</h1>
              </header>

              <section className="space-y-2 break-inside-avoid">
                <h2 className="text-sm font-bold text-slate-900 border-b border-slate-300 pb-1">{REPORT_COPY.glanceTitle}</h2>
                <p className="text-sm text-slate-700 leading-relaxed">{s.atAGlance}</p>
                {teamView && <p className="text-xs text-slate-500">Team version: perspective names and per-perspective figures are left out.</p>}
              </section>

              <Section n={1} title="Differing perspectives">
                <p>{s.perspectives.text}</p>
                {s.perspectives.differing.length > 0 && (
                  <ul className="list-disc pl-5 space-y-1">
                    {s.perspectives.differing.map((d: any, i: number) => (
                      <li key={i}>
                        {d.area}: {d.a.role} answers describe a gap in {d.a.pct}% of answers, and {d.b.role} answers in {d.b.pct}%.
                      </li>
                    ))}
                  </ul>
                )}
              </Section>

              <Section n={2} title="How strong the evidence is">
                <p>{s.evidence ? s.evidence.text : 'No answers are saved yet.'}</p>
              </Section>

              <Section n={3} title="What would need to be true before spending more on AI">
                <p>{REPORT_COPY.gapsIntro}</p>
                {s.gapsByArea.length === 0 && <p>No answers marked C or D are saved.</p>}
                {s.gapsByArea.map((g: any) => (
                  <div key={g.area} className="space-y-1">
                    <p className="font-semibold text-slate-900">
                      {g.area} ({g.count})
                    </p>
                    <ul className="list-disc pl-5 space-y-1">
                      {g.items.map((it: any) => (
                        <li key={it.id}>
                          {it.topic || 'Gap'}
                          {it.text ? `: ${it.text}` : ''} <span className="text-slate-400">({it.role ? `${it.role}, ` : ''}answer {it.letter})</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </Section>

              <Section n={4} title="Where to start">
                <p>{REPORT_COPY.startIntro}</p>
                {s.startOrder.length > 0 && (
                  <ol className="list-decimal pl-5 space-y-1">
                    {s.startOrder.map((o: any) => (
                      <li key={o.area}>
                        {o.area} ({o.count} {o.count === 1 ? 'gap' : 'gaps'})
                      </li>
                    ))}
                  </ol>
                )}
              </Section>

              <Section n={5} title="Rework Tax in hours">
                <p>{s.hours.text}</p>
              </Section>

              <Section n={6} title={REPORT_COPY.questionsTitle}>
                <p>{REPORT_COPY.questionsIntro}</p>
                <ul className="list-disc pl-5 space-y-1">
                  {(s.questions || []).map((q: string, i: number) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </Section>

              <Section n={7} title="BMR commentary">
                {released ? (
                  <p className="whitespace-pre-wrap">{data.commentary || 'No commentary added.'}</p>
                ) : (
                  <div className="space-y-2 no-print">
                    <textarea
                      value={commentary}
                      onChange={(e) => setCommentary(e.target.value)}
                      rows={6}
                      maxLength={4000}
                      placeholder={REPORT_COPY.commentaryHint}
                      className="w-full bg-white text-slate-900 border border-slate-300 p-3 text-sm rounded [color-scheme:light] placeholder:text-slate-400"
                    />
                    <button type="button" disabled={busy} onClick={() => act('save')} className="bg-slate-900 text-white text-xs font-mono font-bold px-4 py-2 rounded-md disabled:opacity-50 cursor-pointer">
                      Save commentary
                    </button>
                    {note && <span className="text-xs text-emerald-700 ml-2">{note}</span>}
                  </div>
                )}
                {!released && <p className="whitespace-pre-wrap hidden print:block">{commentary || 'No commentary added.'}</p>}
                <p className="text-xs text-slate-500">{REPORT_COPY.commentaryNote}</p>
              </Section>

              <Section n={8} title="How we worked this out">
                <p>{REPORT_COPY.method(s.generatedOn, data.version)}</p>
              </Section>
            </article>
          </>
        )}
      </div>
    </main>
  );
}
