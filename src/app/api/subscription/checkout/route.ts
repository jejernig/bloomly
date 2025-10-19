import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { getPlanByTier, isUpgrade } from '@/lib/stripe-config'

/**
 * Create Stripe Checkout Session
 *
 * Initiates a Stripe checkout session for subscription upgrade
 *
 * @body { tier: 'professional' | 'enterprise' }
 * @returns { checkoutUrl: string } - Stripe checkout URL
 */
export async function POST(request: NextRequest) {
  try {
    const { tier } = await request.json()

    if (!tier || !['professional', 'enterprise'].includes(tier)) {
      return NextResponse.json(
        { error: 'Invalid subscription tier' },
        { status: 400 }
      )
    }

    // Initialize Supabase client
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

    // Get user's current subscription tier
    const { data: userProfile } = await supabase
      .from('users')
      .select('subscription_tier, email, full_name')
      .eq('id', user.id)
      .single()

    const currentTier = userProfile?.subscription_tier || 'free'

    // Validate this is an upgrade
    if (!isUpgrade(currentTier, tier)) {
      return NextResponse.json(
        { error: 'Can only upgrade to higher tiers. Use cancellation for downgrades.' },
        { status: 400 }
      )
    }

    // Get plan details
    const plan = getPlanByTier(tier)

    if (!plan || !plan.priceId) {
      return NextResponse.json(
        { error: 'Invalid pricing plan configuration' },
        { status: 500 }
      )
    }

    // Create Stripe checkout session
    // Note: Using Stripe API directly since Stripe MCP doesn't have checkout session creation
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY

    if (!stripeSecretKey) {
      return NextResponse.json(
        { error: 'Stripe not configured' },
        { status: 500 }
      )
    }

    const stripe = require('stripe')(stripeSecretKey)

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: plan.priceId,
          quantity: 1,
        },
      ],
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/settings?tab=billing&success=subscription_upgraded`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/settings?tab=billing&canceled=true`,
      customer_email: userProfile?.email || user.email,
      client_reference_id: user.id, // Link to our user
      metadata: {
        user_id: user.id,
        tier: tier,
        upgrading_from: currentTier,
      },
      subscription_data: {
        metadata: {
          user_id: user.id,
          tier: tier,
        },
      },
    })

    return NextResponse.json({
      success: true,
      checkoutUrl: session.url,
      sessionId: session.id,
    })
  } catch (error: any) {
    console.error('Checkout session creation error:', error)

    return NextResponse.json(
      { error: error.message || 'Failed to create checkout session' },
      { status: 500 }
    )
  }
}
