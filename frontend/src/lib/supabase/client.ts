import { createBrowserClient } from "@supabase/ssr";

/**
 * Creates a Supabase client for use in Client Components. Server-side
 * clients (for Server Components/Route Handlers) can be added alongside
 * this once there's a page that actually needs server-verified sessions.
 */
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing Supabase env vars: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set.",
    );
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
