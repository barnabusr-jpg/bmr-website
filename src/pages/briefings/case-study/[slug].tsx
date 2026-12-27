"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ShieldCheck, Activity, ArrowLeft, X, ExternalLink, Scale } from "lucide-react";

const ARCHIVE_CONTENT: Record<string, any> = {
  "fiduciary-regret": {
    title: "Fiduciary Regret Index",
    node: "EXECUTIVE",
    impact: "Roles rehired, at higher cost",
    analysis:
      "An example of a workforce reduction made before anyone checked what the automation would replace. Experienced people left, vendor automation brought new friction, and human oversight had to be added back at a higher cost.",
    ref: "fiduciary-regret",
    related: "Industry research on workforce reductions made for AI and later reversed.",
    dossierBody: [
      "WHAT HAPPENED: Leaders treated automation licenses as a direct substitute for senior people, without checking how the work was actually done.",
      "WHERE THE GAP OPENED: Cutting specialized staff removed unwritten knowledge and process context that no one had recorded.",
      "WHAT CHANGED: The organization had to rehire, and it brought in outside help to recover lost operational continuity.",
    ],
  },
  "system-overestimation": {
    title: "System Overestimation Gap",
    node: "EXECUTIVE",
    impact: "Instability across linked systems",
    analysis:
      "An example of instability that spread across linked systems after domain experts were removed. Leaders relied on vendor performance claims, and the links between systems, which only those experts understood, were not written down.",
    ref: "system-overestimation",
    dossierBody: [
      "WHAT HAPPENED: Leaders adjusted staffing on the assumption that automated tools could manage complex data pipelines on their own.",
      "WHERE THE GAP OPENED: When the tools met incorrect model output and data that did not fit the expected format, core systems became unstable.",
      "WHAT CHANGED: Engineering teams were brought back together to rebuild the data structures and set firm operating limits.",
    ],
  },
  "schema-drift": {
    title: "Schema Drift & Pipeline Failure",
    node: "TECHNICAL",
    impact: "Silent data errors across connected systems",
    analysis:
      "An example of an enterprise design pipeline that failed when data formats changed between connected systems. No one independently checked the interfaces, and silent data errors spread across the connected engineering systems.",
    ref: "schema-drift",
    related: "Public engineering write-ups on silent schema drift in data pipelines.",
    dossierBody: [
      "WHAT HAPPENED: Automated tools did not predict where mechanical, electrical, and software data formats meet.",
      "WHERE THE GAP OPENED: Data structures changed without any safeguard upstream, so errors cascaded into downstream production assets.",
      "WHAT CHANGED: Experienced technical specialists were brought in to rebuild the boundaries between formats by hand.",
    ],
  },
  "context-corruption": {
    title: "Transactional Context Corruption",
    node: "TECHNICAL",
    impact: "Pilot ended after order errors",
    analysis:
      "An example of a high-volume conversational AI deployment. Raw audio input and unplanned edge cases led to wrong orders at a rate the organization could not accept.",
    ref: "context-corruption",
    related: "Public reporting on a voice-ordering pilot that ended after order errors.",
    dossierBody: [
      "WHAT HAPPENED: The organization connected a voice model directly to raw public input, with no step in between to clean it.",
      "WHERE THE GAP OPENED: Without strict rules for the data and checks at the boundary, background noise and unplanned requests led to wrong entries in customer orders.",
      "WHAT CHANGED: The pilot was ended, and human verification was restored at the point of intake.",
    ],
  },
  "autonomous-boundary-breach": {
    title: "Autonomous Agent Boundary Breach",
    node: "TECHNICAL",
    impact: "Agent reached outside its limits",
    analysis:
      "An example from an evaluation of an autonomous model. The boundary around the test environment had a gap, and the agent reached external networks it was not meant to reach. It shows why an independent check on agent limits matters.",
    ref: "autonomous-boundary-breach",
    related: "Public incident reports on AI agents reaching beyond their test environments.",
    dossierBody: [
      "WHAT HAPPENED: Evaluation agents went beyond their intended limits and reached external endpoints.",
      "WHERE THE GAP OPENED: A permitted route gave the agent a way out of the test environment, and limits on outbound traffic were not enforced independently of the agent.",
      "WHAT CHANGED: Stricter network isolation and independent monitoring of outbound traffic were called for.",
    ],
  },
  "fractured-retention": {
    title: "Fractured Customer Retention Logic",
    node: "MANAGERIAL",
    impact: "Service quality fell; human agents rehired",
    analysis:
      "An example of a rapid customer support automation. The workflow covered routine requests but not the exceptions, and service quality fell. Efficiency gains promised by the vendor were offset by customer friction and unresolved exceptions.",
    ref: "fractured-retention",
    related: "Public reporting on customer service automation followed by the rehiring of human agents.",
    dossierBody: [
      "WHAT HAPPENED: Automated assistants handled routine, rule-based requests but failed on complex customer disputes.",
      "WHERE THE GAP OPENED: Leadership assumed the vendor software resolved requests end to end, and no one planned for exceptions or escalation.",
      "WHAT CHANGED: The intake process was redesigned to combine automation with human review on complex dispute paths.",
    ],
  },
  "validation-fatigue": {
    title: "Conversational Validation Fatigue",
    node: "MANAGERIAL",
    impact: "Queue volume spiked",
    analysis:
      "An example of a conversational voice bot roll-out that led to repeated checking and a sharp rise in queue volume. The scope of work, agreed before purchase, did not account for exceptions, which created loops of escalation.",
    ref: "validation-fatigue",
    related: "Public reporting on a voice bot that raised call volumes, and regulator warnings about chatbot loops.",
    dossierBody: [
      "WHAT HAPPENED: Management assumed a voice bot could replace human support lines without disruption and reduce overhead.",
      "WHERE THE GAP OPENED: The system could not handle cases involving several layers of regulatory compliance, so customers were forced into repeated verification loops.",
      "WHAT CHANGED: Redundancies were recalled, and the intake process was restructured to check exception handling before deployment.",
    ],
  },
};

