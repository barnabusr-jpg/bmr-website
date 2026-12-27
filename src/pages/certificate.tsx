import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { supabase } from '@/lib/supabaseClient';
import { VerificationCertificateView } from '../components/VerificationCertificateView';
import { certificateExpired, certificateExpiresAt } from '@/lib/certificateExpiry';

// Admin-only, the whole certificate process in one place. Nothing here is public.
//   /certificate?before=<first audit id>&after=<later audit id>   check the rules, approve, view, print
//   /certificate?code=PG-XXXX-XXXX                                 open an issued certificate (also how you check one)
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODE_RE = /^PG-[A-Z2-9]{4}-[A-Z2-9]{4}$/;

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

interface IssuedCert {
  code: string;
  org_name: string;
  issued_at: string;
  revoked_at: string | null;
}

export default function CertificateAdminPage() {
  const [ids, setIds] = useState<{ before: string; after: string }>({ before: '', after: '' });
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [evaluation, setEvaluation] = useState<any>(null);
  const [cert, setCert] = useState<IssuedCert | null>(null);
  const expired = cert ? certificateExpired(cert.issued_at) : false;
  const [signature, setSignature] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [lookup, setLookup] = useState('');
  const [printUrl, setPrintUrl] = useState('');

  async function load(before: string, after: string, code: string) {
    if (CODE_RE.test(code)) {
      const res = await send(`/api/admin/certificate?code=${code}`);
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.certificate) {
        setError(body?.error || 'That certificate could not be loaded.');
        return;
      }
      setCert(body.certificate);
      setSignature(body.signature || null);
      return;
    }
    if (!UUID_RE.test(before) || !UUID_RE.test(after)) {
      setError('Open this page with the ids of the first and later review, or with a certificate code.');
      return;
    }
    const res = await send(`/api/admin/certificate?before=${before}&after=${after}`);
    const body = res.ok ? await res.json() : null;
    if (!body) {
      setError('That check could not be loaded.');
      return;
    }
    setEvaluation(body.evaluation);
    setSignature(body.signature || null);
    setCert(body.existing || null);
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const before = params.get('before') || '';
    const after = params.get('after') || '';
    const code = (params.get('code') || '').toUpperCase();
    setIds({ before, after });
    let cancelled = false;
    (async () => {
      try {
        const who = await send('/api/admin/whoami');
        if (!who.ok) {
          if (!cancelled) setNeedsSignIn(true);
          return;
        }
        if (!cancelled) await load(before, after, code);
      } catch {
        if (!cancelled) setError('That page could not be loaded.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      if (res.ok && body.code) await load('', '', body.code);
      else setError(Array.isArray(body.reasons) ? body.reasons.join(' ') : body.error || 'Could not issue the certificate.');
    } finally {
      setBusy(false);
    }
  }

  // Opens the certificate as its own plain page (made by the server) and prints from there, like the PDF dossier.
  async function printCertificate() {
    if (!cert) return;
    setBusy(true);
    setError('');
    setPrintUrl('');
    try {
      const res = await send(`/api/admin/certificate-print?code=${encodeURIComponent(cert.code)}`);
      if (!res.ok) {
        setError('Could not open the printable certificate. Sign in again and retry.');
        return;
      }
      const html = await res.text();
      const blobUrl = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
      const opened = window.open(blobUrl, '_blank');
      if (!opened) {
        // The browser blocked the new tab. Offer a link the person can click instead.
        setPrintUrl(blobUrl);
      } else {
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
      }
    } catch {
      setError('Could not open the printable certificate.');
    } finally {
      setBusy(false);
    }
  }

  async function revoke() {
    if (!cert) return;
    if (!window.confirm('Revoke this certificate? It will be marked as no longer valid.')) return;
    setBusy(true);
    setError('');
    try {
      const res = await send('/api/admin/certificate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revoke: cert.code }),
      });
      if (res.ok) setCert({ ...cert, revoked_at: new Date().toISOString() });
      else setError('Could not revoke the certificate.');
    } finally {
      setBusy(false);
    }
  }

  const noIds = !UUID_RE.test(ids.before) && !CODE_RE.test((typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('code') || '' : '').toUpperCase());

  return (
    <main className="cert-page min-h-screen bg-slate-100 py-12 px-4">
      <Head>
        <title>Certificate</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <div className="max-w-5xl mx-auto space-y-4">
        {loading && !needsSignIn && !error && <div className="text-sm text-slate-500">Loading…</div>}
        {needsSignIn && (
          <div className="bg-white border border-slate-200 rounded-lg p-6 text-sm text-slate-700">
            Admin sign-in required. Sign in at /admin/dashboard, then reopen this page.
          </div>
        )}
        {error && !needsSignIn && <div className="bg-white border border-red-200 rounded-lg p-4 text-sm text-red-800 no-print">{error}</div>}

        {!needsSignIn && !loading && noIds && !cert && (
          <form
            className="bg-white border border-slate-200 rounded-lg p-4 flex gap-2 items-center no-print"
            onSubmit={(e) => {
              e.preventDefault();
              const c = lookup.trim().toUpperCase();
              if (CODE_RE.test(c)) window.location.href = `/certificate?code=${c}`;
              else setError('Codes look like PG-AB3K-7MNQ.');
            }}
          >
            <input
              value={lookup}
              onChange={(e) => setLookup(e.target.value)}
              placeholder="Certificate code, for example PG-AB3K-7MNQ"
              className="flex-1 bg-white text-slate-900 border border-slate-300 p-2 text-xs font-mono rounded [color-scheme:light] placeholder:text-slate-400"
            />
            <button type="submit" className="bg-slate-900 text-white text-xs font-mono font-bold px-4 py-2 rounded-md cursor-pointer">
              Open
            </button>
          </form>
        )}

        {evaluation && !cert && (
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 text-sm text-slate-800 no-print">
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
              <>
                <p className="text-emerald-800">The later review meets the rules: fewer gaps, and a lower share of gaps.</p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={issue}
                  className="bg-slate-900 text-white text-xs font-mono font-bold px-5 py-2 rounded-md hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  Approve and issue certificate
                </button>
              </>
            ) : (
              <ul className="list-disc pl-5 text-amber-800 space-y-1">
                {evaluation.reasons.map((r: string) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {cert && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-lg border border-slate-200 shadow-sm no-print">
              <span className="text-xs font-mono font-bold text-slate-600">
                {cert.code}
                {cert.revoked_at && <span className="ml-2 text-red-700">REVOKED</span>}
                {!cert.revoked_at && expired && <span className="ml-2 text-amber-700">EXPIRED</span>}
              </span>
              <div className="flex gap-2">
                {!cert.revoked_at && !expired && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={printCertificate}
                    className="bg-slate-900 text-white text-xs font-mono font-bold px-5 py-2 rounded-md hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                  >
                    Print or save as PDF
                  </button>
                )}
                {!cert.revoked_at && !expired && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={revoke}
                    className="border border-red-300 text-red-800 text-xs font-mono font-bold px-4 py-2 rounded-md hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                  >
                    Revoke
                  </button>
                )}
              </div>
            </div>
            {printUrl && (
              <div className="bg-white border border-amber-200 rounded-lg p-4 text-sm text-slate-800 no-print">
                Your browser blocked the new tab.{' '}
                <a href={printUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline">
                  Open the printable certificate
                </a>
              </div>
            )}
            {cert.revoked_at ? (
              <div className="bg-white border border-slate-200 rounded-lg p-6 text-sm text-slate-700">
                This certificate was revoked and is no longer valid.
              </div>
            ) : expired ? (
              <div className="bg-white border border-slate-200 rounded-lg p-6 text-sm text-slate-700">
                This certificate expired on {certificateExpiresAt(cert.issued_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} and is no longer valid. A certificate is valid for six months from the date it was issued.
              </div>
            ) : (
              <VerificationCertificateView orgName={cert.org_name} issuedAt={cert.issued_at} code={cert.code} signature={signature} />
            )}
          </>
        )}
      </div>
    </main>
  );
}
