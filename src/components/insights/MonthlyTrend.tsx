"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatINR, formatINRCompact } from "@/lib/format";
import { niceMax } from "@/lib/insights";
import { Change, changeText } from "./Change";

export type TrendBar = {
  month: string;
  /** "Dec" */
  label: string;
  /** "December 2026" */
  longLabel: string;
  total: number;
  /** Previous month's full total (null before the first month we know of). */
  prevTotal: number | null;
  inProgress: boolean;
  /** Month-end estimate for the current month, once there's enough data. */
  projected: number | null;
};

// viewBox geometry; HTML labels and buttons are positioned over it in %.
const W = 560;
const H = 230;
const L = 40;
const R = 8;
const T = 14;
const B = 26;
const PLOT_W = W - L - R;
const PLOT_H = H - T - B;
const BASE = T + PLOT_H;

/** Bar with rounded top corners, from y down to `base`. */
function roundTop(x: number, y: number, w: number, base: number) {
  const h = base - y;
  if (h <= 0.5) return "";
  const r = Math.min(5, h, w / 2);
  return `M${x},${base}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${base}Z`;
}

export function MonthlyTrend({
  bars,
  selected,
  range,
  average,
  averageRange,
  fixedNames,
}: {
  bars: TrendBar[];
  selected: string;
  range: number;
  /** Average of the complete months in the window, or null if there are none. */
  average: number | null;
  /** e.g. "Jul–Nov" */
  averageRange: string;
  fixedNames: string[];
}) {
  const router = useRouter();
  const [hover, setHover] = useState<string | null>(null);
  const [showTable, setShowTable] = useState(false);

  const empty = bars.every((b) => b.total === 0);
  const max = niceMax(Math.max(...bars.map((b) => Math.max(b.total, b.projected ?? 0)), 100_00));
  const y = (v: number) => BASE - (v / max) * PLOT_H;
  const slot = PLOT_W / bars.length;
  const barW = Math.min(44, slot * 0.56);

  let other = "";
  let hovered = "";
  let sel = "";
  let ghost = "";
  bars.forEach((b, i) => {
    const x = L + i * slot + (slot - barW) / 2;
    const path = roundTop(x, y(b.total), barW, BASE);
    if (b.month === selected) sel += path;
    else if (b.month === hover) hovered += path;
    else other += path;
    if (b.projected !== null && b.projected > b.total) {
      ghost = roundTop(x + 0.75, y(b.projected), barW - 1.5, y(b.total) - 2);
    }
  });
  const ghostBar = bars.find((b) => b.projected !== null && b.projected > b.total);

  const shown = bars.find((b) => b.month === (hover ?? selected)) ?? bars[bars.length - 1];
  const readout = shown.inProgress
    ? `${shown.longLabel} · ${formatINR(shown.total)} so far${
        shown.projected !== null ? ` · on pace for ~${formatINRCompact(shown.projected)}` : ""
      }`
    : `${shown.longLabel} · ${formatINR(shown.total)}${
        shown.prevTotal !== null && shown.prevTotal > 0
          ? ` · ${changeText(shown.total, shown.prevTotal)} vs ${bars[bars.indexOf(shown) - 1]?.label ?? "previous month"}`
          : ""
      }`;

  const open = (month: string) => router.push(`/insights?month=${month}&range=${range}`);

  return (
    <section aria-labelledby="trend-h" className="card flex min-w-0 flex-[3_1_520px] flex-col gap-3 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="trend-h" className="text-[17px] font-semibold">
            Monthly trend
          </h2>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Last {range} months
            {average !== null && ` · average ${formatINRCompact(average)} (${averageRange})`}
          </p>
        </div>
        {!empty && (
          <button
            type="button"
            aria-pressed={showTable}
            onClick={() => setShowTable((v) => !v)}
            className="btn-secondary h-9 px-3 text-[13px] font-normal"
          >
            {showTable ? "Show chart" : "Show table"}
          </button>
        )}
      </div>

      {empty ? (
        <p className="py-10 text-center text-sm text-slate-500">No spending in these months yet.</p>
      ) : showTable ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-slate-500">
              <tr className="border-b border-slate-100">
                <th scope="col" className="w-[44%] px-2 py-3 font-medium">Month</th>
                <th scope="col" className="w-[28%] px-2 py-3 text-right font-medium">Spent</th>
                <th scope="col" className="w-[28%] px-2 py-3 text-right font-medium">vs previous month</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bars.map((b) => {
                const weight = b.month === selected ? "font-semibold" : "font-normal";
                return (
                  <tr key={b.month}>
                    <th scope="row" className={`px-2 py-3 ${weight}`}>
                      {b.longLabel}
                      {b.inProgress && " (so far)"}
                    </th>
                    <td className={`px-2 py-3 text-right ${weight}`}>{formatINR(b.total)}</td>
                    <td className="px-2 py-3 text-right">
                      {b.inProgress ? (
                        <span className="text-slate-500">in progress</span>
                      ) : (
                        <Change cur={b.total} prev={b.prevTotal} />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3.5 text-[13px] text-slate-600">
            <Legend swatch={<span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" />}>Selected month</Legend>
            <Legend swatch={<span className="h-2.5 w-2.5 rounded-sm bg-indigo-300" />}>Other months</Legend>
            {ghost && (
              <Legend swatch={<span className="h-2.5 w-2.5 rounded-sm border-[1.5px] border-dashed border-indigo-600" />}>
                On pace for
              </Legend>
            )}
            {average !== null && <Legend swatch={<span className="w-3.5 border-t-2 border-dashed border-amber-600" />}>Average</Legend>}
          </div>
          <p className="min-h-[19px] text-[13px] text-slate-700">
            {readout}
          </p>
          <div className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="absolute inset-0 h-full w-full"
              role="img"
              aria-label={`Monthly spending, ${bars[0].longLabel} to ${bars[bars.length - 1].longLabel}. Use Show table for exact figures.`}
            >
              <path
                d={[0, 1 / 3, 2 / 3, 1].map((f) => `M${L},${(T + f * PLOT_H).toFixed(1)}H${W - R}`).join("")}
                stroke="#F1F5F9"
                strokeWidth="1"
                fill="none"
              />
              <path d={other} fill="#A5B4FC" />
              <path d={hovered} fill="#818CF8" />
              <path d={sel} fill="#4F46E5" />
              {ghost && <path d={ghost} fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.5" strokeDasharray="4 3" />}
              {average !== null && (
                <line
                  x1={L}
                  x2={W - R}
                  y1={y(average)}
                  y2={y(average)}
                  stroke="#D97706"
                  strokeWidth="2"
                  strokeDasharray="6 4"
                />
              )}
            </svg>
            {[1, 2 / 3, 1 / 3, 0].map((f) => (
              <span
                key={f}
                aria-hidden="true"
                className="absolute left-0 w-[6%] -translate-y-1/2 text-right text-[11px] text-slate-500"
                style={{ top: `${((T + (1 - f) * PLOT_H) / H) * 100}%` }}
              >
                {f ? formatINRCompact(max * f) : "0"}
              </span>
            ))}
            {bars.map((b, i) => {
                const left = `${((L + i * slot) / W) * 100}%`;
                const width = `${(slot / W) * 100}%`;
                const isSel = b.month === selected;
                return (
                  <div key={b.month}>
                    <span
                      aria-hidden="true"
                      className={`absolute top-[91%] text-center text-xs ${isSel ? "font-semibold text-slate-900" : "text-slate-500"}`}
                      style={{ left, width }}
                    >
                      {b.label}
                    </span>
                    <button
                      type="button"
                      aria-label={`${b.longLabel}: ${formatINR(b.total)}${b.inProgress ? " so far" : ""}. Open this month`}
                      aria-current={isSel ? "true" : undefined}
                      onClick={() => open(b.month)}
                      onMouseEnter={() => setHover(b.month)}
                      onMouseLeave={() => setHover(null)}
                      onFocus={() => setHover(b.month)}
                      onBlur={() => setHover(null)}
                      className="absolute top-0 h-[89%] cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                      style={{ left, width }}
                    />
                  </div>
                );
              })}
          </div>
          <p className="text-xs text-slate-500">
            Click a bar to open that month.
            {ghostBar &&
              ` The dashed box is the rest of ${ghostBar.longLabel.split(" ")[0]} at the current pace${
                fixedNames.length ? `, with ${fixedNames.join(", ")} counted once` : ""
              }.`}
          </p>
        </>
      )}
    </section>
  );
}

function Legend({ swatch, children }: { swatch: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      {swatch}
      {children}
    </span>
  );
}
