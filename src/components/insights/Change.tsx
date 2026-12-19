import { percentChange } from "@/lib/insights";

/** Text for a change: "▲ 6%", "▼ 12%", "0%", "new" or "—". Arrow always shown, never colour alone. */
export function changeText(cur: number, prev: number | null) {
  const c = percentChange(cur, prev);
  if (!c) return prev === 0 && cur > 0 ? "new" : "—";
  if (c.dir === "flat") return "0%";
  return `${c.dir === "up" ? "▲" : "▼"} ${c.pct}%`;
}

/** Tailwind text colour for a change: amber = spent more, green = spent less. */
export function changeColor(cur: number, prev: number | null) {
  const c = percentChange(cur, prev);
  if (!c || c.dir === "flat") return "text-slate-500";
  return c.dir === "up" ? "text-amber-700" : "text-emerald-700";
}

export function Change({ cur, prev, className = "" }: { cur: number; prev: number | null; className?: string }) {
  return <span className={`${changeColor(cur, prev)} ${className}`}>{changeText(cur, prev)}</span>;
}
