import "server-only"
import { createClient } from "@supabase/supabase-js"

// Server-only client authenticated with the service_role key, which bypasses
// RLS and anon table grants. Never import this from client code or expose the
// key to the browser.
export function createServiceRoleClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  )
}
