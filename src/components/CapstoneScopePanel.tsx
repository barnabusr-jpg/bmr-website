"use client";
import React, { useEffect, useRef, useState, useCallback } from "react";
import { ACTIVITY_COPY } from "@/lib/capstoneCopy";

type AdminFetch = (url: string, init?: RequestInit) => Promise<Response>;

interface Row { people: string; low: string; likely: string; high: string; salary: string }
const activityLabel = (k: string) => ACTIVITY_COPY.find((c) => c.key === k)?.label || k;
const emptyRow = (): Row => ({ people: "", low: "", likely: "", high: "", salary: "" });

const money = (n: number | null | undefined) =>
  n === null || n === undefined ? "Not provided" : "$" + Math.round(n).toLocaleString("en-US");
const hrs = (n: number | null | undefined) =>
  n === null || n === undefined ? "Not provided" : Math.round(n).toLocaleString("en-US") + " hrs";

// Admin-only. Enter scope and the four activity inputs, calculate, and view the break-even figure.
// Salary figures are sent for the calculation only. They are not stored and the boxes clear after saving.
export default function CapstoneScopePanel({ auditId, adminFetch }: { auditId: string; adminFetch: AdminFetch }) {
  const [scopeLabel, setScopeLabel] = useState("");
  const [fee, setFee] = useState("");
  const [rows, setRows] = useState<Row[]>(ACTIVITY_COPY.map(emptyRow));
  const [saved, setSaved] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [loadMsg, setLoadMsg] = useState<string>("Loading saved inputs...");

  // adminFetch is recreated on every dashboard render. Keep the latest copy in a ref so the
  // saved values load once per audit and never overwrite what is being typed.
  const fetchRef = useRef<AdminFetch>(adminFetch);
  fetchRef.current = adminFetch;

  const applySaved = useCallback((cap: any) => {
    setSaved(cap);
    if (!cap) return;
    setScopeLabel(cap.scopeLabel || "");
    setFee(cap.engagementFee === null || cap.engagementFee === undefined ? "" : String(cap.engagementFee));
    setRows(
      ACTIVITY_COPY.map((c) => {
        const line = (cap.result?.activities || []).find((a: any) => a.key === c.key);
        if (!line || line.people === null || line.people === undefined) return emptyRow();
        const h = line.hoursPerPersonPerWeek || {};
        const s = (v: any) => (v === null || v === undefined ? "" : String(v));
        return { people: s(line.people), low: s(h.low), likely: s(h.likely), high: s(h.high), salary: "" };
      })
    );
  }, []);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const res = await fetchRef.current(`/api/admin/capstone?auditId=${encodeURIComponent(auditId)}`);
        if (!live) return;
        if (!res.ok) {
          setLoadMsg(`Could not load saved inputs (status ${res.status}). You can still enter new ones.`);
          return;
        }
        const json = await res.json();
        if (!live) return;
        if (json.capstone) {
          applySaved(json.capstone);
          setLoadMsg(`Loaded saved version ${json.capstone.version}. Salary boxes are blank because salaries are never stored.`);
        } else {
          setLoadMsg("No saved inputs for this audit yet.");
        }
      } catch {
        if (live) setLoadMsg("Could not load saved inputs. You can still enter new ones.");
      }
    })();
    return () => { live = false; };
  }, [auditId, applySaved]);

  const setRow = (i: number, patch: Partial<Row>) =>
    setRows((r) => r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));

  const toNum = (v: string): number | null | "BAD" => {
    if (v.trim() === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : "BAD";
  };

  const save = async () => {
    setMessage(null);
    const activities: any[] = [];
    for (let i = 0; i < ACTIVITY_COPY.length; i++) {
      const r = rows[i];
      const people = toNum(r.people), low = toNum(r.low), likely = toNum(r.likely), high = toNum(r.high), salary = toNum(r.salary);
      if ([people, low, likely, high, salary].includes("BAD")) {
        setMessage(`${ACTIVITY_COPY[i].label}: please enter numbers only.`);
        return;
      }
      activities.push({ key: ACTIVITY_COPY[i].key, people, hours: { low, likely, high }, salary });
    }
    const feeNum = toNum(fee);
    if (feeNum === "BAD") { setMessage("Engagement fee must be a number."); return; }

    setBusy(true);
    try {
      const res = await fetchRef.current("/api/admin/capstone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ auditId, scopeLabel, engagementFee: feeNum, activities }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const labelOf = (k: string) => ACTIVITY_COPY.find((c) => c.key === k)?.label || k;
        const detail = Array.isArray(json.problems)
          ? ". " + json.problems.map((p: any) => `${labelOf(p.key)}: ${p.problem}`).join("; ")
          : "";
        setMessage((json.error || "Could not save") + detail);
        return;
      }
      applySaved(json.capstone); // also clears every salary box
      const complete = json.capstone?.result?.completeness === "COMPLETE";
      setLoadMsg(`Saved version ${json.capstone?.version}.`);
      setMessage(
        (complete
          ? "Saved. "
          : "Saved, but not every activity has a cost yet. Enter a salary on a line to add its cost. ") +
        "Salary figures were used for the calculation only and are not stored."
      );
    } catch {
      setMessage("Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const result = saved?.result;
  const be = saved?.feeAsMonthsOfCost;
  const input = "w-full border border-slate-300 rounded px-2 py-1 text-xs font-mono bg-white text-slate-900";

  return (
    <div className="bg-white text-slate-900 p-6 border-l-8 border-slate-900 border-y border-r border-slate-200 rounded-r-lg shadow-sm space-y-4 mb-6" onClick={(e) => e.stopPropagation()}>
      <div className="border-b border-slate-100 pb-3">
        <span className="text-[10px] font-mono tracking-wider text-slate-500 font-bold uppercase block">// CAPSTONE_SCOPE_AND_INPUTS (ADMIN ONLY)</span>
        <h3 className="text-xl font-bold tracking-tight text-slate-900 mt-0.5">TIME SPENT ON REWORK AND RE-CHECKING AI OUTPUT</h3>
        <p className="text-xs text-slate-500 mt-1">
          Each line is labeled with who provided it: the client (Operations Manager form) or BMR. Changing a client&apos;s people or hours relabels that line as BMR. Salary is optional, used once for the calculation, and not stored.
          {" "}{loadMsg}{saved?.frozen ? " This version is released and frozen." : ""}
        </p>
        {saved?.scopeSource && (
          <p className="text-[11px] font-mono text-slate-700 mt-1" data-testid="scope-source">Scope source: {saved.scopeSource}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <label className="text-[10px] font-mono uppercase font-bold text-slate-500 space-y-1 block">
          Scope (department or business unit)
          <input className={input} value={scopeLabel} maxLength={120} onChange={(e) => setScopeLabel(e.target.value)} placeholder="e.g. Claims operations" />
        </label>
        <label className="text-[10px] font-mono uppercase font-bold text-slate-500 space-y-1 block">
          Engagement fee (optional, admin only, never shown to the client)
          <input className={input} inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} placeholder="e.g. 25000" />
        </label>
      </div>

      <div className="space-y-3">
        {ACTIVITY_COPY.map((c, i) => (
          <div key={c.key} className="border border-slate-200 bg-slate-50 rounded p-3 space-y-2">
            <div>
              <div className="text-xs font-bold uppercase tracking-tight text-slate-900">{c.label}</div>
              <p className="text-[11px] leading-relaxed text-slate-600">{c.prompt}</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              <label className="text-[10px] font-mono uppercase text-slate-500 block">People
                <input className={input} inputMode="numeric" value={rows[i].people} onChange={(e) => setRow(i, { people: e.target.value })} placeholder="0 = none" />
              </label>
              <label className="text-[10px] font-mono uppercase text-slate-500 block">Hrs/wk low
                <input className={input} inputMode="decimal" value={rows[i].low} onChange={(e) => setRow(i, { low: e.target.value })} />
              </label>
              <label className="text-[10px] font-mono uppercase text-slate-500 block">Hrs/wk likely
                <input className={input} inputMode="decimal" value={rows[i].likely} onChange={(e) => setRow(i, { likely: e.target.value })} />
              </label>
              <label className="text-[10px] font-mono uppercase text-slate-500 block">Hrs/wk high
                <input className={input} inputMode="decimal" value={rows[i].high} onChange={(e) => setRow(i, { high: e.target.value })} />
              </label>
              <label className="text-[10px] font-mono uppercase text-slate-500 block">Typical annual salary
                <input className={input} type="password" autoComplete="off" inputMode="decimal" value={rows[i].salary} onChange={(e) => setRow(i, { salary: e.target.value })} placeholder="optional" />
              </label>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <button type="button" disabled={busy} onClick={save}
          className="px-4 py-2 text-xs font-bold uppercase tracking-wider rounded bg-slate-900 text-white hover:bg-slate-700 disabled:opacity-50">
          {busy ? "Calculating..." : "Save and calculate"}
        </button>
        {message && <span className="text-xs text-slate-600">{message}</span>}
      </div>

      {result && (
        <div className="space-y-3 border-t border-slate-200 pt-4">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[10px] font-mono uppercase text-slate-500">
                <th className="py-1">Activity</th><th>People</th><th>Hours per year (low / likely / high)</th><th>Cost per year (low / likely / high)</th><th>Source</th>
              </tr>
            </thead>
            <tbody>
              {result.activities.map((a: any) => (
                <tr key={a.key} className="border-t border-slate-100 align-top">
                  <td className="py-1 font-bold">{ACTIVITY_COPY.find((c) => c.key === a.key)?.label}</td>
                  <td>{a.people === null ? "Not provided" : a.people}</td>
                  <td>{a.hoursPerYear ? `${hrs(a.hoursPerYear.low)} / ${hrs(a.hoursPerYear.likely)} / ${hrs(a.hoursPerYear.high)}` : "Not provided"}</td>
                  <td>
                    {a.costPerYear ? `${money(a.costPerYear.low)} / ${money(a.costPerYear.likely)} / ${money(a.costPerYear.high)}` : a.status === "PROVIDED" ? "No salary given" : "Not provided"}
                    {a.costNote && <div className="text-[10px] text-slate-500">Cost {a.costNote}</div>}
                  </td>
                  <td className="text-[11px]">{a.source || (a.status === "PROVIDED" ? "provided by BMR" : "")}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="text-xs font-mono">
            <div><b>Total hours per year:</b> {result.totalHoursPerYear ? `${hrs(result.totalHoursPerYear.low)} / ${hrs(result.totalHoursPerYear.likely)} / ${hrs(result.totalHoursPerYear.high)}` : "Not provided"}</div>
            <div><b>Total cost per year:</b> {result.totalCostPerYear ? `${money(result.totalCostPerYear.low)} / ${money(result.totalCostPerYear.likely)} / ${money(result.totalCostPerYear.high)}` : "Not provided"}</div>
            <div className="text-slate-500 mt-1">
              {result.completeness === "COMPLETE" ? "All four activities have hours and cost." : `Partial: hours for ${result.activitiesWithHours} of ${result.activitiesTotal} activities, cost for ${result.activitiesWithCost}.`}
            </div>
          </div>

          {Array.isArray(result.warnings) && result.warnings.length > 0 && (
            <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded p-2 space-y-1">
              {result.warnings.map((w: string, i: number) => <div key={i}>{w.replace(/^([A-Z_]+): /, (_m: string, k: string) => activityLabel(k) + ": ")}</div>)}
            </div>
          )}

          <div className="text-xs bg-slate-900 text-white rounded p-3 font-mono">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Break-even view (admin only, not a savings forecast)</div>
            {be && saved.engagementFee ? (
              <div>
                Fee of {money(saved.engagementFee)} equals {be.low ?? "n/a"} / {be.likely ?? "n/a"} / {be.high ?? "n/a"} months of the estimated current cost (low / likely / high).
              </div>
            ) : (
              <div className="text-slate-300">Enter an engagement fee and salary figures for all activities to see this.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
