"use client";
import React from 'react';
import { Award } from 'lucide-react';

interface Props {
  orgName: string;
  issuedAt: string;
  code: string;
}

// The certificate itself. It recognizes steps taken. It does not claim security or compliance.
export function VerificationCertificateView({ orgName, issuedAt, code }: Props) {
  const date = new Date(issuedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  return (
    <div className="bg-white text-slate-900 border-4 border-double border-slate-900 p-10 md:p-16 rounded-lg shadow-md font-sans max-w-[900px] mx-auto text-center space-y-8">
      <div className="flex items-center justify-center gap-2">
        <div className="bg-slate-900 text-white font-mono text-xs font-black px-2.5 py-1 rounded tracking-wider">BMR SOLUTIONS</div>
      </div>
      <div className="space-y-2">
        <Award size={36} className="mx-auto text-slate-700" />
        <p className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500">Certificate of Progress</p>
        <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight">Closing the Promise Gap™</h1>
      </div>
      <p className="text-sm text-slate-500">BMR Solutions recognizes</p>
      <p className="text-2xl md:text-3xl font-bold">{orgName}</p>
      <p className="text-sm md:text-base text-slate-700 leading-relaxed max-w-xl mx-auto">
        for taking steps to close its Promise Gap™. In a follow-up review, BMR found fewer gaps in the organization's answers than in its first review.
      </p>
      <div className="text-xs font-mono text-slate-600 space-y-1">
        <p>Issued {date}</p>
        <p>Certificate code {code}</p>
      </div>
      <p className="text-[11px] text-slate-500 leading-relaxed max-w-xl mx-auto border-t border-slate-200 pt-4">
        This certificate recognizes progress based on a BMR review of answers saved by the organization. It is not an audit of systems and does not confirm security, compliance or any particular result. To check this certificate, enter the code at the BMR Solutions website.
      </p>
    </div>
  );
}
