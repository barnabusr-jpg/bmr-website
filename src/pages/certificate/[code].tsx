import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { VerificationCertificateView } from '../../components/VerificationCertificateView';

// Public page: shows a certificate for a valid code, or says it is not valid. Shows nothing else about the client.
export default function PublicCertificatePage() {
  const router = useRouter();
  const [state, setState] = useState<'loading' | 'ok' | 'revoked' | 'missing'>('loading');
  const [info, setInfo] = useState<{ orgName: string; issuedAt: string; code: string } | null>(null);

  useEffect(() => {
    if (!router.isReady) return;
    const code = String(router.query.code || '').toUpperCase();
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/certificate/${encodeURIComponent(code)}`, { cache: 'no-store' });
        const body = res.ok ? await res.json() : null;
        if (cancelled) return;
        if (!body?.found) return setState('missing');
        setInfo({ orgName: body.orgName, issuedAt: body.issuedAt, code: body.code });
        setState(body.valid ? 'ok' : 'revoked');
      } catch {
        if (!cancelled) setState('missing');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router.isReady, router.query.code]);

  return (
    <main className="min-h-screen bg-slate-100 py-12 px-4">
      <Head>
        <title>Certificate check</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <div className="max-w-5xl mx-auto space-y-6">
        {state === 'loading' && <div className="text-sm text-slate-500 text-center">Checking…</div>}
        {state === 'missing' && (
          <div className="bg-white border border-slate-200 rounded-lg p-6 text-sm text-slate-700 text-center">
            No certificate was found for this code.
          </div>
        )}
        {state === 'revoked' && (
          <div className="bg-white border border-slate-200 rounded-lg p-6 text-sm text-slate-700 text-center">
            This certificate is no longer valid.
          </div>
        )}
        {state === 'ok' && info && (
          <>
            <div className="flex justify-end no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="bg-slate-900 text-white text-xs font-mono font-bold px-5 py-2 rounded-md hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Print or save as PDF
              </button>
            </div>
            <VerificationCertificateView orgName={info.orgName} issuedAt={info.issuedAt} code={info.code} />
          </>
        )}
      </div>
    </main>
  );
}
