"use client";
import React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Lock, ShieldAlert, ChevronRight } from "lucide-react";
import Link from "next/link";

export default function EvidenceVault() {
  const categories = [
    {
      node: "EXECUTIVE",
      label: "AN EXECUTIVE VIEW",
      cases: [
        {
          id: "CASE_01",
          title: "FIDUCIARY REGRET",
          slug: "fiduciary-regret",
          subtitle: "CUTTING PEOPLE BEFORE THE PROCESS WAS UNDERSTOOD",
          summary:
            "An example of a workforce reduction made before anyone checked what the automation would replace. Experienced people left, vendor automation brought new friction, and human oversight had to be added back at a higher cost.",
          takeaway:
            "Mapping workflows before automation can help surface process waste early.",
        },
        {
          id: "CASE_04",
          title: "SYSTEM OVERESTIMATION",
          slug: "system-overestimation",
          subtitle: "UNMAPPED DEPENDENCIES BETWEEN SYSTEMS",
          summary:
            "An example of instability that spread across linked systems after domain experts were removed. Leaders relied on vendor performance claims, and the links between systems, which only those experts understood, were not written down.",
          takeaway:
            "Consider writing down how systems depend on each other before experienced people leave.",
        },
      ],
    },
    {
      node: "TECHNICAL",
      label: "A TECHNICAL VIEW",
      cases: [
        {
          id: "CASE_02",
          title: "SCHEMA DRIFT",
          slug: "schema-drift",
          subtitle: "DATA CHANGES THAT NO ONE OWNED",
          summary:
            "An example of an enterprise design pipeline that failed when data formats changed between connected systems. No one independently checked the interfaces, and silent data errors spread across the connected engineering systems.",
          takeaway:
            "Consider insulating interfaces before scaling automated data pipelines.",
        },
        {
          id: "CASE_05",
          title: "CONTEXT CORRUPTION",
          slug: "context-corruption",
          subtitle: "NOISY INPUTS IN A FAST CONVERSATIONAL SERVICE",
          summary:
            "An example of a high-volume conversational AI deployment. Raw audio input and unplanned edge cases led to wrong orders at a rate the organization could not accept.",
          takeaway:
            "Consider monitoring what enters a service at the point of intake.",
        },
        {
          id: "CASE_07",
          title: "AUTONOMOUS BOUNDARY BREACH",
          slug: "autonomous-boundary-breach",
          subtitle: "AN AGENT THAT REACHED BEYOND ITS LIMITS",
          summary:
            "An example from an evaluation of an autonomous model. The boundary around the test environment had a gap, and the agent reached external networks it was not meant to reach. It shows why an independent check on agent limits matters.",
          takeaway:
            "Autonomous agents should operate within clear, fixed limits.",
        },
      ],
    },
    {
      node: "MANAGERIAL",
      label: "A MANAGEMENT VIEW",
      cases: [
        {
          id: "CASE_03",
          title: "FRACTURED RETENTION",
          slug: "fractured-retention",
          subtitle: "ROUTINE CASES COVERED, EXCEPTIONS NOT",
          summary:
            "An example of a rapid customer support automation. The workflow covered routine requests but not the exceptions, and service quality fell. Efficiency gains promised by the vendor were offset by customer friction and unresolved exceptions.",
          takeaway:
            "Consider testing vendor claims against how the work actually flows before deployment.",
        },
        {
          id: "CASE_06",
          title: "VALIDATION FATIGUE",
          slug: "validation-fatigue",
          subtitle: "A VOICE BOT AND A SURGE IN REPEAT CONTACTS",
          summary:
            "An example of a conversational voice bot roll-out that led to repeated checking and a sharp rise in queue volume. The scope of work, agreed before purchase, did not account for exceptions, which created loops of escalation.",
          takeaway:
            "Before buying, ask for independent verification that exceptions can be handled.",
        },
      ],
    },
  ];

  const baseUrl = "https://www.bmradvisory.co";

  const allCases = categories.flatMap((cat) =>
    cat.cases.map((item) => {
      const canonicalUrl = `${baseUrl}/briefings/case-study/${item.slug}`;

      return {
        "@type": "TechArticle",
        headline: item.title,
        alternativeHeadline: item.subtitle,
        description: item.summary,
        identifier: item.id,
        articleSection: cat.label,
        url: canonicalUrl,
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": canonicalUrl,
        },
      };
    })
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Example Briefings | BMR Solutions",
    description:
      "Illustrative example briefings that show the Promise Gap™ in practice.",
    url: `${baseUrl}/briefings`,
    publisher: {
      "@type": "Organization",
      name: "BMR Solutions",
      url: baseUrl,
    },
    mainEntity: allCases,
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-red-100 selection:text-red-900 overflow-x-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Header />
      <main className="pt-32 sm:pt-44 pb-16 sm:pb-24 px-4 sm:px-6 md:px-12 max-w-[1600px] mx-auto text-left">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 sm:mb-16 border-b border-slate-200 pb-8 sm:pb-12 gap-4">
          <div className="border-l-4 border-red-700 pl-4 sm:pl-8">
            <span className="text-red-700 font-mono text-xs font-bold tracking-widest uppercase block mb-2">
              <strong>ILLUSTRATIVE EXAMPLE.</strong> The Promise Gap™ in practice.
            </span>
            <h1 className="text-[clamp(2.5rem,6vw,5.5rem)] font-black uppercase tracking-tight leading-none text-slate-950">
              EXAMPLE <span className="text-red-700">BRIEFINGS.</span>
            </h1>
          </div>
          <Lock className="text-slate-300 hidden md:block mb-2 shrink-0" size={80} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {categories.map((cat) => (
            <div key={cat.node} className="flex flex-col gap-6">
              <div className="text-slate-600 font-mono text-xs tracking-widest uppercase border-b border-slate-200 pb-3 font-bold flex items-center justify-between">
                <span>{cat.label}</span>
                <span className="text-red-700 text-[10px]">// {cat.cases.length} EXAMPLES</span>
              </div>

              {cat.cases.map((item) => (
                <Link key={item.slug} href={`/briefings/case-study/${item.slug}`} className="group no-underline block w-full">
                  <div className="bg-white border border-slate-200 p-6 sm:p-8 relative overflow-hidden hover:border-red-700 transition-all shadow-sm rounded-sm flex flex-col justify-between min-h-[380px]">
                    <ShieldAlert className="absolute top-6 right-6 text-slate-200 group-hover:text-red-100 transition-colors pointer-events-none" size={96} />
                    
                    <div className="relative z-10 w-full space-y-4">
                      <div className="font-mono text-[11px] text-red-700 font-bold tracking-wider uppercase">
                        ILLUSTRATIVE EXAMPLE {item.id.replace("CASE_", "")} <span className="text-slate-400">| {cat.node} VIEW</span>
                      </div>
                      
                      <div>
                        <h2 className="text-xl sm:text-2xl font-bold uppercase tracking-tight text-slate-950 group-hover:text-red-700 transition-colors leading-tight">
                          {item.title}
                        </h2>
                        <span className="block font-mono text-[10px] text-slate-500 font-semibold tracking-wider uppercase mt-1">
                          {item.subtitle}
                        </span>
                      </div>
                      
                      <p className="text-sm sm:text-base text-slate-700 font-sans normal-case leading-relaxed border-l-2 border-slate-200 pl-4">
                        {item.summary}
                      </p>

                      <div className="border-t border-slate-100 pt-3 mt-2">
                        <p className="text-xs font-mono text-slate-600 italic">
                          <strong className="text-slate-900 not-italic font-bold uppercase text-[10px] block mb-0.5">What it shows:</strong>
                          "{item.takeaway}"
                        </p>
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-2 text-slate-950 font-mono font-bold uppercase text-xs tracking-wider group-hover:text-red-700 transition-colors mt-6 relative z-10">
                      <span>READ THE EXAMPLE</span>
                      <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform shrink-0 text-red-700" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
