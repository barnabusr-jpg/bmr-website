import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Mail, ArrowRight, Activity } from 'lucide-react';

export default function ContactPage() {
  return (
    <>
      <Head>
        <title>Contact | BMR Solutions</title>
        <meta name="description" content="Start a conversation with BMR Solutions, or begin with the Pulse Check." />
        <link rel="canonical" href="https://www.bmradvisory.co/contact" />
      </Head>

      <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-red-100 selection:text-red-900 overflow-x-hidden relative flex flex-col">
        <Header />

        <main className="flex-grow pt-32 sm:pt-40 pb-20 px-4 sm:px-6 md:px-12 max-w-7xl mx-auto w-full text-left">
          <div className="space-y-6 max-w-4xl">
            <span className="text-red-700 font-mono text-xs font-bold tracking-widest uppercase block">
              CONTACT // START A CONVERSATION
            </span>
            <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tight text-slate-950 leading-none">
              START A <span className="text-red-700">CONVERSATION.</span>
            </h1>
            <p className="text-lg sm:text-xl text-slate-800 leading-relaxed font-normal">
              If you see a gap between what was promised and what was delivered, tell us about it. BMR can help your leadership team see it clearly.
            </p>
          </div>

          <div className="mt-16 grid md:grid-cols-2 gap-8 max-w-5xl">
            {/* Direct contact */}
            <div className="border border-slate-200 bg-white p-8 rounded-sm shadow-sm flex flex-col justify-between space-y-10">
              <div className="space-y-8">
                <span className="text-red-700 font-mono text-xs font-bold tracking-widest uppercase block">
                  CONTACT BMR
                </span>

                <div className="flex items-start gap-5">
                  <div className="bg-slate-100 border border-slate-200 p-3 rounded-sm">
                    <Mail className="h-6 w-6 text-red-700" />
                  </div>
                  <div>
                    <p className="text-slate-950 font-bold tracking-tight mb-1">Email Us</p>
                    <a
                      href="mailto:hello@bmradvisory.co"
                      className="text-slate-600 hover:text-red-700 transition-colors"
                    >
                      hello@bmradvisory.co
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-5">
                  <div className="bg-slate-100 border border-slate-200 rounded-sm w-12 h-12 flex items-center justify-center">
                    <span className="text-red-700 font-bold">in</span>
                  </div>
                  <div>
                    <p className="text-slate-950 font-bold tracking-tight mb-1">Connect</p>
                    <a
                      href="https://www.linkedin.com/in/barnabus-roundtree/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-600 hover:text-red-700 transition-colors"
                    >
                      LinkedIn
                    </a>
                  </div>
                </div>
              </div>

              <a
                href="mailto:hello@bmradvisory.co?subject=Inquiry%20about%20the%20Promise%20Gap%E2%84%A2%20reading"
                className="w-full inline-flex items-center justify-between bg-slate-950 text-white px-6 py-4 font-mono text-xs font-bold uppercase tracking-wider hover:bg-red-700 transition-colors no-underline"
              >
                SEND AN EMAIL <ArrowRight size={16} />
              </a>
            </div>

            {/* Pulse Check */}
            <div className="border border-slate-200 border-t-4 border-t-red-700 bg-white p-8 rounded-sm shadow-sm flex flex-col justify-between space-y-10">
              <div className="space-y-5">
                <span className="text-red-700 font-mono text-xs font-bold tracking-widest uppercase block">
                  THE PULSE CHECK
                </span>
                <h2 className="text-2xl font-black text-slate-950 leading-tight tracking-tight uppercase">
                  See your first reading
                </h2>
                <p className="text-slate-700 leading-relaxed font-normal">
                  You can take the pulse check before we talk. From your own seat, it gives a first sign of whether a gap exists, in about three minutes.
                </p>
                <div className="flex items-center gap-2 text-slate-600 font-mono text-[10px] tracking-wider font-bold uppercase">
                  <Activity size={14} className="text-red-700 shrink-0" />
                  10 QUESTIONS · ABOUT 3 MINUTES
                </div>
              </div>

              <Link
                href="/pulse-check"
                className="w-full inline-flex items-center justify-between bg-slate-950 text-white px-6 py-4 font-mono text-xs font-bold uppercase tracking-wider hover:bg-red-700 transition-colors no-underline"
              >
                START THE PULSE CHECK <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}
