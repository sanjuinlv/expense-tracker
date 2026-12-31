export const PAYMENT_METHODS = ["UPI", "Card", "Cash", "Bank"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export type Category = {
  id: string;
  name: string;
  icon: string;
  color: string;
  /** Fixed monthly cost (e.g. Rent): left out of daily averages on the Insights page. */
  is_fixed: boolean;
};

export type Person = {
  id: string;
  name: string;
};

export type Expense = {
  id: string;
  amount_paise: number;
  date: string;
  category_id: string | null;
  /** Who the expense was for; null = Unassigned. */
  person_id: string | null;
  payment_method: PaymentMethod;
  note: string;
};

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatINR(paise: number) {
  return inr.format(paise / 100);
}

/** Short ₹ amount for chart axes and tight spaces: ₹950, ₹1.2k, ₹48k, ₹3.4L, ₹1.1Cr. */
export function formatINRCompact(paise: number) {
  const rupees = Math.abs(paise) / 100;
  const sign = paise < 0 ? "-" : "";
  const short = (value: number, unit: string) =>
    `${sign}₹${(value >= 100 ? Math.round(value) : Number(value.toFixed(1))).toString()}${unit}`;
  if (rupees >= 1e7) return short(rupees / 1e7, "Cr");
  if (rupees >= 1e5) return short(rupees / 1e5, "L");
  if (rupees >= 1e3) return short(rupees / 1e3, "k");
  return `${sign}₹${Math.round(rupees)}`;
}

/** Parses user input like "450" or "1,250.50" into whole paise. Returns null if invalid. */
export function parseAmountToPaise(input: string): number | null {
  const cleaned = input.replace(/[,₹\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [rupees, fraction = ""] = cleaned.split(".");
  const paise = Number(rupees) * 100 + Number(fraction.padEnd(2, "0"));
  return paise > 0 && Number.isSafeInteger(paise) ? paise : null;
}

/** Today's date as YYYY-MM-DD in India time, regardless of server timezone. */
export function todayIST() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

/** Shifts a YYYY-MM month string by `delta` months. */
export function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

/** First and last day (YYYY-MM-DD) of a YYYY-MM month. */
export function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, "0")}` };
}

/** Number of days in a YYYY-MM month. */
export function daysInMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** "Dec" for "2026-12". */
export function formatMonthShort(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" });
}

/** "December" for "2026-12". */
export function formatMonthName(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", { month: "long", timeZone: "UTC" });
}

/** "Saturday, 12 December" for "2026-12-12". */
export function formatLongDay(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

/** "Sat, 12 Dec" for "2026-12-12". */
export function formatShortDay(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export function formatMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "Today", "Yesterday", or e.g. "Tue, 28 Oct". */
export function formatDayHeading(date: string, today: string) {
  if (date === today) return "Today";
  const yesterday = new Date(`${today}T00:00:00Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  if (date === yesterday.toISOString().slice(0, 10)) return "Yesterday";
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}
