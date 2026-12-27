import React, { useEffect, useState } from 'react';
import Head from 'next/head';

// Public page: confirm a Certificate of Progress by its code. Shows only the organization name,
// the issue date and whether the certificate is still valid (not revoked and within six months of issue).
const CODE_RE = /^PG-[A-Z2-9]{4}-[A-Z2-9]{4}$/;

type Result =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'valid'; orgName: string; issuedAt: string; expiresAt: string }
  | { kind: 'expired'; orgName: string; issuedAt: string; expiresAt: string }
  | { kind: 'revoked'; orgName: string }
  | { kind: 'missing' }
  | { kind: 'error'; message: string };

export default function VerifyCertificatePage() {
  const [code, setCode] = useState('');
  const [result, setResult] = useState<Result>({ kind: 'idle' });

  async function check(raw: string) {
    const c = raw.trim().toUpperCase();
    setCode(c);
    if (!CODE_RE.test(c)) {
      setResult({ kind: 'missing' });
      return;
    }
    setResult({ kind: 'checking' });
    try {
      const res = await fetch(`/api/verify-certificate?code=${encodeURIComponent(c)}`, { cache: 'no-store' });
      const body = await res.json().catch(() => ({}));
      if (res.status === 429) return setResult({ kind: 'error', message: body.error || 'Too many checks. Please try again in a few minutes.' });
      if (!res.ok) return setResult({ kind: 'error', message: body.error || 'The check is not available right now.' });
      if (!body.found) return setResult({ kind: 'missing' });
      if (!body.valid && body.expired) return setResult({ kind: 'expired', orgName: body.orgName, issuedAt: body.issuedAt, expiresAt: body.expiresAt });
      if (!body.valid) return setResult({ kind: 'revoked', orgName: body.orgName });
      setResult({ kind: 'valid', orgName: body.orgName, issuedAt: body.issuedAt, expiresAt: body.expiresAt });
    } catch {
      setResult({ kind: 'error', message: 'The check is not available right now.' });
    }
  }

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('code');
    if (fromUrl) check(fromUrl);
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 py-16 px-4">
      <Head>
        <title>Check a certificate | BMR Solutions</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <div className="max-w-xl mx-auto space-y-6">
        <div className="space-y-2 text-center">
          <p className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500">BMR Solutions</p>
          <h1 className="text-2xl font-bold text-slate-900">Check a Certificate of Progress</h1>
          <p className="text-sm text-slate-600">Enter the certificate code printed at the bottom of the certificate.</p>
        </div>

        <form
          className="bg-white border border-slate-200 rounded-lg p-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            check(code);
          }}
        >
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="PG-AB3K-7MNQ"
            aria-label="Certificate code"
            autoComplete="off"
            className="flex-1 bg-white text-slate-900 border border-slate-300 p-2 text-sm font-mono rounded [color-scheme:light] placeholder:text-slate-400"
          />
          <button type="submit" className="bg-slate-900 text-white text-sm font-bold px-5 py-2 rounded-md hover:bg-slate-800 cursor-pointer">
            Check
          </button>
        </form>

        {result.kind === 'checking' && <p className="text-sm text-slate-500 text-center">Checking…</p>}
        {result.kind === 'valid' && (
          <div className="bg-white border border-emerald-300 rounded-lg p-5 text-sm text-slate-800 space-y-1">
            <p className="font-bold text-emerald-800">This certificate is valid.</p>
            <p>Organization: <strong>{result.orgName}</strong></p>
            <p>Issued: {new Date(result.issuedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
            <p>Valid until: {new Date(result.expiresAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
            <p className="text-xs text-slate-500 pt-2">
              Compare the name and date with the certificate you were given. This check confirms the certificate was issued by BMR Solutions. It does not confirm security, compliance or any particular result.
            </p>
          </div>
        )}
        {result.kind === 'expired' && (
          <div className="bg-white border border-amber-300 rounded-lg p-5 text-sm text-slate-800 space-y-1">
            <p className="font-bold text-amber-800">This certificate has expired.</p>
            <p>Organization: <strong>{result.orgName}</strong></p>
            <p>Issued: {new Date(result.issuedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
            <p>Expired: {new Date(result.expiresAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
            <p className="text-xs text-slate-500 pt-2">A certificate is valid for six months from the date it was issued. Please contact BMR Solutions if you have questions.</p>
          </div>
        )}
        {result.kind === 'revoked' && (
          <div className="bg-white border border-amber-300 rounded-lg p-5 text-sm text-slate-800">
            <p className="font-bold text-amber-800">This certificate is no longer valid.</p>
            <p>Please contact BMR Solutions if you have questions.</p>
          </div>
        )}
        {result.kind === 'missing' && (
          <div className="bg-white border border-slate-300 rounded-lg p-5 text-sm text-slate-800">
            <p className="font-bold">No certificate was found for that code.</p>
            <p>Check the code and try again, or contact BMR Solutions.</p>
          </div>
        )}
        {result.kind === 'error' && (
          <div className="bg-white border border-red-200 rounded-lg p-5 text-sm text-red-800">{result.message}</div>
        )}
      </div>
    </main>
  );
}
