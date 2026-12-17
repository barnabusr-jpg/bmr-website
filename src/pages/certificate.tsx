import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { supabase } from '@/lib/supabaseClient';

// Admin-only. Checks whether two saved audits meet the rules, and issues the certificate when you approve.
// Open as /certificate?before=<first audit id>&after=<later audit id>.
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

export default function CertificateAdminPage() {
  const [ids, setIds] = useState<{ before: string; after: string }>({ before: '', after: '' });
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [evaluation, setEvaluation] = useState<any>(null);
  const [code, setCode] = useState<string | null>(null);
  const [revoked, setRevoked] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const before = params.get('before') || '';
    const after = params.get('after') || '';
    setIds({ before, after });
    let cancelled = false;
    (async () => {
      try {
        const who = await send('/api/admin/whoami');
        if (!who.ok) {
          if (!cancelled) setNeedsSignIn(true);
          return;
        }
        if (!UUID_RE.test(before) || !UUID_RE.test(after)) {
          if (!cancelled) setError('Open this page with the ids of the first review and the later review.');
          return;
        }
        const res = await send(`/api/admin/certificate?before=${before}&after=${after}`);
        const body = res.ok ? await res.json() : null;
        if (cancelled) return;
        if (!body) return setError('That check could not be loaded.');
        setEvaluation(body.evaluation);
        if (body.existing?.code) {
          setCode(body.existing.code);
          setRevoked(!!body.existing.revoked_at);
        }
      } catch {
        if (!cancelled) setError('That check could not be loaded.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function issue() {
    setBusy(true);
    setError('');
    try {
      const res = await send('/api/admin/certificate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ids),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.code) setCode(body.code);
      else setError(Array.isArray(body.reasons) ? body.reasons.join(' ') : body.error || 'Could not issue the certificate.');
    } finally {
      setBusy(false);
    }
  }

  async function revoke() {
    if (!code) return;
    setBusy(true);
    setError('');
    try {
      const res = await send('/api/admin/certificate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revoke: code }),
      });
      if (res.ok) setRevoked(true);
      else setError('Could not revoke the certificate.');
    } finally {
      setBusy(false);
    }
  }

  const link = code && typeof window !== 'undefined' ? `${window.location.origin}/certificate/${code}` : '';

  return (
    <main className="min-h-screen bg-slate-100 py-12 px-4">
      <Head>
        <title>Certificate approval</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <div className="max-w-2xl mx-auto space-y-4">
        {loading && !needsSignIn && !error && <div className="text-sm text-slate-500">Loading…</div>}
        {needsSignIn && (
          <div className="bg-white border border-slate-200 rounded-lg p-6 text-sm text-slate-700">
            Admin sign-in required. Sign in at /admin/dashboard, then reopen this page.
          </div>
        )}
        {error && !needsSignIn && (
          <div className="bg-white border border-red-200 rounded-lg p-4 text-sm text-red-800">{error}</div>
        )}
        {evaluation && (
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 text-sm text-slate-800">
            <h1 className="text-lg font-bold">Certificate of Progress: {evaluation.orgName || 'organization'}</h1>
            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="border border-slate-200 rounded p-3">
                <div className="font-bold text-slate-500 uppercase">First review</div>
                {evaluation.before ? `${evaluation.before.gaps} gaps in ${evaluation.before.answered} answers` : 'not available'}
              </div>
              <div className="border border-slate-200 rounded p-3">
                <div className="font-bold text-slate-500 uppercase">Later review</div>
                {evaluation.after ? `${evaluation.after.gaps} gaps in ${evaluation.after.answered} answers` : 'not available'}
              </div>
            </div>
            {evaluation.eligible ? (
              <p className="text-emerald-800">The later review meets the rules: fewer gaps, and a lower share of gaps.</p>
            ) : (
              <ul className="list-disc pl-5 text-amber-800 space-y-1">
                {evaluation.reasons.map((r: string) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            )}
            {!code && evaluation.eligible && (
              <button
                type="button"
                disabled={busy}
                onClick={issue}
                className="bg-slate-900 text-white text-xs font-mono font-bold px-5 py-2 rounded-md hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                Approve and issue certificate
              </button>
            )}
            {code && (
              <div className="space-y-2 border-t border-slate-200 pt-4">
                <p>
                  Certificate code: <span className="font-mono font-bold">{code}</span> {revoked && <strong className="text-red-700">(revoked)</strong>}
                </p>
                {!revoked && link && (
                  <p>
                    Link for the client: <a className="underline break-all" href={link}>{link}</a>
                  </p>
                )}
                {!revoked && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={revoke}
                    className="border border-red-300 text-red-800 text-xs font-mono font-bold px-4 py-2 rounded-md hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                  >
                    Revoke this certificate
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
