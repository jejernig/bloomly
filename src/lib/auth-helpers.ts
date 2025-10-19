/**
 * Server-Side Authentication Helpers
 * For use in Server Components, Server Actions, and API Routes
 */

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'
import type { Database } from '@/types/supabase'
import type { SubscriptionTier } from './rbac'

export interface AuthenticatedUser {
  id: string
  email: string
  fullName?: string | null
  subscriptionTier: SubscriptionTier
  createdAt: string
}

/**
 * Get authenticated user session (Server Component)
 * Returns null if not authenticated
 */
export async function getServerSession() {
  const cookieStore = await cookies()

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    }
  )

  const {
    data: { session },
  } = await supabase.auth.getSession()

  return session
}

/**
 * Get authenticated user with profile (Server Component)
 * Returns user with subscription tier from database
 */
export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const session = await getServerSession()

  if (!session) {
    return null
  }

  const cookieStore = await cookies()

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Ignore errors from Server Components
          }
        },
      },
    }
  )

  // Fetch user profile from database
  const { data: profile, error } = await supabase
    .from('users')
    .select('id, email, full_name, subscription_tier, created_at')
    .eq('id', session.user.id)
    .single() as { data: Database['public']['Tables']['users']['Row'] | null; error: any }

  if (error || !profile) {
    console.error('Failed to fetch user profile:', error)
    return null
  }

  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.full_name,
    subscriptionTier: (profile.subscription_tier as SubscriptionTier) || 'free',
    createdAt: profile.created_at,
  }
}

/**
 * Require authentication (Server Component)
 * Redirects to sign-in if not authenticated
 */
export async function requireAuth(): Promise<AuthenticatedUser> {
  const user = await getAuthenticatedUser()

  if (!user) {
    redirect('/auth/signin')
  }

  return user
}

/**
 * Require specific tier (Server Component)
 * Redirects to upgrade page if insufficient tier
 */
export async function requireTier(
  minimumTier: SubscriptionTier
): Promise<AuthenticatedUser> {
  const user = await requireAuth()

  const tierHierarchy: Record<SubscriptionTier, number> = {
    free: 1,
    professional: 2,
    enterprise: 3,
  }

  if (tierHierarchy[user.subscriptionTier] < tierHierarchy[minimumTier]) {
    redirect(`/settings/billing?upgrade=${minimumTier}`)
  }

  return user
}

/**
 * Get authenticated user for API routes
 */
export async function getAPIUser(request: NextRequest): Promise<{
  user: AuthenticatedUser | null
  error: string | null
}> {
  try {
    const supabase = createServerClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll() {
            // No-op for API routes - we only need to read cookies
          },
        },
      }
    )

    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession()

    if (authError || !session) {
      return {
        user: null,
        error: 'Unauthorized',
      }
    }

    // Fetch user profile
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('id, email, full_name, subscription_tier, created_at')
      .eq('id', session.user.id)
      .single() as { data: Database['public']['Tables']['users']['Row'] | null; error: any }

    if (profileError || !profile) {
      console.error('Failed to fetch user profile:', profileError)
      return {
        user: null,
        error: 'Failed to fetch user profile',
      }
    }

    return {
      user: {
        id: profile.id,
        email: profile.email,
        fullName: profile.full_name,
        subscriptionTier: (profile.subscription_tier as SubscriptionTier) || 'free',
        createdAt: profile.created_at,
      },
      error: null,
    }
  } catch (error) {
    console.error('getAPIUser error:', error)
    return {
      user: null,
      error: 'Internal server error',
    }
  }
}

/**
 * Get user usage stats for RBAC checks
 */
export async function getUserUsage(userId: string) {
  const cookieStore = await cookies()

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Ignore errors from Server Components
          }
        },
      },
    }
  )

  // Get current month's usage
  const currentMonth = new Date().toISOString().slice(0, 7) // YYYY-MM

  const [projectsCount, aiGenerations, instagramAccounts] = await Promise.all([
    // Count projects
    supabase
      .from('projects')
      .select('id', { count: 'exact', head: true })
      .eq('userId', userId),

    // Count AI generations this month
    supabase
      .from('ai_generations')
      .select('id', { count: 'exact', head: true })
      .eq('userId', userId)
      .gte('created_at', `${currentMonth}-01`),

    // Count Instagram accounts
    supabase
      .from('instagram_accounts')
      .select('id', { count: 'exact', head: true })
      .eq('userId', userId)
      .eq('isActive', true),
  ])

  return {
    projectsCount: projectsCount.count || 0,
    aiGenerationsThisMonth: aiGenerations.count || 0,
    instagramAccountsCount: instagramAccounts.count || 0,
  }
}
