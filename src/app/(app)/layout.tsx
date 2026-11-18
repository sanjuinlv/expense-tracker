import Link from "next/link";
import { signOut } from "@/app/login/actions";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <nav className="mx-auto flex max-w-2xl items-center gap-4 px-4 py-3">
          <Link href="/" className="mr-auto text-lg font-semibold">
            💰 Expenses
          </Link>
          <Link href="/expenses/new" className="btn-primary hidden px-3 py-1.5 text-sm sm:inline-flex">
            + Add expense
          </Link>
          <Link href="/categories" className="text-sm text-slate-600 hover:text-slate-900">
            Categories
          </Link>
          <form action={signOut}>
            <button type="submit" className="text-sm text-slate-600 hover:text-slate-900">
              Sign out
            </button>
          </form>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 pb-28">{children}</main>
    </>
  );
}
