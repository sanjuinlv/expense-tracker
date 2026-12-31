import Link from "next/link";

const TABS = [
  { href: "/categories", label: "Categories" },
  { href: "/people", label: "People" },
] as const;

/** Switch between the Categories and People pages. */
export function ManageTabs({ current }: { current: (typeof TABS)[number]["href"] }) {
  return (
    <nav aria-label="Manage" className="flex gap-0.5 rounded-[10px] border border-slate-200 bg-white p-[3px]">
      {TABS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={href === current ? "page" : undefined}
          className={`flex h-9 items-center rounded-[7px] px-3.5 text-sm ${
            href === current ? "bg-indigo-50 font-semibold text-indigo-700" : "font-medium text-slate-600 hover:bg-slate-50"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