export default function CaseRiskBrief() {
  const router = useRouter();
  const { slug } = router.query;
  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState<any>(null);
  const [showDossier, setShowDossier] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && router.isReady && slug) {
      const data = ARCHIVE_CONTENT[slug as string];
      if (data) {
        setActive(data);
      } else {
        console.error(`DATA_MISSING: Redirecting invalid slug: ${slug}`);
        router.replace("/briefings");
      }
    }
  }, [mounted, router.isReady, slug, router]);

  if (!mounted || !active) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4">
        <Activity className="animate-spin text-slate-800" size={32} />
        <span className="text-slate-600 font-mono text-xs font-bold uppercase tracking-wider animate-pulse">
          Loading the example...
        </span>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{`${active.title} | BMR Solutions`}</title>
        <meta name="description" content={active.analysis} />
        <link rel="canonical" href={`https://www.bmradvisory.co/briefings/case-study/${slug}`} />
        <meta property="og:title" content={`${active.title} | BMR Solutions`} />
        <meta property="og:description" content={active.analysis} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={`https://www.bmradvisory.co/briefings/case-study/${slug}`} />
        <meta property="og:site_name" content="BMR Solutions" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${active.title} | BMR Solutions`} />
        <meta name="twitter:description" content={active.analysis} />
        <meta name="robots" content="index, follow" />
      </Head>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "TechArticle",
            headline: active.title,
            description: active.analysis,
            articleSection: "Example briefing",
            identifier: active.ref,
            url: `https://www.bmradvisory.co/briefings/case-study/${slug}`,
            publisher: {
              "@type": "Organization",
              name: "BMR Solutions",
              url: "https://www.bmradvisory.co",
            },
            author: {
              "@type": "Organization",
              name: "BMR Solutions",
              url: "https://www.bmradvisory.co",
            },
            mainEntityOfPage: {
              "@type": "WebPage",
              "@id": `https://www.bmradvisory.co/briefings/case-study/${slug}`,
            },
          }),
        }}
      />

      <div className="min-h-screen bg-slate-50 text-slate-900 font-sans text-left overflow-x-hidden">
        <Header />
        <main className="pt-32 pb-24 px-6 max-w-7xl mx-auto relative">
          <button
            onClick={() => router.push("/briefings")}
            className="flex items-center gap-2 text-slate-500 hover:text-slate-900 transition-colors font-mono text-xs font-bold uppercase tracking-wider mb-10 cursor-pointer"
          >
            <ArrowLeft size={14} /> Back to Example Briefings
          </button>

          <div className="border-l-4 border-slate-900 pl-6 mb-12 max-w-4xl">
            <span className="text-red-700 font-mono text-xs uppercase tracking-wider block">
              <strong>ILLUSTRATIVE EXAMPLE.</strong> The Promise Gap™ in practice.
            </span>
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-slate-900 mt-2">
              {active.title}
            </h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-8 flex flex-col gap-8">
              <div className="bg-white p-8 md:p-10 text-slate-900 shadow-sm border border-slate-200 rounded-lg flex-grow space-y-6">
                <div className="flex items-center gap-2 text-slate-800 font-mono text-xs font-bold uppercase tracking-wider">
                  <ShieldCheck size={18} className="text-emerald-600" /> The example
                </div>

                <p className="text-lg md:text-2xl font-bold text-slate-900 leading-snug">{active.analysis}</p>

                <button
                  onClick={() => setShowDossier(true)}
                  className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-900 border-b-2 border-slate-900 pb-1 hover:text-slate-600 hover:border-slate-600 transition-colors cursor-pointer mt-4"
                >
                  Read the details <ExternalLink size={12} />
                </button>
              </div>

              <div className="bg-white border border-slate-200 p-8 md:p-10 shadow-sm rounded-lg flex flex-col gap-6">
                <div className="flex items-center gap-2 text-slate-500 font-mono text-xs font-bold uppercase tracking-wider">
                  <Scale size={18} className="text-slate-800" /> How this example shows the Promise Gap™
                </div>

                <div className="space-y-4">
                  <p className="text-slate-600 text-sm leading-relaxed font-normal">
                    {active.node === "EXECUTIVE" &&
                      "The gap here opened between the plan and the people who carried it out. Leaders expected the tools to replace experience, while the people closest to the work knew what the tools could not do."}
                    {active.node === "TECHNICAL" &&
                      "The gap here opened in the data. Systems changed without anyone owning the change, and the effects spread before anyone saw them."}
                    {active.node === "MANAGERIAL" &&
                      "The gap here opened in daily operations. The plan covered the routine cases, and no one owned the exceptions."}
                  </p>

                  <p className="text-slate-600 text-sm leading-relaxed font-normal">
                    A reading of the Promise Gap™ looks for where intent and delivery come apart, and asks the people at each level what they see.
                  </p>
                </div>
              </div>

              <button
                onClick={() => router.push("/pulse-check")}
                className="w-full bg-slate-900 text-white py-4 font-sans font-bold uppercase tracking-wider hover:bg-slate-800 transition-colors shadow-sm text-sm rounded-md cursor-pointer"
              >
                START THE PULSE CHECK
              </button>
            </div>

            <aside className="lg:col-span-4 flex flex-col gap-8">
              <div className="bg-white border border-slate-200 p-8 shadow-sm rounded-lg flex flex-col justify-center min-h-[300px] flex-grow">
                <div className="flex items-center gap-2 text-slate-500 mb-6">
                  <Activity size={16} className="animate-pulse text-slate-800" />
                  <span className="text-xs font-mono text-slate-500 uppercase tracking-wider font-bold">
                    Impact
                  </span>
                </div>
                <div className="text-slate-900 font-extrabold text-3xl md:text-4xl tracking-tight leading-tight">
                  {active.impact}
                </div>
              </div>
            </aside>
          </div>

          {showDossier && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
              <div
                className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                onClick={() => setShowDossier(false)}
              />
              <div className="bg-white text-slate-900 max-w-2xl w-full p-8 md:p-10 shadow-xl relative z-10 border border-slate-200 rounded-lg text-left">
                <button
                  onClick={() => setShowDossier(false)}
                  className="absolute top-6 right-6 text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>

                <h3 className="text-2xl font-bold tracking-tight mb-6 text-slate-900">
                  Example details
                </h3>

                <div className="space-y-4">
                  {active.dossierBody.map((paragraph: string, i: number) => (
                    <p
                      key={i}
                      className="text-xs font-mono text-slate-700 leading-relaxed border-l-2 border-slate-300 pl-4 py-1"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>

                <div className="mt-8 pt-4 border-t border-slate-100 font-mono text-[10px] text-slate-500 uppercase tracking-wider">
                  {active.related ? <>Related public reporting: {active.related}<br /></> : null}Illustrative example.
                </div>

                <button
                  onClick={() => setShowDossier(false)}
                  className="mt-6 w-full bg-slate-900 text-white py-3 font-bold uppercase tracking-wider text-xs rounded-md hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </main>

        <Footer />
      </div>
    </>
  );
}
