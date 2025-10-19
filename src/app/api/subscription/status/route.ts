import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'

/**
 * Subscription Status Route
 *
 * Returns current subscription details including cancellation status
 * and billing period information.
 *
 * @returns Subscription status data
 */
export async function GET(request: NextRequest) {
  try {
    // Initialize Supabase client with cookies
    const cookieStore = cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value
          },
        },
      }
    )

    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Get user's subscription
    const { data: subscription, error: subscriptionError } = await supabase
      .from('subscriptions')
      .select('status, current_period_start, current_period_end, cancel_at_period_end, tier')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single()

    if (subscriptionError || !subscription) {
      // No active subscription (free user or canceled)
      return NextResponse.json({
        status: 'none',
        cancel_at_period_end: false,
        current_period_end: null,
        current_period_start: null,
        tier: 'free',
      })
    }

    return NextResponse.json({
      status: subscription.status,
      cancel_at_period_end: subscription.cancel_at_period_end,
      current_period_end: subscription.current_period_end,
      current_period_start: subscription.current_period_start,
      tier: subscription.tier,
    })
  } catch (error: any) {
    console.error('Subscription status fetch error:', error)

    return NextResponse.json(
      { error: error.message || 'Failed to fetch subscription status' },
      { status: 500 }
    )
  }
}
