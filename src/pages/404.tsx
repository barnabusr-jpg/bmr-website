import React from 'react';
import Link from 'next/link';
import Head from 'next/head';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function Custom404() {
  return (
    <>
      <Head>
        <title>Page Not Found | BMR Solutions</title>
        <meta name="robots" content="noindex" />
      </Head>
      <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-red-100 selection:text-red-900 overflow-x-hidden relative flex flex-col">
        <Header />
        <main className="flex-grow flex items-center justify-center pt-32 sm:pt-40 pb-20 px-4 sm:px-6">
          <div className="text-center max-w-xl space-y-6">
            <span className="text-red-700 font-mono text-xs font-bold tracking-widest uppercase block">
              // ERROR 404
            </span>
            <h1 className="text-6xl sm:text-8xl font-black text-slate-950 leading-none">404</h1>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-slate-950">
              THIS PAGE WAS <span className="text-red-700">NOT FOUND.</span>
            </h2>
            <p className="text-slate-700 leading-relaxed">
              The page may have moved or no longer exists. Use the links below to find what you need.
            </p>
            <div className="pt-4 flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link
                href="/pulse-check"
                className="bg-slate-950 text-white px-8 py-4 font-mono text-xs font-bold uppercase tracking-wider hover:bg-red-700 transition-colors no-underline"
              >
                START THE PULSE CHECK
              </Link>
              <Link
                href="/"
                className="border border-slate-300 bg-white text-slate-950 px-8 py-4 font-mono text-xs font-bold uppercase tracking-wider hover:border-red-700 hover:text-red-700 transition-colors no-underline"
              >
                BACK TO HOME
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    </>
  );
}
