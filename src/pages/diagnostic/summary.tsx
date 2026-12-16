"use client";
import React from 'react';

// This link used to rebuild a results view from figures carried in the web address. Those figures were
// not checked, so the page no longer shows them. Results are shared directly by BMR.
export default function DiagnosticSummaryPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-lg bg-white border border-slate-200 rounded-lg shadow-sm p-8 text-slate-900">
        <span className="text-[10px] font-mono tracking-wider text-slate-500 font-bold uppercase block">BMR Solutions</span>
        <h1 className="text-2xl font-extrabold tracking-tight mt-1">This summary link is no longer available</h1>
        <p className="text-sm text-slate-600 leading-relaxed mt-3">
          Results are now shared directly by BMR. If you were expecting a summary, please contact your BMR representative.
        </p>
      </div>
    </div>
  );
}
