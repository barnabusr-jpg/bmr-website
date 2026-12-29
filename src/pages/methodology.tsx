import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Activity, Award, ChevronRight, Lock } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const PAGE_TITLE = 'How BMR reads the Promise Gap™ | BMR Solutions';
const PAGE_DESCRIPTION =
  'The Promise Gap™ method: a 10-question pulse check from one lens, a full role-based reading, and a report leaders can use.';

export default function Methodology() {
  const router = useRouter();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    "headline": "How BMR reads the Promise Gap™",
    "description": PAGE_DESCRIPTION,
    "about": [
      {
        "@type": "DefinedTerm",
        "name": "Promise Gap",
        "description": "The drift between what was promised and what was delivered, where communication, accountability, and context are lost."
      }
    ],
    "url": "https://www.bmradvisory.co/methodology",
    "publisher": {
      "@type": "Organization",
      "name": "BMR Solutions",
      "url": "https://www.bmradvisory.co"
    },
    "author": {
      "@type": "Organization",
      "name": "BMR Solutions",
      "url": "https://www.bmradvisory.co"
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": "https://www.bmradvisory.co/methodology"
    }
  };

  return (
    <>
      <Head>
        <title>{PAGE_TITLE}</title>
        <meta name="description" content={PAGE_DESCRIPTION} />
        <link rel="canonical" href="https://www.bmradvisory.co/methodology" />
        <meta property="og:title" content={PAGE_TITLE} />
        <meta property="og:description" content={PAGE_DESCRIPTION} />
        <meta property="og:url" content="https://www.bmradvisory.co/methodology" />
        <meta property="og:type" content="website" />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </Head>

      <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-red-100 selection:text-red-900 overflow-x-hidden relative flex flex-col">
        <Header />

        <main className="flex-grow pt-32 sm:pt-40 pb-20 px-4 sm:px-6 md:px-12 max-w-7xl mx-auto relative w-full text-left">

          {/* --- HEADING BLOCK --- */}
          <div className="space-y-6 max-w-4xl">
            <span className="text-red-700 font-mono text-xs font-bold tracking-widest uppercase block">
              HOW BMR READS THE PROMISE GAP™
            </span>
            <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tight text-slate-950 leading-none">
              THE PROMISE GAP™ <span className="text-red-700">METHOD.</span>
            </h1>
            <p className="text-lg sm:text-xl text-slate-800 leading-relaxed font-normal">
              Transformation rarely fails because of bad tools. It fails when trust breaks between vision and delivery. Every organization begins with an intention to modernize, automate, or transform. But between what was promised and what was delivered, alignment can slip. Teams lose confidence, and stakeholders lose clarity. The result is not always failure. Often, it is drift.
            </p>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-normal border-l-2 border-slate-300 pl-4">
              <strong className="text-slate-950">The Promise Gap™</strong> is that drift. It is where communication, accountability, and context are lost between those who shape the story and those who must deliver it. Closing it starts with awareness: understanding the friction that slows progress and reduces value.
            </p>
          </div>

          {/* --- THREE LENSES --- */}
          <div className="mt-16 space-y-6">
            <h2 className="text-2xl sm:text-3xl font-black uppercase text-slate-950">
              THREE <span className="text-red-700">LENSES.</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-mono text-xs">
              <div className="border border-slate-200 bg-white p-6 space-y-3 relative rounded-sm shadow-sm flex flex-col justify-between">
                <div className="space-y-3">
                  <span className="text-red-700 font-bold text-xs block">// 01 // THE TRUST LENS</span>
                  <h3 className="text-lg font-black uppercase text-slate-950">TRUST</h3>
                  <span className="text-xs font-bold text-slate-700 block uppercase">Human-AI Integration</span>
                  <p className="text-xs text-slate-600 font-sans leading-relaxed">
                    How people and AI work together, and whether people believe in the results
                  </p>
                </div>
                <Link href="/briefings" className="text-[10px] font-mono font-bold text-red-700 hover:text-slate-950 block pt-3 border-t border-slate-100 no-underline">
                  SEE THE EXAMPLES →
                </Link>
              </div>

              <div className="border border-slate-200 bg-white p-6 space-y-3 relative rounded-sm shadow-sm flex flex-col justify-between">
                <div className="space-y-3">
                  <span className="text-slate-500 font-bold text-xs block">// 02 // THE EVOLVE LENS</span>
                  <h3 className="text-lg font-black uppercase text-slate-950">EVOLVE</h3>
                  <span className="text-xs font-bold text-slate-700 block uppercase">Adoption and Value Systems</span>
                  <p className="text-xs text-slate-600 font-sans leading-relaxed">
                    Whether adoption links what was intended to what is delivered
                  </p>
                </div>
                <Link href="/briefings" className="text-[10px] font-mono font-bold text-red-700 hover:text-slate-950 block pt-3 border-t border-slate-100 no-underline">
                  SEE THE EXAMPLES →
                </Link>
              </div>

              <div className="border border-slate-200 bg-white p-6 space-y-3 relative rounded-sm shadow-sm flex flex-col justify-between">
                <div className="space-y-3">
                  <span className="text-red-700 font-bold text-xs block">// 03 // THE GOVERN LENS</span>
                  <h3 className="text-lg font-black uppercase text-slate-950">GOVERN</h3>
                  <span className="text-xs font-bold text-slate-700 block uppercase">Institutional Governance Framework</span>
                  <p className="text-xs text-slate-600 font-sans leading-relaxed">
                    Whether safeguards exist, have owners, and are followed
                  </p>
                </div>
                <Link href="/briefings" className="text-[10px] font-mono font-bold text-red-700 hover:text-slate-950 block pt-3 border-t border-slate-100 no-underline">
                  SEE THE EXAMPLES →
                </Link>
              </div>
            </div>
          </div>

          {/* --- FOUR STEPS --- */}
          <div className="mt-20 pt-16 border-t border-slate-200 space-y-8">
            <h2 className="text-3xl sm:text-5xl font-black uppercase text-slate-950">
              FOUR <span className="text-red-700">STEPS.</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 font-mono text-xs">
              <div className="border border-slate-200 bg-white p-6 space-y-2 rounded-sm shadow-sm">
                <span className="text-red-700 font-bold block">STEP_01</span>
                <h4 className="font-bold text-slate-950 uppercase text-sm">PULSE CHECK</h4>
                <p className="text-slate-600 font-sans text-xs leading-relaxed">
                  Ten questions take about three minutes to answer from one perspective: executive, manager, or technical. The pulse check assesses only that perspective. It can show whether there may be a gap, but not how large it is or where it sits.
                </p>
              </div>

              <div className="border border-slate-200 bg-white p-6 space-y-2 rounded-sm shadow-sm">
                <span className="text-slate-500 font-bold block">STEP_02</span>
                <h4 className="font-bold text-slate-950 uppercase text-sm">TRIANGULATION</h4>
                <p className="text-slate-600 font-sans text-xs leading-relaxed">
                  A pulse check reflects one person&apos;s view. Triangulation gathers responses from the executive, managerial, and technical roles. Each role answers ten questions written for that role, and together they cover the same ten control areas. Only BMR can see individual responses. BMR compares the answers and recalculates the findings. These findings are interim. They show where leadership expectations differ from what the work reveals. An internal survey cannot show this as clearly because the same people write the questions, answer them, and interpret the results.
                </p>
              </div>

              <div className="border border-slate-200 bg-white p-6 space-y-2 rounded-sm shadow-sm">
                <span className="text-red-700 font-bold block">STEP_03</span>
                <h4 className="font-bold text-slate-950 uppercase text-sm">QUAD NODE</h4>
                <p className="text-slate-600 font-sans text-xs leading-relaxed">
                  If the board asked tomorrow what the AI investment has delivered, who would answer? Would the people doing the work agree? The Quad Node asks four tracks (executive and governance, engineering and infrastructure, operations and management, and frontline system execution) questions written for their role. When it is complete, the sponsor receives an independent view of gaps, expectations, and differing perspectives through an interactive report, a PDF dossier, a statement of work, and a capstone report. The report shows where views differ and which expected controls are missing. When market data provides a typical salary, or the organization provides a salary range, BMR uses it to estimate the annual cost of reported time. Salary figures are used only for this calculation and are not stored.
                </p>
              </div>

              <div className="border border-slate-200 bg-white p-6 space-y-2 rounded-sm shadow-sm border-t-4 border-t-red-700">
                <span className="text-red-700 font-bold block">STEP_04</span>
                <h4 className="font-bold text-slate-950 uppercase text-sm">LATER REVIEW</h4>
                <p className="text-slate-600 font-sans text-xs leading-relaxed">
                  Progress needs evidence. Once the organization has taken action, BMR reassesses the same areas. A Certificate of Progress is issued only when the second reading shows fewer gaps. Anyone can verify the certificate on the verification page.
                </p>
              </div>
            </div>
          </div>

          {/* --- WHAT BMR DOES NOT DO / WHERE IT APPLIES --- */}
          <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-8 font-mono text-xs">
            <div className="border border-slate-200 bg-white p-6 space-y-3 rounded-sm shadow-sm">
              <span className="text-red-700 font-bold uppercase block">// WHAT BMR DOES NOT DO</span>
              <p className="text-slate-700 font-sans leading-relaxed text-sm">
                BMR does not connect to your systems, install software, or access your data. It does not write or run software, audit your organization, or certify compliance. Your team answers questions about how work is done, and BMR reports what the responses show.
              </p>
            </div>

            <div className="border border-slate-200 bg-white p-6 space-y-3 rounded-sm shadow-sm">
              <span className="text-red-700 font-bold uppercase block">// WHERE IT APPLIES</span>
              <p className="text-slate-700 font-sans leading-relaxed text-sm">
                The reading applies to any organization using AI. BMR also considers sector-specific differences, including finance and healthcare, where risks and controls vary.
              </p>
            </div>
          </div>

          {/* --- ABOUT THE METHOD --- */}
          <div className="mt-20 pt-16 border-t border-slate-200 space-y-8">
            <span className="text-red-700 font-mono text-xs font-bold tracking-widest uppercase block">
              // ABOUT THE METHOD
            </span>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-8 space-y-4 text-slate-700 text-sm sm:text-base leading-relaxed font-sans">
                <p>
                  BMR was founded on more than 20 years of delivery experience. The Promise Gap™ draws on more than 600 transformation initiatives delivered and supported across sales, delivery, and implementation. The gap between the story and the delivery is not new, and it is not unique to AI.
                </p>
              </div>

              <div className="lg:col-span-4 space-y-4 font-mono text-xs">
                <div className="border border-slate-200 bg-white p-4 space-y-1">
                  <div className="flex items-center gap-2 text-red-700 font-bold">
                    <Lock size={16} /> GOVERNMENT-GRADE SECURITY
                  </div>
                  <p className="text-slate-600 font-sans text-xs">EXPERIENCE IN SECURE CLOUD AND AIR-GAPPED NETWORKS</p>
                </div>

                <div className="border border-slate-200 bg-white p-4 space-y-1">
                  <div className="flex items-center gap-2 text-slate-950 font-bold">
                    <Activity size={16} /> PROVEN SYSTEM RECOVERY
                  </div>
                  <p className="text-slate-600 font-sans text-xs">TRACK RECORD OF OVER 600 TRANSFORMATION INITIATIVES</p>
                </div>

                <div className="border border-slate-200 bg-white p-4 space-y-1">
                  <div className="flex items-center gap-2 text-slate-950 font-bold">
                    <Award size={16} /> PH.D. AND M.A. LEADERSHIP
                  </div>
                  <p className="text-slate-600 font-sans text-xs">ORGANIZATIONAL DESIGN AND SYSTEM GOVERNANCE EXPERTISE</p>
                </div>

                <div className="pt-2">
                  <Link
                    href="/briefings"
                    className="w-full inline-flex items-center justify-between p-3 bg-slate-950 text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-red-700 transition-colors no-underline"
                  >
                    <span>SEE THE EXAMPLES</span>
                    <ChevronRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* --- SAMPLE READING --- */}
          <div className="mt-20 border border-slate-200 bg-slate-950 text-slate-300 p-6 sm:p-10 font-mono rounded-sm shadow-md space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 border-b border-slate-800 pb-4">
              <span className="text-red-500 font-bold text-xs uppercase tracking-widest">// SAMPLE READING</span>
              <span className="text-xs text-slate-500">FICTIONAL ORGANIZATION</span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 border-b border-slate-800 pb-2">
                <span className="text-slate-400">PROMISE GAP™ READING:</span>
                <span className="text-white font-bold sm:text-right">Executives and operations teams view the same deployment differently through the Trust lens.</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 border-b border-slate-800 pb-2">
                <span className="text-slate-400">WHERE PERSPECTIVES DIFFER:</span>
                <span className="text-white font-bold sm:text-right">Executive and operations views are 40 points or more apart.</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 border-b border-slate-800 pb-2">
                <span className="text-slate-400">EXPECTED CONTROL NOT IN PLACE:</span>
                <span className="text-white font-bold sm:text-right">No named owner for decisions made with AI.</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 border-b border-slate-800 pb-2">
                <span className="text-slate-400">TIME REPORTED:</span>
                <span className="text-white font-bold sm:text-right">People report spending time each week manually rechecking AI-assisted work.</span>
              </div>
              <p className="text-slate-500 font-sans normal-case pt-1">
                This is illustrative only and not a client result. The figures in an actual report come from your own answers.
              </p>
            </div>
          </div>

          {/* --- CLOSING CALL TO ACTION --- */}
          <div className="mt-20 pt-16 border-t border-slate-200 text-center space-y-6">
            <h3 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-slate-950">
              START WITH A <span className="text-red-700">FIRST READING.</span>
            </h3>
            <p className="text-slate-700 font-sans max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
              Take the 3-minute pulse check. No account or access to your systems is required.
            </p>

            <div className="pt-4 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={() => router.push('/pulse-check')}
                className="bg-slate-950 text-white px-10 py-5 text-lg font-bold uppercase tracking-wider hover:bg-red-700 transition-all shadow-md cursor-pointer"
              >
                START THE PULSE CHECK
              </button>
            </div>
          </div>

        </main>

        <Footer />
      </div>
    </>
  );
}
