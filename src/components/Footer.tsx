"use client";
import React from 'react';
import Link from 'next/link';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-slate-50 border-t border-slate-200 pt-16 pb-12 px-6 md:px-12 text-left text-slate-700 font-sans">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-16 mb-16">
        
        {/* BRAND SUMMARY */}
        <div className="space-y-4 md:col-span-1">
          <div className="flex items-center gap-3">
            <div className="w-6 h-[2px] bg-red-600" />
            <span className="text-slate-900 font-extrabold text-xl tracking-tight">
              BMR <span className="text-red-600">SOLUTIONS</span>
            </span>
          </div>
          <p className="text-slate-600 font-sans text-xs leading-relaxed max-w-sm">
            A private, independent reading of the Promise Gap™.
          </p>
        </div>

        {/* DIRECTORY */}
        <div className="space-y-4">
          <h4 className="text-slate-900 font-mono font-bold text-xs tracking-wider uppercase">// EXPLORE</h4>
          <ul className="space-y-2 font-mono text-xs text-slate-600 uppercase tracking-wider font-medium list-none p-0">
            <li>
              <Link href="/methodology" className="hover:text-red-700 transition-colors no-underline">HOW IT WORKS</Link>
            </li>
            <li>
              <Link href="/pulse-check" className="hover:text-red-700 transition-colors no-underline">PULSE CHECK</Link>
            </li>
            <li>
              <Link href="/briefings" className="hover:text-red-700 transition-colors no-underline">EXAMPLES</Link>
            </li>
          </ul>
        </div>

        {/* COMPANY */}
        <div className="space-y-4">
          <h4 className="text-slate-900 font-mono font-bold text-xs tracking-wider uppercase">// COMPANY</h4>
          <div className="space-y-2 font-mono text-xs uppercase tracking-wider leading-relaxed">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-slate-900" />
              <span className="text-slate-900 font-bold">BMR SOLUTIONS, LLC</span>
            </div>
            <p className="text-slate-500 text-[11px] font-medium normal-case">
              <a href="mailto:hello@bmradvisory.co" className="hover:text-red-700 transition-colors no-underline">hello@bmradvisory.co</a>
            </p>
          </div>
        </div>
      </div>

      {/* FOOTER BOTTOM BAR */}
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center border-t border-slate-200 pt-8 gap-4 font-mono text-[11px]">
        <p className="text-slate-500 uppercase tracking-wider font-medium">
          © {currentYear} BMR SOLUTIONS, LLC. ALL RIGHTS RESERVED.
        </p>
        <div className="flex items-center gap-6 text-slate-600 uppercase tracking-wider font-semibold">
          <Link href="/privacy" className="hover:text-slate-900 transition-colors no-underline">PRIVACY POLICY</Link>
          <Link href="/terms" className="hover:text-slate-900 transition-colors no-underline">TERMS OF SERVICE</Link>
          <Link href="/contact" className="hover:text-slate-900 transition-colors no-underline">CONTACT</Link>
        </div>
      </div>
    </footer>
  );
}
