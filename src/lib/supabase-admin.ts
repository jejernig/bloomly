/**
 * Supabase Admin Client
 * Service role client for CI/CD and server-side operations
 */

import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/supabase'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error('Missing Supabase service role environment variables')
}

/**
 * Admin client with service role key
 * Bypasses Row Level Security (RLS) - use with caution!
 * Only use for CI/CD operations and server-side admin tasks
 */
export const supabaseAdmin = createClient<Database>(
  supabaseUrl,
  supabaseServiceRoleKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
)

export type { Database } from '@/types/supabase'
