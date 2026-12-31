"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// `wide` pages use the wider container: their link gets `data-wide` while active (see the (app) layout).
const LINKS = [
  { href: "/", label: "Expenses", narrowHidden: true },
  { href: "/insights", label: "Insights", wide: true },
  { href: "/categories", label: "Categories" },
];

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/") return pathname === "/" || pathname.startsWith("/expenses");
  // People is reached through the switch on the Categories page.
  if (href === "/categories" && pathname === "/people") return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Main navigation with the current page highlighted. usePathname() suspends while
 * prerendering routes with unknown params (e.g. /expenses/[id]), so the layout renders
 * this inside <Suspense> with <NavLinksFallback> as the fallback.
 */
export function NavLinks() {
  return <Links pathname={usePathname()} />;
}

export function NavLinksFallback() {
  return <Links pathname={null} />;
}

function Links({ pathname }: { pathname: string | null }) {
  return LINKS.map(({ href, label, narrowHidden, wide }) => {
    const active = isActive(pathname, href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        data-wide={wide && active ? "" : undefined}
        className={`${narrowHidden ? "hidden sm:inline " : ""}border-b-2 pb-0.5 text-sm ${
          active
            ? "border-indigo-600 font-semibold text-indigo-600"
            : "border-transparent text-slate-600 hover:text-slate-900"
        }`}
      >
        {label}
      </Link>
    );
  });
}
