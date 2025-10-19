import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import type { Database } from '@/types/supabase'
import { getAPIUser } from '@/lib/auth-helpers'
import { SUBSCRIPTION_LIMITS } from '@/types'

interface UsageStatsData {
  aiGenerationsUsed: number
  projectsCreated: number
  instagramAccountsConnected: number
  monthYear: string
  limits: {
    aiGenerations: number
    projects: number
    instagramAccounts: number
  }
}

/**
 * GET /api/usage-stats - Get current usage statistics for authenticated user
 */
export async function GET(request: NextRequest) {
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
            // No-op for API routes
          },
        },
      }
    )

    // Get authenticated user with subscription tier
    const { user, error: authError } = await getAPIUser(request)
    if (authError || !user) {
      return NextResponse.json({ error: authError || 'Unauthorized' }, { status: 401 })
    }

    // Get subscription tier limits
    const tierKey = user.subscriptionTier as keyof typeof SUBSCRIPTION_LIMITS
    const limits = SUBSCRIPTION_LIMITS[tierKey]

    // Get current month and year for filtering
    const now = new Date()
    const currentMonth = now.getMonth() + 1 // JavaScript months are 0-indexed
    const currentYear = now.getFullYear()
    const monthYear = `${currentYear}-${String(currentMonth).padStart(2, '0')}`

    // Get AI generations count for current month
    const { count: aiGenerationsCount, error: aiError } = await supabase
      .from('ai_generations')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`)
      .lt('created_at', `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-01`)

    if (aiError) {
      console.error('Error fetching AI generations:', aiError)
    }

    // Get projects count (total, not monthly - projects don't expire)
    const { count: projectsCount, error: projectsError } = await supabase
      .from('projects')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)

    if (projectsError) {
      console.error('Error fetching projects:', projectsError)
    }

    // Get Instagram accounts count
    const { count: instagramCount, error: instagramError } = await supabase
      .from('instagram_accounts')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)

    if (instagramError) {
      console.error('Error fetching Instagram accounts:', instagramError)
    }

    const usageData: UsageStatsData = {
      aiGenerationsUsed: aiGenerationsCount || 0,
      projectsCreated: projectsCount || 0,
      instagramAccountsConnected: instagramCount || 0,
      monthYear,
      limits: {
        aiGenerations: limits.aiGenerationsPerMonth,
        projects: limits.projectsLimit,
        instagramAccounts: limits.instagramAccountsLimit,
      },
    }

    return NextResponse.json({
      success: true,
      data: usageData,
      message: 'Usage statistics retrieved successfully'
    })

  } catch (error) {
    console.error('Usage stats API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch usage statistics' },
      { status: 500 }
    )
  }
}
