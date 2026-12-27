import { certificateExpiresAt } from './certificateExpiry';

// Builds the Certificate of Progress as one plain, self-contained web page (no React, no site styles).
// It is opened in its own tab and printed from there, the same way the PDF dossier is.
// Every size is fixed (inches), so the browser has nothing to work out when it lays the page out for printing.

const NAVY = '#0f1b33';
const GOLD = '#b08d3c';
const GOLD_LIGHT = '#d9c27a';

function esc(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const SIGNATURE_RE = /^data:image\/(png|svg\+xml);base64,[A-Za-z0-9+/=]+$/;
const CODE_RE = /^PG-[A-Z2-9]{4}-[A-Z2-9]{4}$/;

function corner(style: string): string {
  return `<svg class="corner" style="${style}" viewBox="0 0 60 60" width="56" height="56" aria-hidden="true">
    <path d="M2 58 V2 H58" fill="none" stroke="${GOLD}" stroke-width="2.5" />
    <path d="M10 58 V10 H58" fill="none" stroke="${GOLD}" stroke-width="1" />
    <circle cx="10" cy="10" r="3.5" fill="${GOLD}" />
    <path d="M18 18 L30 18 M18 18 L18 30" stroke="${GOLD_LIGHT}" stroke-width="1.5" fill="none" />
  </svg>`;
}

// Round seal with laurel branches. Flat colours only.
function seal(): string {
  let leaves = '';
  for (let i = 0; i < 9; i++) {
    const a = (-70 + i * 17) * (Math.PI / 180);
    const x = 60 - Math.cos(a) * 46;
    const y = 60 + Math.sin(a) * 46 - 6;
    leaves += `<ellipse cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="2.2" ry="5" fill="#fff8e1" opacity="0.9" transform="rotate(${-20 + i * 14} ${x.toFixed(2)} ${y.toFixed(2)})" />`;
    leaves += `<ellipse cx="${(120 - x).toFixed(2)}" cy="${y.toFixed(2)}" rx="2.2" ry="5" fill="#fff8e1" opacity="0.9" transform="rotate(${20 - i * 14} ${(120 - x).toFixed(2)} ${y.toFixed(2)})" />`;
  }
  return `<svg viewBox="0 0 120 120" width="112" height="112" aria-hidden="true">
    <circle cx="60" cy="60" r="56" fill="#c9a24a" />
    <circle cx="60" cy="60" r="52" fill="none" stroke="#fff8e1" stroke-width="1.2" stroke-dasharray="2 3" />
    <circle cx="60" cy="60" r="40" fill="${NAVY}" />
    ${leaves}
    <text x="60" y="58" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="19" font-weight="700" fill="#f3e2a6" letter-spacing="1.5">BMR</text>
    <text x="60" y="74" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="7.5" fill="#f3e2a6" letter-spacing="2.2">SOLUTIONS</text>
    <path d="M44 80 H76" stroke="${GOLD_LIGHT}" stroke-width="1" />
  </svg>`;
}

export function renderCertificateHtml(input: {
  orgName: string;
  issuedAt: string;
  code: string;
  signature?: string | null;
}): string {
  const safeOrg = esc(input.orgName);
  const safeCode = CODE_RE.test(input.code) ? input.code : '';
  const sig = input.signature && SIGNATURE_RE.test(input.signature) ? input.signature : null;
  const date = new Date(input.issuedAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'America/New_York',
  });
  const validUntil = certificateExpiresAt(input.issuedAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'America/New_York',
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="robots" content="noindex,nofollow" />
<title>Certificate of Progress ${safeCode}</title>
<style>
  @page { size: 11in 8.5in; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; padding: 0; }
  body { font-family: Georgia, 'Times New Roman', Times, serif; color: ${NAVY}; background: #e2e8f0; }
  .toolbar { display: flex; justify-content: center; gap: 12px; padding: 12px; font-family: Arial, Helvetica, sans-serif; }
  .toolbar button { background: ${NAVY}; color: #fff; border: 0; border-radius: 6px; padding: 10px 20px; font-size: 13px; font-weight: 700; cursor: pointer; }
  .sheet { width: 11in; height: 8.45in; padding: 0.4in; background: #fff; margin: 0 auto 16px; overflow: hidden; }
  .outer { width: 100%; height: 100%; border: 0.1in solid ${NAVY}; padding: 0.1in; }
  .mid { width: 100%; height: 100%; border: 2px solid ${GOLD}; padding: 6px; }
  .inner { position: relative; width: 100%; height: 100%; border: 1px solid ${GOLD_LIGHT}; padding: 0.28in 0.6in; display: flex; flex-direction: column; align-items: center; justify-content: space-between; text-align: center; }
  .corner { position: absolute; }
  .brand { font-size: 12px; letter-spacing: 0.35em; text-transform: uppercase; font-weight: 700; color: ${GOLD}; margin: 0 0 4px; }
  .kind { font-size: 12px; letter-spacing: 0.3em; text-transform: uppercase; color: #64708a; margin: 0; }
  h1 { font-size: 46px; line-height: 1.15; margin: 0 0 8px; color: ${NAVY}; }
  h1 .tm { color: ${GOLD}; }
  .rule { display: flex; align-items: center; justify-content: center; gap: 12px; }
  .rule .line { width: 90px; height: 1px; background: ${GOLD}; }
  .rule .dot { width: 7px; height: 7px; background: ${GOLD}; transform: rotate(45deg); }
  .lead { font-size: 15px; font-style: italic; color: #475569; margin: 0 0 8px; }
  .org { font-size: 44px; line-height: 1.15; font-style: italic; margin: 0 auto 10px; padding: 0 16px 8px; border-bottom: 1px solid ${GOLD_LIGHT}; max-width: 8.4in; overflow-wrap: anywhere; }
  .body { font-size: 15px; line-height: 1.5; color: #334155; max-width: 6.8in; margin: 0 auto; }
  .signs { width: 100%; display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
  .signs > svg { margin-top: -8px; }
  .sign { width: 2.6in; }
  .sign.left { text-align: left; }
  .sign.right { text-align: right; }
  .sign .space { height: 44px; position: relative; display: flex; align-items: flex-end; }
  .sign.right .space { justify-content: flex-end; }
  .sign .space img { position: absolute; left: 0; bottom: 0; height: 44px; max-width: 100%; object-fit: contain; }
  .sign .bar { border-top: 1px solid ${NAVY}; margin-top: 4px; }
  .sign .name { font-size: 14px; margin: 4px 0 0; }
  .sign .cap { font-size: 10px; letter-spacing: 0.2em; text-transform: uppercase; color: #64708a; margin: 4px 0 0; }
  .codeline { font-size: 10px; letter-spacing: 0.25em; text-transform: uppercase; color: #64708a; margin: 0 0 4px; }
  .fine { font-size: 9px; line-height: 1.35; color: #7b8497; max-width: 7.6in; margin: 0 auto; }
  @media print {
    html, body { background: #fff; }
    .toolbar { display: none; }
    .sheet { margin: 0; }
  }
</style>
</head>
<body>
  <div class="toolbar"><button type="button" onclick="window.print()">Print or save as PDF</button></div>
  <div class="sheet">
    <div class="outer"><div class="mid"><div class="inner">
      ${corner('top:-2px;left:-2px;')}
      ${corner('top:-2px;right:-2px;transform:scaleX(-1);')}
      ${corner('bottom:-2px;left:-2px;transform:scaleY(-1);')}
      ${corner('bottom:-2px;right:-2px;transform:scale(-1,-1);')}

      <div>
        <p class="brand">BMR Solutions</p>
        <p class="kind">Certificate of Progress</p>
      </div>

      <div>
        <h1>Closing the Promise Gap<span class="tm">&trade;</span></h1>
        <div class="rule" aria-hidden="true"><span class="line"></span><span class="dot"></span><span class="line"></span></div>
      </div>

      <div>
        <p class="lead">This certificate recognizes</p>
        <p class="org">${safeOrg}</p>
        <p class="body">for taking steps to close its Promise Gap&trade;. In a follow-up review, BMR found fewer gaps in the organization&rsquo;s answers than in its first review.</p>
      </div>

      <div class="signs">
        <div class="sign left">
          <div class="space">${sig ? `<img src="${sig}" alt="" />` : ''}</div>
          <div class="bar"></div>
          <p class="name">Barnabus M. Roundtree, PhD</p>
          <p class="cap">Founder, BMR Solutions</p>
        </div>
        ${seal()}
        <div class="sign right">
          <div class="space"><span style="font-size:14px">${esc(date)}</span></div>
          <div class="bar"></div>
          <p class="cap">Date issued</p>
        </div>
      </div>

      <div>
        <p class="codeline">Certificate code ${esc(safeCode)}</p>
        <p class="fine">This certificate is valid for six months from the date issued, until ${esc(validUntil)}. This certificate recognizes progress based on a BMR review of answers saved by the organization. It is not an audit of systems and does not confirm security, compliance or any particular result. To confirm this certificate, enter its code at bmradvisory.co/verify.</p>
      </div>
    </div></div></div>
  </div>
  <script>
    window.onload = function () {
      setTimeout(function () { window.print(); }, 300);
    };
  </script>
</body>
</html>`;
}
