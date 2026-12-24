import React from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const PAGE_TITLE = 'How BMR reads the Promise Gap™ | BMR Solutions';
const PAGE_DESCRIPTION =
  'The Promise Gap™ method: a 10-question pulse check, a role-based reading across three lenses, and a report leaders can use.';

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
              Transformation rarely fails because of bad tools. It fails when trust breaks between vision and delivery. Every organization begins with an intention to modernize, automate, or transform. But between what was promised and what was delivered, alignment can slip. Teams lose confidence, and stakeholders lose clarity. The result is not always failure. Often, it is drift. The Promise Gap™ is that drift. It is where communication, accountability, and context are lost between those who shape the story and those who must deliver it. Closing it starts with awareness: understanding the friction that slows progress and reduces value.
            </p>
          </div>

          {/* --- THREE LENSES --- */}
          <div className="mt-16 space-y-6">
            <h2 className="text-2xl sm:text-3xl font-black uppercase text-slate-950">
              THREE <span className="text-red-700">LENSES.</span>
            </h2>

            <div className="overflow-x-auto border border-slate-200 bg-white text-sm rounded-sm shadow-sm">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold">
                    <th className="p-4 border-r border-slate-200">Lens</th>
                    <th className="p-4 border-r border-slate-200">What it asks</th>
                    <th className="p-4">Plain description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  <tr>
                    <td className="p-4 font-bold text-red-700 border-r border-slate-200">Trust</td>
                    <td className="p-4 border-r border-slate-200">Human-AI Integration</td>
                    <td className="p-4">How people and AI work together, and whether people believe in the results</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-slate-950 border-r border-slate-200">Evolve</td>
                    <td className="p-4 border-r border-slate-200">Adoption and Value Systems</td>
                    <td className="p-4">Whether adoption links what was intended to what is delivered</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-red-700 border-r border-slate-200">Govern</td>
                    <td className="p-4 border-r border-slate-200">Institutional Governance Framework</td>
                    <td className="p-4">Whether safeguards exist, have owners, and are followed</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* --- FOUR STEPS --- */}
          <div className="mt-20 pt-16 border-t border-slate-200 space-y-8">
            <h2 className="text-3xl sm:text-5xl font-black uppercase text-slate-950">
              FOUR <span className="text-red-700">STEPS.</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
              <div className="border border-slate-200 bg-white p-6 space-y-2 rounded-sm shadow-sm">
                <span className="text-red-700 font-mono font-bold block">1</span>
                <p className="text-slate-700 leading-relaxed">
                  <strong className="text-slate-950">Pulse check.</strong> Ten questions in about three minutes provide an initial reading across the three lenses.
                </p>
              </div>

              <div className="border border-slate-200 bg-white p-6 space-y-2 rounded-sm shadow-sm">
                <span className="text-red-700 font-mono font-bold block">2</span>
                <p className="text-slate-700 leading-relaxed">
                  <strong className="text-slate-950">Role-based survey.</strong> The organization invites colleagues to answer questions designed for their role: executive, technology management, operations management, or system user. The process begins with three roles, then expands to four.
                </p>
              </div>

              <div className="border border-slate-200 bg-white p-6 space-y-2 rounded-sm shadow-sm">
                <span className="text-red-700 font-mono font-bold block">3</span>
                <p className="text-slate-700 leading-relaxed">
                  <strong className="text-slate-950">Results and report.</strong> The sponsor receives the results, an interactive report, a PDF dossier, a statement of work, and a capstone report. The report shows where perspectives differ and which expected controls are missing. Where a typical salary is available, taken from market data or from a range the organization provides, the dossier also shows an estimated annual cost of the time reported. Salary figures are used for the calculation only and are not stored.
                </p>
              </div>

              <div className="border border-slate-200 bg-white p-6 space-y-2 rounded-sm shadow-sm border-t-4 border-t-red-700">
                <span className="text-red-700 font-mono font-bold block">4</span>
                <p className="text-slate-700 leading-relaxed">
                  <strong className="text-slate-950">Later review.</strong> After the organization takes action, a second reading shows what has changed. A Certificate of Progress is issued when the review shows fewer gaps. Anyone can verify a certificate on the verification page.
                </p>
              </div>
            </div>
          </div>

          {/* --- WHAT BMR DOES NOT DO / WHERE IT APPLIES --- */}
          <div className="mt-20 pt-16 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="border border-slate-200 bg-white p-6 space-y-3 rounded-sm shadow-sm">
              <h3 className="text-lg font-black uppercase text-slate-950">What BMR does not do</h3>
              <p className="text-slate-700 leading-relaxed text-sm">
                BMR does not connect to your systems, install anything, or access your data. It does not write or run software, audit your organization, or certify compliance. Your team answers questions about how work is done, and BMR reports what those answers show.
              </p>
            </div>

            <div className="border border-slate-200 bg-white p-6 space-y-3 rounded-sm shadow-sm">
              <h3 className="text-lg font-black uppercase text-slate-950">Where it applies</h3>
              <p className="text-slate-700 leading-relaxed text-sm">
                The reading applies to any organization with an AI deployment. BMR accounts for differences between sectors such as finance and healthcare, where the stakes and controls vary.
              </p>
            </div>
          </div>

          {/* --- ABOUT THE METHOD --- */}
          <div className="mt-16 space-y-4 max-w-4xl">
            <h3 className="text-lg font-black uppercase text-slate-950">About the method</h3>
            <p className="text-slate-700 leading-relaxed text-sm sm:text-base">
              BMR was founded on more than 20 years of delivery experience. The Promise Gap™ draws on more than 600 transformation initiatives delivered and supported across sales, delivery, and implementation. The gap between the story and the delivery is not new, and it is not unique to AI.
            </p>
          </div>

          {/* --- SAMPLE READING --- */}
          <div className="mt-16 border border-slate-200 bg-slate-950 text-slate-300 p-6 sm:p-10 font-mono rounded-sm shadow-md space-y-6">
            <div className="border-b border-slate-800 pb-4">
              <span className="text-red-500 font-bold text-xs uppercase tracking-widest">SAMPLE READING // FICTIONAL ORGANIZATION</span>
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
