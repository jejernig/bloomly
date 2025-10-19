import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import type { Database } from '@/types/supabase'
import { getAPIUser } from '@/lib/auth-helpers'
import { SUBSCRIPTION_LIMITS } from '@/types'

interface DashboardStats {
  postsCreated: {
    value: number
    change: number
  }
  engagementRate: {
    value: number
    change: number
  }
  followers: {
    value: number
    change: number
  }
  aiGenerations: {
    used: number
    total: number
  }
}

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

    // Get authenticated user
    const { user, error: authError } = await getAPIUser(request)
    if (authError || !user) {
      return NextResponse.json({ error: authError || 'Unauthorized' }, { status: 401 })
    }

    // Get subscription tier limits for AI generations
    const tierKey = user.subscriptionTier as keyof typeof SUBSCRIPTION_LIMITS
    const limits = SUBSCRIPTION_LIMITS[tierKey]

    // Calculate date ranges for current and previous periods
    const now = new Date()
    const currentMonth = now.getMonth() + 1
    const currentYear = now.getFullYear()
    const previousMonth = currentMonth === 1 ? 12 : currentMonth - 1
    const previousYear = currentMonth === 1 ? currentYear - 1 : currentYear

    // Get projects count (posts created) - current month
    const { count: currentProjects, error: projectsError } = await supabase
      .from('projects')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`)

    if (projectsError) console.error('Error fetching current projects:', projectsError)

    // Get projects count - previous month for comparison
    const { count: previousProjects } = await supabase
      .from('projects')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', `${previousYear}-${String(previousMonth).padStart(2, '0')}-01`)
      .lt('created_at', `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`)

    // Calculate posts created change percentage
    const postsValue = currentProjects || 0
    const postsChange = previousProjects && previousProjects > 0
      ? Math.round(((postsValue - previousProjects) / previousProjects) * 100)
      : 0

    // Get Instagram engagement data from published_posts
    const { data: currentPosts } = await supabase
      .from('published_posts')
      .select('likes_count, comments_count, impressions_count')
      .eq('user_id', user.id)
      .gte('published_at', `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`) as any

    // Calculate engagement rate (likes + comments) / impressions
    let engagementValue = 0
    if (currentPosts && currentPosts.length > 0) {
      const totalLikes = currentPosts.reduce((sum: number, post: any) => sum + (post.likes_count || 0), 0)
      const totalComments = currentPosts.reduce((sum: number, post: any) => sum + (post.comments_count || 0), 0)
      const totalImpressions = currentPosts.reduce((sum: number, post: any) => sum + (post.impressions_count || 0), 0)

      if (totalImpressions > 0) {
        engagementValue = ((totalLikes + totalComments) / totalImpressions) * 100
      }
    }

    // Get previous month engagement for comparison
    const { data: previousPosts } = await supabase
      .from('published_posts')
      .select('likes_count, comments_count, impressions_count')
      .eq('user_id', user.id)
      .gte('published_at', `${previousYear}-${String(previousMonth).padStart(2, '0')}-01`)
      .lt('published_at', `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`) as any

    let previousEngagement = 0
    if (previousPosts && previousPosts.length > 0) {
      const totalLikes = previousPosts.reduce((sum: number, post: any) => sum + (post.likes_count || 0), 0)
      const totalComments = previousPosts.reduce((sum: number, post: any) => sum + (post.comments_count || 0), 0)
      const totalImpressions = previousPosts.reduce((sum: number, post: any) => sum + (post.impressions_count || 0), 0)

      if (totalImpressions > 0) {
        previousEngagement = ((totalLikes + totalComments) / totalImpressions) * 100
      }
    }

    const engagementChange = previousEngagement > 0
      ? Math.round(((engagementValue - previousEngagement) / previousEngagement) * 100)
      : 0

    // Get Instagram followers count from instagram_accounts
    const { data: instagramAccounts } = await supabase
      .from('instagram_accounts')
      .select('followers_count')
      .eq('user_id', user.id)
      .single() as any

    const followersValue = instagramAccounts?.followers_count || 0
    // For followers change, we would need historical data - for now assume 0% change
    const followersChange = 0

    // Get AI generations used this month
    const { count: aiGenerationsUsed } = await supabase
      .from('ai_generations')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`)

    const dashboardData: DashboardStats = {
      postsCreated: {
        value: postsValue,
        change: postsChange
      },
      engagementRate: {
        value: parseFloat(engagementValue.toFixed(1)),
        change: engagementChange
      },
      followers: {
        value: followersValue,
        change: followersChange
      },
      aiGenerations: {
        used: aiGenerationsUsed || 0,
        total: limits.aiGenerationsPerMonth
      }
    }

    return NextResponse.json({
      success: true,
      data: dashboardData,
      message: 'Dashboard statistics retrieved successfully'
    })
  } catch (error) {
    console.error('Dashboard stats API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch dashboard statistics' },
      { status: 500 }
    )
  }
}