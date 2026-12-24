"use client";
import React from 'react';
import { certificateExpiresAt } from '@/lib/certificateExpiry';

interface Props {
  orgName: string;
  issuedAt: string;
  code: string;
  signature?: string | null;   // optional data: address of the hand signature, supplied by the admin server route
}

const NAVY = '#0f1b33';
const GOLD = '#b08d3c';
const GOLD_LIGHT = '#d9c27a';

// Corner flourish, drawn once and rotated for each corner.
function Corner({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 60 60" width="56" height="56" className={className} style={style} aria-hidden="true">
      <path d="M2 58 V2 H58" fill="none" stroke={GOLD} strokeWidth="2.5" />
      <path d="M10 58 V10 H58" fill="none" stroke={GOLD} strokeWidth="1" />
      <circle cx="10" cy="10" r="3.5" fill={GOLD} />
      <path d="M18 18 L30 18 M18 18 L18 30" stroke={GOLD_LIGHT} strokeWidth="1.5" fill="none" />
    </svg>
  );
}

// Round seal with laurel branches. Pure SVG, no images.
function Seal() {
  const leaves = Array.from({ length: 9 }, (_, i) => i);
  return (
    <svg viewBox="0 0 120 120" width="112" height="112" aria-hidden="true">
      <defs>
        <radialGradient id="sealFill" cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#e7d28f" />
          <stop offset="100%" stopColor="#a98433" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="56" fill="url(#sealFill)" />
      <circle cx="60" cy="60" r="52" fill="none" stroke="#fff8e1" strokeWidth="1.2" strokeDasharray="2 3" />
      <circle cx="60" cy="60" r="40" fill={NAVY} />
      {leaves.map((i) => {
        const a = (-70 + i * 17) * (Math.PI / 180);
        const x = 60 - Math.cos(a) * 46;
        const y = 60 + Math.sin(a) * 46 - 6;
        return (
          <g key={`l${i}`}>
            <ellipse cx={x} cy={y} rx="2.2" ry="5" fill="#fff8e1" opacity="0.9" transform={`rotate(${-20 + i * 14} ${x} ${y})`} />
            <ellipse cx={120 - x} cy={y} rx="2.2" ry="5" fill="#fff8e1" opacity="0.9" transform={`rotate(${20 - i * 14} ${120 - x} ${y})`} />
          </g>
        );
      })}
      <text x="60" y="58" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontSize="19" fontWeight="700" fill="#f3e2a6" letterSpacing="1.5">BMR</text>
      <text x="60" y="74" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontSize="7.5" fill="#f3e2a6" letterSpacing="2.2">SOLUTIONS</text>
      <path d="M44 80 H76" stroke={GOLD_LIGHT} strokeWidth="1" />
    </svg>
  );
}

