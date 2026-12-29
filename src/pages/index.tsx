import React from 'react';
import Link from 'next/link';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { ClipboardCheck, ChevronRight, ExternalLink } from 'lucide-react';

const PAGE_TITLE = 'BMR Solutions: a private, independent reading of the Promise Gap™';
const PAGE_DESCRIPTION =
  'Transformation fails when trust breaks between vision and delivery. BMR gives leaders a private, independent reading of the Promise Gap™ in their AI deployment.';

export default function LandingPage() {
  const router = useRouter();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "name": "BMR Solutions",
    "url": "https://www.bmradvisory.co",
    "description": PAGE_DESCRIPTION,
    "hasOfferCatalog": {
      "@type": "OfferCatalog",
      "name": "Promise Gap™ reading",
      "itemListElement": [
        { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Pulse check" } },
        { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Role-based reading" } },
        { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Capstone report and Certificate of Progress" } }
      ]
    }
  };

  return (
    <>
      <Head>
        <title>{PAGE_TITLE}</title>
        <meta name="description" content={PAGE_DESCRIPTION} />
        <link rel="canonical" href="https://www.bmradvisory.co/" />
        <meta property="og:title" content={PAGE_TITLE} />
        <meta property="og:description" content={PAGE_DESCRIPTION} />
        <meta property="og:url" content="https://www.bmradvisory.co/" />
        <meta property="og:type" content="website" />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </Head>

      <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-red-100 selection:text-red-900 overflow-x-hidden relative flex flex-col">
        <Header />

        <main className="flex-grow pt-28 sm:pt-36 pb-16 sm:pb-20 px-4 sm:px-6 md:px-12 max-w-7xl mx-auto relative w-full text-left">

          {/* --- TOP BANNER --- */}
          <div className="mb-12 bg-slate-100 border-y border-slate-200/90 py-5 px-6 sm:px-8 rounded-sm shadow-sm">
            <div className="flex items-center gap-3">
              <ClipboardCheck className="text-red-700 shrink-0" size={22} />
              <p className="text-xs sm:text-sm text-slate-800 font-medium leading-relaxed max-w-4xl font-sans">
                Where did the promise and the delivery diverge? Get a private, independent reading of your AI deployment.
              </p>
            </div>
          </div>

          {/* --- HERO --- */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 sm:gap-16 items-start">

            {/* FIRST: WHAT THE PROMISE GAP IS */}
            <div className="lg:col-span-5">
              <div className="bg-white border border-slate-200/90 p-6 sm:p-10 shadow-sm rounded-sm relative group">
                <div className="absolute top-0 right-0 w-16 h-16 border-t-2 border-r-2 border-red-700/30 group-hover:border-red-700 transition-colors" />

                <h2 className="text-3xl sm:text-4xl font-black text-slate-950 uppercase tracking-tight leading-none mb-6">
                  WHAT IS THE<br />
                  <span className="text-red-700">PROMISE GAP™.</span>
                </h2>

                <div className="space-y-4 border-l-2 border-red-700/30 pl-4 sm:pl-6 text-slate-700 text-sm sm:text-base leading-relaxed font-normal">
                  <p>
                    Every organization begins with an intention to modernize, automate, or transform. But between what was promised and what was delivered, alignment can slip. Teams lose confidence, and stakeholders lose clarity. The result is not always failure. Often, it is drift.
                  </p>
                  <p>
                    The Promise Gap™ is that drift. It is where communication, accountability, and context are lost between those who shape the story and those who must deliver it.
                  </p>
                  <p>
                    Closing it starts with awareness: understanding the friction that slows progress and reduces value.
                  </p>
                </div>
              </div>
            </div>

            {/* SECOND: HERO */}
            <div className="lg:col-span-7 space-y-8 sm:space-y-10">
              <div className="border-l-4 border-red-700 pl-4 sm:pl-8">
                <span className="text-red-700 font-mono text-[10px] sm:text-xs font-bold tracking-widest uppercase block mb-3">
                  THE PROMISE GAP™ REVEAL
                </span>

                <h1 className="text-[clamp(2.2rem,6vw,4.2rem)] font-black uppercase tracking-tight leading-none text-slate-950">
                  SEE THE<br />
                  <span className="text-red-700">PROMISE GAP™</span><br />
                  IN YOUR AI<br />
                  DEPLOYMENT.
                </h1>
              </div>

              <div className="space-y-6">
                <p className="text-lg sm:text-xl text-slate-800 max-w-2xl leading-relaxed font-normal">
                  Transformation rarely fails because of bad tools. It fails when trust breaks between vision and delivery. BMR gives leaders a private, independent reading of how their AI deployment compares with expectations.
                </p>

                <div className="border-l-2 border-slate-300 pl-4 max-w-2xl">
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal font-mono">
                    <strong>10 QUESTIONS</strong> · <strong>ABOUT 3 MINUTES</strong> · <strong>A FIRST READING</strong>
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-6 pt-4 w-full">
                <button
                  type="button"
                  onClick={() => router.push('/pulse-check')}
                  className="group relative w-full sm:w-auto bg-slate-950 text-white px-8 sm:px-12 py-5 text-lg font-bold uppercase tracking-wider hover:bg-red-700 transition-all shadow-md border border-slate-950 cursor-pointer text-center focus:outline-none focus:ring-2 focus:ring-red-700/60 focus:ring-offset-2"
                >
                  START THE PULSE CHECK
                </button>
              </div>
            </div>

          </div>

          {/* --- WHAT YOU RECEIVE --- */}
          <div className="mt-20 sm:mt-28 border-t border-slate-200 pt-16">
            <div className="mb-10">
              <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-slate-950 leading-tight">
                WHAT YOU <span className="text-red-700">RECEIVE.</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
              <div className="border border-slate-200 bg-white p-6 sm:p-8 rounded-sm shadow-sm">
                <p className="text-slate-700 leading-relaxed">
                  <strong className="text-slate-950">Results.</strong> Your pulse check highlights the areas with the largest gaps in responses.
                </p>
              </div>
              <div className="border border-slate-200 bg-white p-6 sm:p-8 rounded-sm shadow-sm">
                <p className="text-slate-700 leading-relaxed">
                  <strong className="text-slate-950">The report.</strong> Available as an interactive report and PDF, it draws on responses from colleagues in different roles. It shows where perspectives differ and where expected controls are missing.
                </p>
              </div>
              <div className="border border-slate-200 bg-white p-6 sm:p-8 rounded-sm shadow-sm">
                <p className="text-slate-700 leading-relaxed">
                  <strong className="text-slate-950">A statement of work.</strong> Outlines BMR&apos;s recommended next steps based on the findings.
                </p>
              </div>
              <div className="border border-slate-200 bg-white p-6 sm:p-8 rounded-sm shadow-sm">
                <p className="text-slate-700 leading-relaxed">
                  You receive a capstone report for the sponsor and a version to share with the team. After a later review, you may receive a Certificate of Progress that can be verified on the BMR verification page.
                </p>
              </div>
            </div>

            {/* --- PROOF TILES --- */}
            <div className="mt-10 bg-white border border-slate-200 p-6 sm:p-8 rounded-sm shadow-sm">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-sans">
                <div className="border-l-2 border-red-700 pl-4 space-y-1">
                  <span className="font-mono text-lg font-black text-slate-950 block">10 QUESTIONS</span>
                  <p className="text-xs text-slate-600 leading-snug">A short pulse check that gives you an initial reading.</p>
                </div>

                <div className="border-l-2 border-slate-950 pl-4 space-y-1">
                  <span className="font-mono text-lg font-black text-slate-950 block">3 ROLES, THEN 4</span>
                  <p className="text-xs text-slate-600 leading-snug">Colleagues answer role-specific questions as executives, technology managers, operations managers, or system users.</p>
                </div>

                <div className="border-l-2 border-red-700 pl-4 space-y-1">
                  <span className="font-mono text-lg font-black text-slate-950 block">NO SYSTEM ACCESS</span>
                  <p className="text-xs text-slate-600 leading-snug">BMR does not connect to your systems. Your team answers questions about how the work gets done.</p>
                </div>
              </div>
            </div>

            {/* --- WHY BMR --- */}
            <div className="mt-8 bg-slate-950 text-white p-6 sm:p-8 rounded-sm shadow-md border-l-4 border-red-700">
              <h2 className="text-red-500 font-mono text-xs font-bold uppercase tracking-widest block mb-4">
                WHY BMR?
              </h2>

              <p className="font-sans text-sm sm:text-base text-slate-200 leading-relaxed mb-6 font-normal">
                BMR independently reads the Promise Gap™. BMR is not a software vendor and does not produce lengthy strategy decks. The reading uses input from across your organization to help leaders see where perspectives align and where they differ.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-sans text-xs border-t border-slate-800 pt-6">
                <div className="space-y-1">
                  <h3 className="font-bold text-white text-xs uppercase">Independent.</h3>
                  <p className="text-slate-400 leading-relaxed">The reading is not tied to any tool or vendor.</p>
                </div>

                <div className="space-y-1">
                  <h3 className="font-bold text-white text-xs uppercase">From the people who use it.</h3>
                  <p className="text-slate-400 leading-relaxed">Executives, managers, and users each respond separately.</p>
                </div>

                <div className="space-y-1">
                  <h3 className="font-bold text-white text-xs uppercase">Private.</h3>
                  <p className="text-slate-400 leading-relaxed">The report is sent to the sponsor, who decides who else can see it.</p>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-900 font-sans text-xs sm:text-sm text-slate-300 leading-relaxed">
                BMR has over 20 years of delivery experience. The Promise Gap™ is based on insights from more than 600 transformation initiatives across sales, delivery, and implementation. The gap between what is promised and what is delivered has existed for years and is not unique to AI.
              </div>
            </div>
          </div>

          {/* --- THREE LENSES --- */}
          <div className="mt-20 sm:mt-28 pt-16 border-t border-slate-200">
            <div className="max-w-4xl">
              <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight mb-6 text-slate-950 leading-tight">
                THREE <span className="text-red-700">LENSES.</span>
              </h2>
              <p className="text-base sm:text-lg text-slate-700 max-w-3xl leading-relaxed mb-10 font-normal">
                This reading examines your deployment through three lenses.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="border border-slate-200 border-t-2 border-t-red-700 bg-white p-6 sm:p-8 space-y-2 rounded-sm shadow-sm">
                <h3 className="text-lg font-black uppercase text-slate-950">Trust</h3>
                <p className="text-sm text-slate-700 leading-relaxed">How people and AI work together, and whether people trust the results they receive.</p>
              </div>
              <div className="border border-slate-200 border-t-2 border-t-slate-950 bg-white p-6 sm:p-8 space-y-2 rounded-sm shadow-sm">
                <h3 className="text-lg font-black uppercase text-slate-950">Evolve</h3>
                <p className="text-sm text-slate-700 leading-relaxed">Whether adoption connects the original intent to what is actually being delivered.</p>
              </div>
              <div className="border border-slate-200 border-t-2 border-t-red-700 bg-white p-6 sm:p-8 space-y-2 rounded-sm shadow-sm">
                <h3 className="text-lg font-black uppercase text-slate-950">Govern</h3>
                <p className="text-sm text-slate-700 leading-relaxed">Whether safeguards are in place, clearly owned, and followed.</p>
              </div>
            </div>
          </div>

          {/* --- EXAMPLE BRIEFINGS --- */}
          <div className="mt-20 sm:mt-28 border-t border-slate-200 pt-16">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
              <div className="border-l-4 border-red-700 pl-6">
                <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-slate-950">
                  EXAMPLE <span className="text-red-700">BRIEFINGS.</span>
                </h2>
              </div>
              <Link
                href="/briefings"
                className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-slate-950 hover:text-red-700 transition-colors border-b-2 border-slate-950 hover:border-red-700 pb-1 no-underline"
              >
                SEE ALL EXAMPLES <ChevronRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-white border border-slate-200 p-8 rounded-sm space-y-4 shadow-sm flex flex-col justify-between">
                <div className="space-y-3">
                  <span className="text-red-700 font-mono text-xs uppercase tracking-wider block">
                    <strong>ILLUSTRATIVE EXAMPLE.</strong> The Promise Gap™ in practice.
                  </span>
                  <h3 className="text-xl font-bold uppercase text-slate-950 leading-tight">Fiduciary Regret Index</h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-sans">
                    A workforce reduction was made before anyone assessed what the automation would replace. Experienced employees left, vendor automation created new friction, and human oversight had to be restored at higher cost.
                  </p>
                </div>
                <Link href="/briefings/case-study/fiduciary-regret" className="text-xs font-mono font-bold text-slate-950 hover:text-red-700 inline-flex items-center gap-1 pt-4 border-t border-slate-100 no-underline">
                  READ THE EXAMPLE <ExternalLink size={12} />
                </Link>
              </div>

              <div className="bg-white border border-slate-200 p-8 rounded-sm space-y-4 shadow-sm flex flex-col justify-between">
                <div className="space-y-3">
                  <span className="text-red-700 font-mono text-xs uppercase tracking-wider block">
                    <strong>ILLUSTRATIVE EXAMPLE.</strong> The Promise Gap™ in practice.
                  </span>
                  <h3 className="text-xl font-bold uppercase text-slate-950 leading-tight">Schema Drift & Pipeline Failure</h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-sans">
                    An enterprise design pipeline failed when data formats changed across connected systems. No one independently checked the interfaces, which allowed silent data errors to spread across connected systems.
                  </p>
                </div>
                <Link href="/briefings/case-study/schema-drift" className="text-xs font-mono font-bold text-slate-950 hover:text-red-700 inline-flex items-center gap-1 pt-4 border-t border-slate-100 no-underline">
                  READ THE EXAMPLE <ExternalLink size={12} />
                </Link>
              </div>

              <div className="bg-white border border-slate-200 p-8 rounded-sm space-y-4 shadow-sm flex flex-col justify-between">
                <div className="space-y-3">
                  <span className="text-red-700 font-mono text-xs uppercase tracking-wider block">
                    <strong>ILLUSTRATIVE EXAMPLE.</strong> The Promise Gap™ in practice.
                  </span>
                  <h3 className="text-xl font-bold uppercase text-slate-950 leading-tight">Fractured Retention Logic</h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-sans">
                    A customer support automation rollout moved quickly. The workflow handled routine requests but not exceptions, and retention declined. Customer friction and long exception queues offset the vendor&apos;s promised efficiency gains.
                  </p>
                </div>
                <Link href="/briefings/case-study/fractured-retention" className="text-xs font-mono font-bold text-slate-950 hover:text-red-700 inline-flex items-center gap-1 pt-4 border-t border-slate-100 no-underline">
                  READ THE EXAMPLE <ExternalLink size={12} />
                </Link>
              </div>
            </div>
          </div>

          {/* --- WHAT LEADERS DO WITH THE READING --- */}
          <div className="mt-20 sm:mt-28 border border-slate-200 bg-white p-6 sm:p-10 rounded-sm shadow-sm">
            <h3 className="text-2xl sm:text-3xl font-black uppercase text-slate-950 mb-8">
              WHAT LEADERS DO WITH <span className="text-red-700">THE READING.</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-sans text-sm">
              <div className="border border-slate-200 p-5 bg-slate-50">
                <p className="text-slate-700 leading-relaxed">
                  <strong className="text-slate-950">See where perspectives differ.</strong> Sponsors and the people doing the work often view the same deployment in different ways.
                </p>
              </div>
              <div className="border border-slate-200 p-5 bg-slate-50">
                <p className="text-slate-700 leading-relaxed">
                  <strong className="text-slate-950">See which expected controls are missing,</strong> including owners, reviews, and records that may be assumed to exist but are not in place.
                </p>
              </div>
              <div className="border border-slate-200 p-5 bg-slate-50">
                <p className="text-slate-700 leading-relaxed">
                  <strong className="text-slate-950">See where time is going.</strong> Review the hours people report spending to check and correct AI-assisted work.
                </p>
              </div>
              <div className="border border-slate-200 p-5 bg-slate-50">
                <p className="text-slate-700 leading-relaxed">
                  <strong className="text-slate-950">Decide what to ask next.</strong> The report provides suggested starting points, not a final verdict.
                </p>
              </div>
            </div>
          </div>

          {/* --- AN OUTSIDE DATA POINT --- */}
          <div className="mt-20 sm:mt-28 border border-slate-200 bg-white p-6 sm:p-10 relative overflow-hidden rounded-sm shadow-sm">
            <div className="max-w-3xl space-y-3 mb-8">
              <span className="text-red-700 font-mono text-[10px] font-bold tracking-widest uppercase block">
                AN OUTSIDE DATA POINT
              </span>
              <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-slate-950 leading-tight">
                AMBITION RUNS AHEAD OF <span className="text-red-700">FOUNDATIONS.</span>
              </h3>
              <p className="text-slate-700 text-sm font-sans normal-case leading-relaxed font-normal">
                In a July 2026 survey of more than 500 IT leaders at companies with 2,000 or more employees, 46.5% ranked AI-driven automation as their top investment priority for the next 12 to 24 months. By comparison, 29.6% prioritized infrastructure as code.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono">
              <div className="border border-slate-200 bg-slate-50 p-5 space-y-1 rounded-sm">
                <div className="text-3xl sm:text-4xl font-black text-slate-950 tracking-tight">46.5%</div>
                <p className="text-xs text-slate-600 font-sans normal-case">ranked AI-driven automation as their top investment priority</p>
              </div>

              <div className="border border-red-200 bg-red-50/60 p-5 space-y-1 rounded-sm">
                <div className="text-3xl sm:text-4xl font-black text-red-700 tracking-tight">29.6%</div>
                <p className="text-xs text-slate-800 font-sans normal-case">prioritized infrastructure as code</p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 font-sans text-xs text-slate-500 leading-relaxed">
              Source: Fleet, &quot;The road to AI in IT&quot; (July 2026). Vendor-published survey.{' '}
              <a href="https://fleetdm.com/ai" target="_blank" rel="noopener noreferrer" className="text-slate-700 hover:text-red-700 underline">
                fleetdm.com/ai
              </a>
            </div>
          </div>

          {/* --- HOW IT WORKS --- */}
          <div className="mt-24 sm:mt-32 pt-16 border-t border-slate-200">
            <h3 className="text-3xl sm:text-4xl font-black uppercase tracking-tight mb-10 text-slate-950 leading-tight">
              HOW IT <span className="text-red-700">WORKS.</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
              <div className="border border-slate-200 bg-white p-6 sm:p-8 space-y-3 rounded-sm shadow-sm">
                <div className="text-red-700 font-mono text-xs font-bold tracking-wider">// 01 // STEP ONE</div>
                <h4 className="text-lg font-bold text-slate-950 uppercase tracking-tight">PULSE CHECK</h4>
                <p className="text-xs sm:text-sm text-slate-700 font-sans leading-relaxed">
                  Ten questions, about three minutes, from one lens: executive, manager, or technical. A first sign of whether a gap exists.
                </p>
              </div>

              <div className="border border-slate-200 bg-white p-6 sm:p-8 space-y-3 rounded-sm shadow-sm">
                <div className="text-red-700 font-mono text-xs font-bold tracking-wider">// 02 // STEP TWO</div>
                <h4 className="text-lg font-bold text-slate-950 uppercase tracking-tight">TRIANGULATION</h4>
                <p className="text-xs sm:text-sm text-slate-700 font-sans leading-relaxed">
                  The executive, managerial, and technical roles each answer ten questions written for their role, covering the same ten control areas. BMR compares the answers and shows where the roles agree, where they differ, and where a control is claimed without evidence. These findings are interim.
                </p>
              </div>

              <div className="border border-slate-200 bg-white p-6 sm:p-8 space-y-3 rounded-sm shadow-sm">
                <div className="text-red-700 font-mono text-xs font-bold tracking-wider">// 03 // STEP THREE</div>
                <h4 className="text-lg font-bold text-slate-950 uppercase tracking-tight">QUAD NODE</h4>
                <p className="text-xs sm:text-sm text-slate-700 font-sans leading-relaxed">
                  Four tracks (executive and governance, engineering and infrastructure, operations and management, and frontline system execution) answer questions written for their role. When it is complete, the sponsor receives the final documents: an interactive report, a PDF dossier, a statement of work, and a capstone report.
                </p>
              </div>

              <div className="border border-slate-200 bg-white p-6 sm:p-8 space-y-3 rounded-sm shadow-sm border-t-4 border-t-red-700">
                <div className="text-red-700 font-mono text-xs font-bold tracking-wider">// 04 // STEP FOUR</div>
                <h4 className="text-lg font-bold text-slate-950 uppercase tracking-tight">LATER REVIEW</h4>
                <p className="text-xs sm:text-sm text-slate-700 font-sans leading-relaxed">
                  A second reading measures the same ground again. A Certificate of Progress is issued only when it shows fewer gaps.
                </p>
              </div>
            </div>

            {/* --- CLOSING CALL TO ACTION --- */}
            <div className="mt-16 bg-slate-950 text-white p-8 sm:p-12 rounded-sm shadow-md text-center space-y-6">
              <h4 className="text-2xl sm:text-4xl font-black uppercase text-white tracking-tight">
                START WITH A <span className="text-red-500">FIRST READING.</span>
              </h4>
              <p className="text-slate-300 font-sans text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
                Take the 3-minute pulse check. No account or access to your systems is required.
              </p>
              <div className="pt-2 flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={() => router.push('/pulse-check')}
                  className="bg-red-700 text-white px-10 py-5 text-lg font-bold uppercase tracking-wider hover:bg-red-600 transition-all shadow-md cursor-pointer border border-red-600"
                >
                  START THE PULSE CHECK
                </button>
                <span className="text-slate-400 font-mono text-[10px] uppercase tracking-wider">
                  10 QUESTIONS · NO SYSTEM CONNECTIONS · A FIRST READING
                </span>
              </div>
            </div>
          </div>

        </main>

        <Footer />
      </div>
    </>
  );
}
