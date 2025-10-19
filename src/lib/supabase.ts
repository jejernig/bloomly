import { createBrowserClient } from '@supabase/ssr'
import { Database } from '@/types/supabase'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

// Create client-side Supabase client that uses cookies for session management
// This ensures sessions are accessible to both client and server components
export const supabase = createBrowserClient<Database>(supabaseUrl, supabaseAnonKey)

// Export types for convenience
export type { Database } from '@/types/supabase'