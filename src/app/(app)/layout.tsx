import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/login/actions";
import { NavLinks, NavLinksFallback } from "@/components/NavLinks";

// Pages are max-w-2xl by default. While a wide page (Insights) is open, its link in NavLinks
// has `data-wide`, which widens the header and main to max-w-5xl via :has(). Don't put the
// marker on the page itself: Next.js keeps visited pages in the DOM, hidden, so it would
// stay in effect after leaving.
const WIDTH = "max-w-2xl group-has-[[data-wide]]/app:max-w-5xl";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="group/app flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <nav aria-label="Main" className={`mx-auto flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 ${WIDTH}`}>
          <Link href="/" className="mr-auto text-lg font-semibold">
            💰 Expenses
          </Link>
          <Suspense fallback={<NavLinksFallback />}>
            <NavLinks />
          </Suspense>
          <Link href="/expenses/new" className="btn-primary hidden px-3 py-1.5 text-sm sm:inline-flex">
            + Add expense
          </Link>
          <form action={signOut}>
            <button type="submit" className="text-sm text-slate-600 hover:text-slate-900">
              Sign out
            </button>
          </form>
        </nav>
      </header>
      <main className={`mx-auto w-full flex-1 px-4 py-6 pb-28 ${WIDTH}`}>{children}</main>
    </div>
  );
}
