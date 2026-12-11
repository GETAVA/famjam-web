import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";

let client: SupabaseClient | null | undefined;

/**
 * A Supabase client with the secret key, for the few jobs that must reach past
 * one person's own data: sending notifications to the rest of a family, cleaning
 * up photo files, and deleting an account. Server only — never sent to browsers.
 * Returns null until SUPABASE_SECRET_KEY is set in Vercel.
 */
export function adminClient(): SupabaseClient | null {
  if (client !== undefined) return client;
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  client = SUPABASE_URL && key ? createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  return client;
}
