"use client";
import React, { useState } from "react";
import { ACTIVITY_COPY } from "@/lib/capstoneCopy";

interface Row { people: string; low: string; likely: string; high: string }
const emptyRow = (): Row => ({ people: "", low: "", likely: "", high: "" });

const toNum = (v: string): number | null | "BAD" => {
  if (v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : "BAD";
};

// Shown once, at the start of the Operations Manager track, only when BMR chose "client provides".
// Asks for headcount and weekly hours. No salary, no names, no personal detail.
export default function QuadScopeForm({
  auditId, accessCode, companyName, replacing, onDone,
}: { auditId: string; accessCode: string; companyName?: string; replacing?: boolean; onDone: () => void }) {
  const [rows, setRows] = useState<Row[]>(ACTIVITY_COPY.map(emptyRow));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const setRow = (i: number, patch: Partial<Row>) =>
    setRows((r) => r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));

  const submit = async () => {
    setMessage(null);
    const activities: any[] = [];
    let any = false;
    for (let i = 0; i < ACTIVITY_COPY.length; i++) {
      const r = rows[i];
      const people = toNum(r.people), low = toNum(r.low), likely = toNum(r.likely), high = toNum(r.high);
      if ([people, low, likely, high].includes("BAD")) {
        setMessage(`${ACTIVITY_COPY[i].label}: please enter numbers only.`);
        return;
      }
      if (people !== null) any = true;
      activities.push({ key: ACTIVITY_COPY[i].key, people, hours: { low, likely, high } });
    }
    if (!any) {
      setMessage(replacing ? "Enter at least one line, or choose Keep my saved figures." : "Enter at least one line, or choose Continue without numbers.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/submit-quad-scope", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ auditId, accessCode, activities }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const labelOf = (k: string) => ACTIVITY_COPY.find((c) => c.key === k)?.label || k;
        const detail = Array.isArray(json.problems)
          ? ": " + json.problems.map((p: any) => `${labelOf(p.key)} (${p.problem})`).join("; ")
          : "";
        if (res.status === 409) { onDone(); return; } // not being collected, or already saved
        setMessage((json.error || "Could not save. Please try again.") + detail);
        return;
      }
      onDone();
    } catch {
      setMessage("Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const input = "w-full border border-slate-300 rounded px-3 py-2 text-sm bg-white text-slate-900";

  return (
    <div className="w-full max-w-3xl bg-white text-slate-900 border border-slate-200 rounded-lg shadow-sm p-6 md:p-8 space-y-6" data-testid="quad-scope-form">
      <div className="space-y-2">
        <span className="text-[10px] font-mono tracking-wider text-slate-500 font-bold uppercase block">BEFORE YOUR QUESTIONS</span>
        <h2 className="text-2xl font-extrabold tracking-tight">How AI problems cost your team time</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          {companyName ? companyName + ": " : ""}Rough figures are fine. Leave any line blank if you are not sure.
          We only ask for the number of people and hours per week. We do not ask for salaries, names, or other personal details.
        </p>
        {replacing && (
          <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded p-3" data-testid="scope-replacing">
            You already have figures saved. If you save again, your previous figures will be replaced. Choose &apos;Keep my saved figures&apos; to keep them as they are.
          </p>
        )}
      </div>

      <div className="space-y-4">
        {ACTIVITY_COPY.map((c, i) => (
          <div key={c.key} className="border border-slate-200 bg-slate-50 rounded p-4 space-y-3">
            <div>
              <div className="text-sm font-bold">{c.label}</div>
              <p className="text-xs leading-relaxed text-slate-600 mt-1">{c.prompt}</p>
              <p className="text-xs text-slate-500 mt-1">Hours are per person, per week.</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <label className="text-[11px] text-slate-600 flex flex-col justify-end gap-1">People (0 if none)
                <input className={input} inputMode="numeric" value={rows[i].people} onChange={(e) => setRow(i, { people: e.target.value })} aria-label={c.label + " people"} />
              </label>
              <label className="text-[11px] text-slate-600 flex flex-col justify-end gap-1">Hours per week: low
                <input className={input} inputMode="decimal" value={rows[i].low} onChange={(e) => setRow(i, { low: e.target.value })} aria-label={c.label + " hours low"} />
              </label>
              <label className="text-[11px] text-slate-600 flex flex-col justify-end gap-1">Likely
                <input className={input} inputMode="decimal" value={rows[i].likely} onChange={(e) => setRow(i, { likely: e.target.value })} aria-label={c.label + " hours likely"} />
              </label>
              <label className="text-[11px] text-slate-600 flex flex-col justify-end gap-1">High
                <input className={input} inputMode="decimal" value={rows[i].high} onChange={(e) => setRow(i, { high: e.target.value })} aria-label={c.label + " hours high"} />
              </label>
            </div>
          </div>
        ))}
      </div>

      {message && <p className="text-sm text-red-700" role="alert">{message}</p>}

      <div className="flex flex-col sm:flex-row gap-3">
        <button type="button" disabled={busy} onClick={submit}
          className="px-5 py-3 text-xs font-bold uppercase tracking-wider rounded-md bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50">
          {busy ? "Saving..." : "Save and continue"}
        </button>
        <button type="button" disabled={busy} onClick={onDone}
          className="px-5 py-3 text-xs font-bold uppercase tracking-wider rounded-md bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 disabled:opacity-50">
          {replacing ? "Keep my saved figures" : "Continue without numbers"}
        </button>
      </div>
    </div>
  );
}
