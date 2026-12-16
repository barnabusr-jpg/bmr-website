"use client";
import React from 'react';
import { ACTIVITY_COPY } from '@/lib/capstoneCopy';

const money = (n: number) => '$' + Math.round(n).toLocaleString();
const hrs = (n: number) => Math.round(n).toLocaleString();

// The four activities from the saved scope, with who provided each line.
// Same columns as the admin panel. Used on the cockpit and in the ledger tab.
export default function ScopeLedgerTable({ capstone }: { capstone: any | null }) {
  const lines: any[] = capstone?.result?.activities || [];
  const hasAny = lines.some((l) => l.status === 'PROVIDED');
  if (!hasAny) return null;
  const th = 'p-3 font-bold';
  return (
    <div className="overflow-x-auto" data-testid="scope-ledger">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-slate-200 font-mono text-slate-500 text-[11px] uppercase">
            <th className={th}>Activity</th>
            <th className={th}>People</th>
            <th className={th}>Hours per year (low / likely / high)</th>
            <th className={th}>Cost per year</th>
            <th className={th}>Source</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {ACTIVITY_COPY.map((c) => {
            const l = lines.find((x) => x.key === c.key);
            const provided = l && l.status === 'PROVIDED';
            return (
              <tr key={c.key}>
                <td className="p-3 font-bold text-slate-900">{c.label}</td>
                <td className="p-3 text-slate-700">{provided ? l.people : <span className="text-slate-400">Not provided</span>}</td>
                <td className="p-3 text-slate-700 font-mono">
                  {provided && l.hoursPerYear ? `${hrs(l.hoursPerYear.low)} / ${hrs(l.hoursPerYear.likely)} / ${hrs(l.hoursPerYear.high)} hrs` : ''}
                </td>
                <td className="p-3 text-slate-700 font-mono">
                  {provided ? (l.costPerYear ? `${money(l.costPerYear.low)} / ${money(l.costPerYear.likely)} / ${money(l.costPerYear.high)}` : 'No salary given') : ''}
                </td>
                <td className="p-3 text-slate-600">{provided ? (l.source || 'provided by BMR') : ''}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
