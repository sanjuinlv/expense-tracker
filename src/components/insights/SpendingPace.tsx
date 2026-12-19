"use client";

import { useState } from "react";
import { formatINR, formatINRCompact } from "@/lib/format";
import { niceMax } from "@/lib/insights";

const W = 640;
const H = 220;
const L = 40;
const R = 12;
const T = 10;
const B = 24;
const PLOT_W = W - L - R;
const PLOT_H = H - T - B;

export function SpendingPace({
  cur,
  prev,
  projected,
  days,
  monthShort,
  prevShort,
  monthLabel,
  prevLabel,
}: {
  /** Running total for days 1..elapsed of the selected month. */
  cur: number[];
  /** Running total for every day of the previous month, or null when there is no earlier data. */
  prev: number[] | null;
  /** Month-end estimate (current month only). */
  projected: number | null;
  /** Days in the selected month. */
  days: number;
  /** "Dec" / "Nov" */
  monthShort: string;
  prevShort: string;
  /** "Dec 2026" / "Nov 2026" for the legend. */
  monthLabel: string;
  prevLabel: string;
}) {
  const [hoverDay, setHoverDay] = useState<number | null>(null);
  const elapsed = cur.length;
  const total = cur[elapsed - 1] ?? 0;
  const empty = elapsed === 0 || (total === 0 && !(prev && prev[prev.length - 1] > 0));

  const xMax = Math.max(days, prev?.length ?? 0);
  const max = niceMax(Math.max(total, prev?.[prev.length - 1] ?? 0, projected ?? 0, 100_00));
  const px = (d: number) => L + ((d - 1) / (xMax - 1)) * PLOT_W;
  const py = (v: number) => T + (1 - v / max) * PLOT_H;
  const line = (values: number[]) =>
    values.map((v, i) => `${i ? "L" : "M"}${px(i + 1).toFixed(1)},${py(v).toFixed(1)}`).join("");

  const prevAt = (d: number) => (prev && d <= prev.length ? prev[d - 1] : null);
  const sameDay = Math.min(elapsed, prev?.length ?? 0);

  let readout: string;
  if (hoverDay !== null) {
    const parts: string[] = [];
    if (hoverDay <= elapsed) parts.push(`${formatINR(cur[hoverDay - 1])} by ${hoverDay} ${monthShort}`);
    else if (projected !== null && hoverDay <= days) {
      const est = total + ((projected - total) * (hoverDay - elapsed)) / (days - elapsed);
      parts.push(`~${formatINR(Math.round(est / 100) * 100)} by ${hoverDay} ${monthShort} at this pace`);
    }
    const p = prevAt(hoverDay);
    if (p !== null) parts.push(`${formatINR(p)} by ${hoverDay} ${prevShort}`);
    readout = parts.join("  ·  ") || `${hoverDay} ${monthShort}`;
  } else if (prev && sameDay > 0) {
    readout = `${formatINR(total)} by ${elapsed} ${monthShort}, against ${formatINR(prev[sameDay - 1])} at the same point in ${prevShort}. Hover the chart for any day.`;
  } else {
    readout = `${formatINR(total)} spent in ${monthShort}. Hover the chart for any day.`;
  }

  const ariaLabel = `Running total for ${monthLabel}: ${formatINR(total)}${
    prev && sameDay > 0 ? `, against ${formatINR(prev[sameDay - 1])} by ${sameDay} ${prevShort}` : ""
  }${projected !== null ? `, on pace for about ${formatINRCompact(projected)}` : ""}`;

  const dayFromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const d = Math.round(((e.clientX - rect.left) / rect.width) * (xMax - 1)) + 1;
    setHoverDay(Math.max(1, Math.min(xMax, d)));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
    if (e.key in step) {
      e.preventDefault();
      setHoverDay((d) => Math.max(1, Math.min(xMax, (d ?? elapsed) + step[e.key])));
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      setHoverDay(e.key === "Home" ? 1 : xMax);
    } else if (e.key === "Escape") {
      setHoverDay(null);
    }
  };

  const hx = hoverDay !== null ? px(hoverDay) : 0;
  const hoverCur = hoverDay !== null && hoverDay <= elapsed ? cur[hoverDay - 1] : null;
  const hoverPrev = hoverDay !== null ? prevAt(hoverDay) : null;

  return (
    <section aria-labelledby="pace-h" className="card flex min-w-0 flex-[3_1_520px] flex-col gap-2.5 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="pace-h" className="text-[17px] font-semibold">
            Spending pace
          </h2>
          <p className="mt-0.5 text-[13px] text-slate-500">Running total through the month</p>
        </div>
        {!empty && (
          <div className="flex flex-wrap gap-3.5 text-[13px] text-slate-600">
            <LegendLine stroke="#4F46E5" width={2.5}>
              {monthLabel}
            </LegendLine>
            {prev && (
              <LegendLine stroke="#94A3B8" dash="4 3">
                {prevLabel}
              </LegendLine>
            )}
            {projected !== null && (
              <LegendLine stroke="#818CF8" dash="2 3">
                On pace
              </LegendLine>
            )}
          </div>
        )}
      </div>

      {empty ? (
        <p className="py-10 text-center text-sm text-slate-500">No spending to chart for this month.</p>
      ) : (
        <>
          <p className="min-h-[38px] text-[13px] text-slate-700">{readout}</p>
          <div className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
            <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" role="img" aria-label={ariaLabel}>
              <path
                d={[0, 0.5, 1].map((f) => `M${L},${(T + f * PLOT_H).toFixed(1)}H${W - 8}`).join("")}
                stroke="#F1F5F9"
                strokeWidth="1"
                fill="none"
              />
              {prev && (
                <path d={line(prev)} stroke="#94A3B8" strokeWidth="2" strokeDasharray="5 4" fill="none" strokeLinejoin="round" />
              )}
              {projected !== null && (
                <path
                  d={`M${px(elapsed)},${py(total)}L${px(days)},${py(projected)}`}
                  stroke="#818CF8"
                  strokeWidth="2"
                  strokeDasharray="2 4"
                  fill="none"
                  strokeLinecap="round"
                />
              )}
              <path d={line(cur)} stroke="#4F46E5" strokeWidth="2.5" fill="none" strokeLinejoin="round" strokeLinecap="round" />
              <circle cx={px(elapsed)} cy={py(total)} r="4.5" fill="#4F46E5" stroke="#FFFFFF" strokeWidth="2" />
              {hoverDay !== null && (
                <>
                  <line x1={hx} x2={hx} y1={T} y2={T + PLOT_H} stroke="#64748B" strokeWidth="1" />
                  {hoverPrev !== null && (
                    <circle cx={hx} cy={py(hoverPrev)} r="4.5" fill="#94A3B8" stroke="#FFFFFF" strokeWidth="2" />
                  )}
                  {hoverCur !== null && (
                    <circle cx={hx} cy={py(hoverCur)} r="4.5" fill="#4F46E5" stroke="#FFFFFF" strokeWidth="2" />
                  )}
                </>
              )}
            </svg>
            {[1, 0.5, 0].map((f) => (
              <span
                key={f}
                aria-hidden="true"
                className="absolute left-0 w-[5.6%] -translate-y-1/2 text-right text-[11px] text-slate-500"
                style={{ top: `${((T + (1 - f) * PLOT_H) / H) * 100}%` }}
              >
                {f ? formatINRCompact(max * f) : "0"}
              </span>
            ))}
            {[1, 8, 15, 22, 29]
              .filter((d) => d <= days)
              .map((d) => (
                <span
                  key={d}
                  aria-hidden="true"
                  className="absolute top-[91%] -translate-x-1/2 whitespace-nowrap text-[11px] text-slate-500"
                  style={{ left: `${(px(d) / W) * 100}%` }}
                >
                  {d} {monthShort}
                </span>
              ))}
            <div
              role="slider"
              tabIndex={0}
              aria-label="Inspect a day: use the arrow keys"
              aria-valuemin={1}
              aria-valuemax={xMax}
              aria-valuenow={hoverDay ?? elapsed}
              aria-valuetext={readout}
              onPointerMove={dayFromPointer}
              onPointerDown={dayFromPointer}
              onPointerLeave={() => setHoverDay(null)}
              onKeyDown={onKeyDown}
              onBlur={() => setHoverDay(null)}
              className="absolute bottom-[10%] top-0 cursor-crosshair rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              style={{
                // Spans exactly the plot area, so pointer x maps straight onto days.
                left: `${(L / W) * 100}%`,
                right: `${(R / W) * 100}%`,
              }}
            />
          </div>
        </>
      )}
    </section>
  );
}

function LegendLine({
  stroke,
  width = 2,
  dash,
  children,
}: {
  stroke: string;
  width?: number;
  dash?: string;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg width="20" height="4" aria-hidden="true">
        <line x1="0" y1="2" x2="20" y2="2" stroke={stroke} strokeWidth={width} strokeDasharray={dash} />
      </svg>
      {children}
    </span>
  );
}
