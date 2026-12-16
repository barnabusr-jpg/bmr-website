import {
  NodeEvaluationRecord,
  GateStatus,
} from '@/types/playbookExport';
import { getStatusProvenanceBadge } from '@/lib/playbookExportAdapter';
import { ACTIVITY_COPY } from '@/lib/capstoneCopy';
import { describeScopeSource } from '@/lib/cockpitFigures';
import { STARTING_POINTS, buildStartingPoints, startingPointInputFrom } from '@/lib/startingPoints';

export interface SOWDirectivePayload {
  title: string;
  price?: string;            // no longer printed
  scope: string;
  businessImpact?: string;
}

// Counts taken from the Quad answers (see lib/cockpitFigures.ts).
export interface PdfEvidence {
  answered: number;
  gaps: number;
  quality: { audited: number; dashboards: number; informal: number; none: number; total: number };
}

export interface GenerateSOWPdfInput {
  company: string;
  sector?: string;
  nodeMatrix?: NodeEvaluationRecord[];
  directives: SOWDirectivePayload[];
  evidence?: PdfEvidence | null;   // from the Quad answers
  capstone?: any | null;           // the saved scope, as returned by /api/admin/capstone
}

function escapePdfText(text: string): string {
  return String(text ?? '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapLines(text: string, maxChars: number): string[] {
  const words = String(text ?? '').split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

function hexToRgbNormalized(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0.06, 0.09, 0.16];
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [
    Number(r.toFixed(3)),
    Number(g.toFixed(3)),
    Number(b.toFixed(3)),
  ];
}

/**
 * Generates a multi-page, zero-dependency binary PDF Blob containing:
 * - Page 1: Executive Financial Summary, Section 6 Quad-Node Control Matrix, & Process Waste Ledger
 * - Page 2+: Client Industry Regulatory Compliance Audit, Control Plane Gates, & SOW Directives
 */
export async function generatePdf(input: GenerateSOWPdfInput): Promise<Blob> {
  const company = (input.company || 'Target Organization').replace(/_/g, ' ');
  const sectorLabel = (input.sector || 'ENTERPRISE CONTROL PLANE')
    .replace(/_/g, ' ')
    .toUpperCase();
  const nodes = input.nodeMatrix || [];
  const directives = input.directives || [];
  const evidence = input.evidence || null;
  const capstone = input.capstone || null;
  const capLines: any[] = capstone?.result?.activities || [];
  const totalHours = capstone?.result?.totalHoursPerYear || null;
  const totalCost = capstone?.result?.totalCostPerYear || null;
  const scopeSource = describeScopeSource(capLines);
  const scopeShown = !!totalHours && !!scopeSource;
  const num = (n: number) => Math.round(n).toLocaleString();
  const usd = (n: number) => '$' + Math.round(n).toLocaleString();

  const pages: string[][] = [];
  let currentPageOps: string[] = [];
  let y = 740;

  pages.push(currentPageOps);

  const drawText = (
    text: string,
    x: number,
    yPos: number,
    size = 10,
    bold = false,
    rgb: [number, number, number] = [0.06, 0.09, 0.16]
  ) => {
    const font = bold ? '/F2' : '/F1';
    currentPageOps.push(
      `BT ${rgb[0]} ${rgb[1]} ${rgb[2]} rg ${font} ${size} Tf 1 0 0 1 ${x} ${yPos} Tm (${escapePdfText(text)}) Tj ET`
    );
  };

  const drawRect = (
    x: number,
    yPos: number,
    w: number,
    h: number,
    fillRgb?: [number, number, number],
    strokeRgb?: [number, number, number]
  ) => {
    if (fillRgb) {
      currentPageOps.push(`${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg`);
    }
    if (strokeRgb) {
      currentPageOps.push(`${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG 0.75 w`);
    }
    const mode = fillRgb && strokeRgb ? 'B' : fillRgb ? 'f' : 'S';
    currentPageOps.push(`${x} ${yPos} ${w} ${h} re ${mode}`);
  };

  const startNewPage = (subHeader?: string) => {
    currentPageOps = [];
    pages.push(currentPageOps);
    drawRect(45, 744, 522, 24, [0.06, 0.09, 0.16]);
    drawText(
      `BMR SOLUTIONS // DIAGNOSTIC & SOW DOSSIER — ${company.toUpperCase()}`,
      56,
      752,
      8.5,
      true,
      [1, 1, 1]
    );
    if (subHeader) {
      const subX = Math.max(320, 554 - Math.round(subHeader.length * 5.2));
      drawText(subHeader, subX, 752, 7.5, false, [0.8, 0.85, 0.9]);
    }
    y = 720;
  };

  const ensureSpace = (needed: number, continuationHeader?: string) => {
    if (y - needed < 48 && currentPageOps.length > 0) {
      startNewPage(continuationHeader);
    }
  };

  // =========================================================================
  // PAGE 1: BANNER + EXECUTIVE METRICS + QUAD-NODE MATRIX + WASTE LEDGER
  // =========================================================================
  drawRect(45, 725, 522, 42, [0.06, 0.09, 0.16]);
  drawText('BMR SOLUTIONS // PRE-AUTOMATION CONTROL PLANE SOW DOSSIER', 58, 749, 11, true, [1, 1, 1]);
  drawText(`TARGET: ${company.toUpperCase()}  |  SECTOR: ${sectorLabel}`, 58, 735, 8, false, [0.8, 0.85, 0.9]);
  y = 702;

  // Section 01: Executive Diagnostic & Financial Summary
  drawText('01 // EXECUTIVE DIAGNOSTIC SUMMARY', 45, y, 10, true, [0.06, 0.09, 0.16]);
  y -= 12;

  const cardW = 166;
  const cardH = 74;
  const cardY = y - cardH;
  const grey: [number, number, number] = [0.39, 0.45, 0.55];
  const ink: [number, number, number] = [0.06, 0.09, 0.16];
  const body: [number, number, number] = [0.28, 0.33, 0.41];

  // Card 1: evidence score
  drawRect(45, cardY, cardW, cardH, [0.97, 0.98, 0.99], [0.85, 0.88, 0.92]);
  drawText('EVIDENCE SCORE', 55, cardY + 60, 7.5, true, grey);
  if (evidence) {
    drawText(`${evidence.gaps} of ${evidence.answered}`, 55, cardY + 38, 16, true, ink);
    drawText('answers describe a gap', 55, cardY + 24, 7.5, false, body);
    drawText('Source: the four stakeholder tracks', 55, cardY + 8, 6.5, false, grey);
  } else {
    drawText('Not available', 55, cardY + 36, 12, true, grey);
    drawText('No stakeholder answers are recorded.', 55, cardY + 22, 7.5, false, body);
  }

  // Card 2: time spent (saved scope)
  const c2x = 45 + cardW + 12;
  drawRect(c2x, cardY, cardW, cardH, [0.97, 0.98, 0.99], [0.85, 0.88, 0.92]);
  drawText('TIME SPENT ON REWORK AND', c2x + 10, cardY + 60, 7, true, grey);
  drawText('RE-CHECKING AI OUTPUT', c2x + 10, cardY + 51, 7, true, grey);
  if (scopeShown && totalHours) {
    drawText(`${num(totalHours.likely)} hrs / year (likely)`, c2x + 10, cardY + 36, 11, true, ink);
    drawText(`Range: ${num(totalHours.low)} to ${num(totalHours.high)} hours.`, c2x + 10, cardY + 24, 7.5, false, body);
    wrapLines(`Source: ${scopeSource}`, 40).forEach((line, i) => drawText(line, c2x + 10, cardY + 12 - i * 8, 6.5, false, grey));
  } else {
    drawText('Not calculated', c2x + 10, cardY + 34, 11, true, grey);
    drawText('Scope numbers are missing for this audit.', c2x + 10, cardY + 22, 7, false, body);
  }

  // Card 3: evidence quality
  const c3x = 45 + (cardW + 12) * 2;
  drawRect(c3x, cardY, cardW, cardH, [0.97, 0.98, 0.99], [0.85, 0.88, 0.92]);
  drawText('EVIDENCE QUALITY', c3x + 10, cardY + 60, 7.5, true, grey);
  if (evidence && evidence.quality.total > 0) {
    const q = evidence.quality;
    drawText(`${q.audited} of ${q.total}`, c3x + 10, cardY + 38, 16, true, ink);
    drawText('rest on audited records', c3x + 10, cardY + 24, 7.5, false, body);
    drawText(`Dashboards ${q.dashboards}  Informal ${q.informal}  No visibility ${q.none}`, c3x + 10, cardY + 10, 6.2, false, grey);
  } else {
    drawText('Not available', c3x + 10, cardY + 36, 12, true, grey);
    drawText('No stakeholder answers are recorded.', c3x + 10, cardY + 22, 7.5, false, body);
  }

  y = cardY - 22;

  // Section 02: Quad-Node Control Matrix (Consolidated View)
  if (nodes.length > 0) {
    ensureSpace(170, 'SECTION 6 MATRIX');
    drawText('02 // SECTION 6: QUAD-NODE CONTROL MATRIX (CONSOLIDATED VIEW)', 45, y, 10, true, [0.06, 0.09, 0.16]);
    y -= 16;

    drawRect(45, y - 16, 522, 20, [0.06, 0.09, 0.16]);
    drawText('CONTROL PLANE NODE', 52, y - 10, 7.5, true, [1, 1, 1]);
    drawText('OBSERVED PATTERN & RECOMMENDED GATE', 195, y - 10, 7.5, true, [1, 1, 1]);
    drawText('ANSWERS', 437, y - 10, 7.5, true, [1, 1, 1]);
    drawText('STATUS', 495, y - 10, 7.5, true, [1, 1, 1]);
    y -= 20;

    for (const node of nodes) {
      const patternLines = wrapLines(node.observedPattern, 44);
      const gateLines = wrapLines(`Gate: ${node.recommendedGate}`, 44);
      const rowHeight = Math.max(44, (patternLines.length + gateLines.length) * 9.5 + 14);
      ensureSpace(rowHeight + 6, 'SECTION 6 MATRIX');

      const badge = getStatusProvenanceBadge(
        node.status as GateStatus,
        node.statusSource
      );
      const badgeBg = hexToRgbNormalized(badge.pdfBgHex);
      const badgeBorder = hexToRgbNormalized(badge.pdfBorderHex);
      const badgeText = hexToRgbNormalized(badge.pdfTextHex);

      drawRect(45, y - rowHeight, 522, rowHeight, [1, 1, 1], [0.88, 0.91, 0.94]);

      const nodeTitleLines = wrapLines(node.nodeLabel, 24);
      nodeTitleLines.forEach((line, idx) => {
        drawText(line, 52, y - 14 - idx * 10, 8, true, [0.06, 0.09, 0.16]);
      });

      let textCursor = y - 13;
      patternLines.forEach((line) => {
        drawText(line, 195, textCursor, 7.5, false, [0.2, 0.25, 0.33]);
        textCursor -= 9.5;
      });
      gateLines.forEach((line) => {
        drawText(line, 195, textCursor, 7.5, true, [0.06, 0.09, 0.16]);
        textCursor -= 9.5;
      });

      if (node.answeredCount) {
        drawText(`${node.gapCount ?? 0} of ${node.answeredCount}`, 437, y - 16, 8, true, [0.06, 0.09, 0.16]);
        drawText('are gaps', 437, y - 26, 6.5, false, [0.39, 0.45, 0.55]);
      } else {
        drawText('None recorded', 437, y - 16, 7, false, [0.39, 0.45, 0.55]);
      }

      drawRect(486, y - 22, 75, 14, badgeBg, badgeBorder);
      drawText(badge.label, 490, y - 18, 6.5, true, badgeText);
      drawText(badge.provenance, 486, y - 32, 5.5, false, [0.39, 0.45, 0.55]);

      y -= rowHeight;
    }

    y -= 20;
  }

  // Section 03: Time spent ledger (the saved scope)
  ensureSpace(140, 'TIME SPENT LEDGER');
  drawText('03 // TIME SPENT LEDGER', 45, y, 10, true, ink);
  y -= 16;

  if (scopeShown && totalHours) {
    drawRect(45, y - 16, 522, 20, [0.94, 0.96, 0.98], [0.85, 0.88, 0.92]);
    drawText('ACTIVITY', 52, y - 10, 7.5, true, [0.2, 0.25, 0.33]);
    drawText('PEOPLE', 180, y - 10, 7.5, true, [0.2, 0.25, 0.33]);
    drawText('HOURS / YEAR (LOW / LIKELY / HIGH)', 220, y - 10, 7.5, true, [0.2, 0.25, 0.33]);
    drawText('COST PER YEAR', 365, y - 10, 7.5, true, [0.2, 0.25, 0.33]);
    drawText('SOURCE', 480, y - 10, 7.5, true, [0.2, 0.25, 0.33]);
    y -= 20;

    for (const c of ACTIVITY_COPY) {
      const l = capLines.find((x) => x.key === c.key);
      const provided = !!l && l.status === 'PROVIDED';
      const srcLines = provided ? wrapLines(String(l.source || 'provided by BMR'), 17) : [''];
      const rowH = Math.max(26, srcLines.length * 8 + 12);
      ensureSpace(rowH + 4, 'TIME SPENT LEDGER');
      drawRect(45, y - rowH, 522, rowH, [1, 1, 1], [0.88, 0.91, 0.94]);
      drawText(c.label, 52, y - 16, 8, true, ink);
      if (provided) {
        drawText(String(l.people), 180, y - 16, 8, false, body);
        if (l.hoursPerYear) {
          drawText(`${num(l.hoursPerYear.low)} / ${num(l.hoursPerYear.likely)} / ${num(l.hoursPerYear.high)} hrs`, 220, y - 16, 7.5, false, body);
        }
        drawText(
          l.costPerYear ? `${usd(l.costPerYear.low)} / ${usd(l.costPerYear.likely)} / ${usd(l.costPerYear.high)}` : 'No salary given',
          365, y - 16, 7, false, body
        );
        srcLines.forEach((line, i) => drawText(line, 480, y - 14 - i * 8, 6.5, false, body));
      } else {
        drawText('Not provided', 180, y - 16, 7.5, false, grey);
      }
      y -= rowH;
    }

    drawRect(45, y - 24, 522, 24, [0.97, 0.98, 0.99], [0.75, 0.8, 0.86]);
    drawText('TOTAL', 52, y - 15, 8, true, ink);
    drawText(`${num(totalHours.low)} / ${num(totalHours.likely)} / ${num(totalHours.high)} hrs`, 220, y - 15, 7.5, true, ink);
    drawText(
      totalCost ? `${usd(totalCost.low)} / ${usd(totalCost.likely)} / ${usd(totalCost.high)}` : 'No salary given',
      365, y - 15, 7, true, ink
    );
    y -= 36;
  } else {
    drawRect(45, y - 28, 522, 28, [1, 1, 1], [0.88, 0.91, 0.94]);
    drawText('Scope numbers are missing for this audit.', 52, y - 17, 8, false, grey);
    y -= 40;
  }

  // =========================================================================
  // PAGE 2: SUGGESTED STARTING POINTS + AUTHORIZED SOW TRACKS
  // The sector regulatory audit is not printed until the hypothetical-figures
  // step (C6b) is done.
  // =========================================================================
  startNewPage('STARTING POINTS & SOW');

  drawText(`04 // ${STARTING_POINTS.heading.toUpperCase()}`, 45, y, 10, true, ink);
  y -= 14;
  wrapLines(STARTING_POINTS.intro, 110).forEach((line) => {
    drawText(line, 45, y, 8, false, body);
    y -= 10;
  });
  y -= 4;

  const points = buildStartingPoints(startingPointInputFrom(evidence, capstone));
  const pointLines = points.map((pt) => wrapLines(pt.text, 36));
  const pointH = 30 + Math.max(...pointLines.map((l) => l.length)) * 9.5;
  ensureSpace(pointH + 50, 'SUGGESTED STARTING POINTS');
  const pointY = y - pointH;
  points.forEach((pt, i) => {
    const x = 45 + (cardW + 12) * i;
    drawRect(x, pointY, cardW, pointH, [0.97, 0.98, 0.99], [0.85, 0.88, 0.92]);
    drawText(pt.title.toUpperCase(), x + 9, pointY + pointH - 14, 7, true, grey);
    pointLines[i].forEach((line, k) => drawText(line, x + 9, pointY + pointH - 28 - k * 9.5, 7.5, false, ink));
  });
  y = pointY - 14;
  drawText(STARTING_POINTS.signOff, 45, y, 8, true, ink);
  y -= 12;
  wrapLines(STARTING_POINTS.failure, 110).forEach((line) => {
    drawText(line, 45, y, 8, false, body);
    y -= 10;
  });
  y -= 14;

  // Section 06: Authorized Statement of Work Remediation Tracks
  ensureSpace(80, 'SOW REMEDIATION TRACKS');
  drawText('05 // AUTHORIZED STATEMENT OF WORK REMEDIATION TRACKS', 45, y, 10, true, [0.06, 0.09, 0.16]);
  y -= 14;

  directives.forEach((dir, idx) => {
    const scopeLines = wrapLines(dir.scope, 88);
    const impactLines = dir.businessImpact ? wrapLines(`Impact: ${dir.businessImpact}`, 88) : [];
    const boxH = 30 + (scopeLines.length + impactLines.length) * 10;
    ensureSpace(boxH + 8, 'SOW REMEDIATION TRACKS');

    drawRect(45, y - boxH, 522, boxH, [0.98, 0.99, 1], [0.85, 0.88, 0.92]);
    drawText(`0${idx + 1} // ${dir.title}`, 55, y - 14, 9.5, true, [0.06, 0.09, 0.16]);

    let lineY = y - 26;
    scopeLines.forEach((line) => {
      drawText(line, 55, lineY, 8, false, [0.28, 0.33, 0.41]);
      lineY -= 10;
    });
    impactLines.forEach((line) => {
      drawText(line, 55, lineY, 8, false, [0.2, 0.25, 0.33]);
      lineY -= 10;
    });

    y -= boxH + 8;
  });

  // Pin confidentiality footer cleanly into bottom margin of the final page
  drawText(
    'CONFIDENTIAL STATEMENT OF WORK // BMR SOLUTIONS PRE-AUTOMATION CONTROL PLANE GOVERNANCE (2026)',
    45,
    32,
    7.5,
    true,
    [0.45, 0.5, 0.58]
  );

  // Assemble valid PDF 1.4 binary structure
  const nonEmptyPages = pages.filter((p) => p.length > 0);
  const objects: string[] = [];
  const addObj = (body: string): number => {
    objects.push(body);
    return objects.length;
  };

  const catalogId = addObj('');
  const pagesId = addObj('');
  const fontRegularId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

  const pageIds: number[] = [];

  for (const pageOps of nonEmptyPages) {
    const stream = pageOps.join('\n');
    const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  objects.forEach((obj, idx) => {
    offsets.push(pdf.length);
    pdf += `${idx + 1} 0 obj\n${obj}\nendobj\n`;
  });

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}