// The certificate. It recognizes steps taken. It does not claim security or compliance.
export function VerificationCertificateView({ orgName, issuedAt, code, signature }: Props) {
  const date = new Date(issuedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const until = certificateExpiresAt(issuedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const serif: React.CSSProperties = { fontFamily: "Georgia, 'Times New Roman', Times, serif" };

  return (
    <div className="cert-sheet mx-auto" style={{ maxWidth: 1000 }}>
      <style>{`
        @media print {
          @page { size: landscape; margin: 0.4in; }
          html body * { visibility: visible !important; }
          .no-print { display: none !important; }
          html, body { background: #ffffff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .cert-page { padding: 0 !important; min-height: 0 !important; background: #ffffff !important; }
          .cert-sheet { max-width: none !important; width: 10.2in !important; margin: 0 !important; }
          .cert-sheet > div { aspect-ratio: auto !important; width: 10.2in !important; height: 7.6in !important; box-sizing: border-box !important; box-shadow: none !important; background-image: none !important; overflow: hidden !important; }
        }
      `}</style>
      <div
        className="relative bg-white shadow-xl"
        style={{
          aspectRatio: '1.414 / 1',
          border: `10px solid ${NAVY}`,
          padding: 10,
          backgroundImage: 'radial-gradient(circle at 50% 0%, #fffdf6 0%, #ffffff 60%)',
        }}
      >
        <div className="relative h-full" style={{ border: `2px solid ${GOLD}`, padding: 6 }}>
          <div className="relative h-full flex flex-col items-center justify-between text-center" style={{ border: `1px solid ${GOLD_LIGHT}`, padding: '28px 56px' }}>
            <Corner className="absolute" style={{ top: -2, left: -2 }} />
            <Corner className="absolute" style={{ top: -2, right: -2, transform: 'scaleX(-1)' }} />
            <Corner className="absolute" style={{ bottom: -2, left: -2, transform: 'scaleY(-1)' }} />
            <Corner className="absolute" style={{ bottom: -2, right: -2, transform: 'scale(-1,-1)' }} />

            <div className="space-y-1">
              <p className="text-[11px] tracking-[0.35em] uppercase font-bold" style={{ color: GOLD, ...serif }}>BMR Solutions</p>
              <p className="text-[11px] tracking-[0.3em] uppercase" style={{ color: '#64708a', ...serif }}>Certificate of Progress</p>
            </div>

            <div className="space-y-2">
              <h1 className="text-3xl md:text-5xl font-bold leading-tight" style={{ color: NAVY, ...serif }}>
                Closing the Promise Gap<span style={{ color: GOLD }}>™</span>
              </h1>
              <div className="flex items-center justify-center gap-3" aria-hidden="true">
                <span style={{ width: 90, height: 1, background: GOLD }} />
                <span style={{ width: 7, height: 7, background: GOLD, transform: 'rotate(45deg)', display: 'inline-block' }} />
                <span style={{ width: 90, height: 1, background: GOLD }} />
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-sm italic" style={{ color: '#475569', ...serif }}>This certificate recognizes</p>
              <p className="text-3xl md:text-5xl leading-tight px-4" style={{ color: NAVY, ...serif, fontStyle: 'italic', borderBottom: `1px solid ${GOLD_LIGHT}`, paddingBottom: 8 }}>
                {orgName}
              </p>
              <p className="text-sm md:text-base leading-relaxed max-w-xl mx-auto" style={{ color: '#334155', ...serif }}>
                for taking steps to close its Promise Gap™. In a follow-up review, BMR found fewer gaps in the organization's answers than in its first review.
              </p>
            </div>

            <div className="w-full flex items-end justify-between gap-4">
              <div className="text-left w-64">
                <div className="relative" style={{ height: 44 }}>
                  {signature && (
                    <img src={signature} alt="" className="absolute bottom-0 left-0" style={{ height: 44, maxWidth: '100%', objectFit: 'contain' }} />
                  )}
                </div>
                <div style={{ borderTop: `1px solid ${NAVY}` }} />
                <p className="text-sm mt-1" style={{ color: NAVY, ...serif }}>Barnabus M. Roundtree, PhD</p>
                <p className="text-[10px] tracking-[0.2em] uppercase" style={{ color: '#64708a', ...serif }}>Founder, BMR Solutions</p>
              </div>
              <Seal />
              <div className="text-right w-64">
                <div style={{ height: 44, display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
                  <p className="text-sm" style={{ color: NAVY, ...serif }}>{date}</p>
                </div>
                <div style={{ borderTop: `1px solid ${NAVY}`, marginTop: 4 }} />
                <p className="text-[10px] tracking-[0.2em] uppercase mt-1" style={{ color: '#64708a', ...serif }}>Date issued</p>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-[10px] tracking-[0.25em] uppercase" style={{ color: '#64708a', ...serif }}>Certificate code {code}</p>
              <p className="text-[9px] leading-snug max-w-2xl mx-auto" style={{ color: '#7b8497', ...serif }}>
                This certificate is valid for six months from the date issued, until {until}. This certificate recognizes progress based on a BMR review of answers saved by the organization. It is not an audit of systems and does not confirm security, compliance or any particular result. To confirm this certificate, enter its code at bmradvisory.co/verify.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
