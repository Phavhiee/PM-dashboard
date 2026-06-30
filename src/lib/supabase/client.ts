// src/lib/supabase/client.ts
// Browser-side Supabase client — safe to use in Client Components.
// Uses the anon key; RLS enforces all access rules.

import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@/types/database'

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
