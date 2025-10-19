import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'

/**
 * Cancel Subscription Route
 *
 * Cancels user's active subscription at the end of the billing period.
 * User retains access until current period ends.
 *
 * @returns Success confirmation with cancellation details
 */
export async function POST(request: NextRequest) {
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

    // Get user's active subscription
    const { data: subscription, error: subscriptionError } = await supabase
      .from('subscriptions')
      .select('id, stripe_subscription_id, status, current_period_end, cancel_at_period_end')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single()

    if (subscriptionError || !subscription) {
      return NextResponse.json(
        { error: 'No active subscription found' },
        { status: 404 }
      )
    }

    // Check if already scheduled for cancellation
    if (subscription.cancel_at_period_end) {
      return NextResponse.json(
        {
          error: 'Subscription is already scheduled for cancellation',
          cancelAt: subscription.current_period_end
        },
        { status: 400 }
      )
    }

    // Cancel subscription in Stripe (at period end)
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY

    if (!stripeSecretKey) {
      return NextResponse.json(
        { error: 'Stripe not configured' },
        { status: 500 }
      )
    }

    const stripe = require('stripe')(stripeSecretKey)

    const updatedSubscription = await stripe.subscriptions.update(
      subscription.stripe_subscription_id,
      {
        cancel_at_period_end: true,
      }
    )

    // Update subscription in database
    const { error: updateError } = await supabase
      .from('subscriptions')
      .update({
        cancel_at_period_end: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', subscription.id)

    if (updateError) {
      console.error('Failed to update subscription in database:', updateError)
      throw new Error('Failed to update subscription status')
    }

    return NextResponse.json({
      success: true,
      message: 'Subscription canceled successfully',
      cancelAt: subscription.current_period_end,
      accessUntil: new Date(subscription.current_period_end).toLocaleDateString(),
    })
  } catch (error: any) {
    console.error('Subscription cancellation error:', error)

    return NextResponse.json(
      { error: error.message || 'Failed to cancel subscription' },
      { status: 500 }
    )
  }
}
