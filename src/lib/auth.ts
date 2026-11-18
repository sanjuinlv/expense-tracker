import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Returns a Supabase client and the signed-in user's id, or redirects to /login.
 * Call this at the start of every page and Server Action that touches data.
 */
export async function requireUser() {
  // Supabase compares token expiry with Date.now(), and callers use "today".
  // With partialPrefetching, cookies() alone doesn't stop the App Shell
  // prerender, so explicitly defer the rest of this work to request time.
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) {
    redirect("/login");
  }
  return { supabase, userId, email: data.claims.email as string | undefined };
}
