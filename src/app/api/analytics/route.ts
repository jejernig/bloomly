import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import type { Database } from '@/types/supabase'
import { getAPIUser } from '@/lib/auth-helpers'

/**
 * GET /api/analytics - Fetch analytics data for the authenticated user
 *
 * Query parameters:
 * - range: '7d' | '30d' | '90d' | '1y' (default: '30d')
 *
 * Returns analytics data including:
 * - Total posts count
 * - Total engagement (likes + comments + shares)
 * - Average engagement rate
 * - Top performing posts (by engagement rate)
 * - Engagement trends (daily breakdown)
 * - Audience insights (follower growth, demographics)
 *
 * Requires Professional+ subscription tier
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

    // Get authenticated user
    const { user, error: authError } = await getAPIUser(request)
    if (authError || !user) {
      return NextResponse.json({ error: authError || 'Unauthorized' }, { status: 401 })
    }

    // Check subscription tier - Analytics requires Professional+ tier
    const subscriptionTier = (user as any).user_metadata?.subscription_tier || 'free'
    if (subscriptionTier === 'free') {
      return NextResponse.json(
        {
          error: 'Analytics requires Professional or Enterprise subscription',
          requiresUpgrade: true,
          currentTier: 'free',
          requiredTier: 'professional'
        },
        { status: 403 }
      )
    }

    // Get date range from query params
    const { searchParams } = new URL(request.url)
    const range = searchParams.get('range') || '30d'

    // Calculate date boundaries
    const now = new Date()
    const startDate = new Date(now)

    switch (range) {
      case '7d':
        startDate.setDate(now.getDate() - 7)
        break
      case '30d':
        startDate.setDate(now.getDate() - 30)
        break
      case '90d':
        startDate.setDate(now.getDate() - 90)
        break
      case '1y':
        startDate.setFullYear(now.getFullYear() - 1)
        break
      default:
        startDate.setDate(now.getDate() - 30)
    }

    // Fetch published posts with engagement data
    const { data: posts, error: postsError } = await supabase
      .from('published_posts')
      .select('*')
      .eq('user_id', user.id)
      .gte('published_at', startDate.toISOString())
      .order('published_at', { ascending: false })

    if (postsError) {
      console.error('Error fetching posts:', postsError)
      return NextResponse.json({ error: 'Failed to fetch analytics data' }, { status: 500 })
    }

    // Calculate metrics (using snake_case from database)
    const totalPosts = posts?.length || 0
    const totalLikes = posts?.reduce((sum, post: any) => sum + (post.engagement_data?.likes || 0), 0) || 0
    const totalComments = posts?.reduce((sum, post: any) => sum + (post.engagement_data?.comments || 0), 0) || 0
    const totalShares = posts?.reduce((sum, post: any) => sum + (post.engagement_data?.shares || 0), 0) || 0
    const totalEngagement = totalLikes + totalComments + totalShares
    const averageEngagementRate = totalPosts > 0
      ? (posts?.reduce((sum, post: any) => sum + (post.engagement_data?.engagement_rate || 0), 0) || 0) / totalPosts
      : 0

    // Transform database records to frontend types (snake_case to camelCase)
    const transformedPosts = posts?.map((post: any) => ({
      ...post,
      engagementData: post.engagement_data ? {
        likes: post.engagement_data.likes || 0,
        comments: post.engagement_data.comments || 0,
        shares: post.engagement_data.shares || 0,
        reach: post.engagement_data.reach || 0,
        impressions: post.engagement_data.impressions || 0,
        saves: post.engagement_data.saves || 0,
        profileVisits: post.engagement_data.profile_visits || 0,
        websiteClicks: post.engagement_data.website_clicks || 0,
        engagementRate: post.engagement_data.engagement_rate || 0,
        lastUpdated: post.engagement_data.last_updated || new Date().toISOString()
      } : undefined
    })) || []

    // Get top performing posts (top 5 by engagement rate)
    const topPerformingPosts = transformedPosts
      .sort((a, b) => (b.engagementData?.engagementRate || 0) - (a.engagementData?.engagementRate || 0))
      .slice(0, 5)

    // Calculate engagement trends (group by date, using snake_case from database)
    const engagementTrends = posts?.reduce((acc: any[], post: any) => {
      const date = new Date(post.published_at).toISOString().split('T')[0]
      const existing = acc.find(item => item.date === date)

      if (existing) {
        existing.likes += post.engagement_data?.likes || 0
        existing.comments += post.engagement_data?.comments || 0
        existing.shares += post.engagement_data?.shares || 0
        existing.reach += post.engagement_data?.reach || 0
      } else {
        acc.push({
          date,
          likes: post.engagement_data?.likes || 0,
          comments: post.engagement_data?.comments || 0,
          shares: post.engagement_data?.shares || 0,
          reach: post.engagement_data?.reach || 0
        })
      }

      return acc
    }, []).sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime()) || []

    // Fetch Instagram account insights
    const { data: instagramAccounts } = await supabase
      .from('instagram_accounts')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'connected')

    // Calculate follower growth (mock for now - would come from Instagram API)
    const totalFollowers = instagramAccounts?.reduce((sum, account: any) => {
      return sum + (account.followers_count || 0)
    }, 0) || 0

    // Return analytics data
    return NextResponse.json({
      success: true,
      data: {
        period: range,
        totalPosts,
        totalEngagement,
        averageEngagementRate: parseFloat(averageEngagementRate.toFixed(2)),
        topPerformingPosts,
        engagementTrends,
        audienceInsights: {
          totalFollowers,
          followerGrowth: 0, // TODO: Calculate from historical data
          demographics: {
            // TODO: Fetch from Instagram Graph API
            ageGroups: [],
            genderSplit: [],
            locations: []
          },
          activeHours: [] // TODO: Calculate from post engagement by time
        }
      }
    })

  } catch (error) {
    console.error('Analytics API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
