import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { createClient } from '@supabase/supabase-js'

/**
 * Stripe Webhook Handler
 *
 * Processes Stripe events for subscription lifecycle management
 *
 * Events handled:
 * - checkout.session.completed: New subscription created
 * - customer.subscription.updated: Subscription changed
 * - customer.subscription.deleted: Subscription canceled
 * - invoice.payment_succeeded: Payment successful
 * - invoice.payment_failed: Payment failed
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.text()
    const signature = headers().get('stripe-signature')

    if (!signature) {
      return NextResponse.json(
        { error: 'Missing stripe-signature header' },
        { status: 400 }
      )
    }

    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY

    if (!webhookSecret || !stripeSecretKey) {
      console.error('Stripe webhook secret or API key not configured')
      return NextResponse.json(
        { error: 'Webhook not configured' },
        { status: 500 }
      )
    }

    // Verify webhook signature
    const stripe = require('stripe')(stripeSecretKey)
    let event

    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
    } catch (err: any) {
      console.error('Webhook signature verification failed:', err.message)
      return NextResponse.json(
        { error: `Webhook Error: ${err.message}` },
        { status: 400 }
      )
    }

    // Initialize Supabase admin client
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // Handle the event
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object
        const userId = session.metadata?.user_id || session.client_reference_id
        const tier = session.metadata?.tier

        if (!userId || !tier) {
          console.error('Missing user_id or tier in checkout session metadata')
          break
        }

        // Update user's subscription tier
        const { error: updateError } = await supabase
          .from('users')
          .update({
            subscription_tier: tier,
            updated_at: new Date().toISOString(),
          })
          .eq('id', userId)

        if (updateError) {
          console.error('Failed to update user subscription tier:', updateError)
        } else {
          console.log(`✅ User ${userId} upgraded to ${tier}`)
        }

        // Create subscription record
        const { error: subscriptionError } = await supabase
          .from('subscriptions')
          .upsert({
            user_id: userId,
            tier: tier,
            status: 'active',
            stripe_subscription_id: session.subscription,
            stripe_customer_id: session.customer,
            current_period_start: new Date().toISOString(),
            current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
            cancel_at_period_end: false,
          })

        if (subscriptionError) {
          console.error('Failed to create subscription record:', subscriptionError)
        }

        break
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object
        const userId = subscription.metadata?.user_id

        if (!userId) {
          console.error('Missing user_id in subscription metadata')
          break
        }

        // Update subscription record
        const { error: updateError } = await supabase
          .from('subscriptions')
          .update({
            status: subscription.status,
            current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
            current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
            cancel_at_period_end: subscription.cancel_at_period_end,
          })
          .eq('user_id', userId)
          .eq('stripe_subscription_id', subscription.id)

        if (updateError) {
          console.error('Failed to update subscription:', updateError)
        } else {
          console.log(`✅ Subscription updated for user ${userId}`)
        }

        break
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object
        const userId = subscription.metadata?.user_id

        if (!userId) {
          console.error('Missing user_id in subscription metadata')
          break
        }

        // Downgrade user to free tier
        const { error: downgradeError } = await supabase
          .from('users')
          .update({
            subscription_tier: 'free',
            updated_at: new Date().toISOString(),
          })
          .eq('id', userId)

        if (downgradeError) {
          console.error('Failed to downgrade user:', downgradeError)
        }

        // Update subscription status
        const { error: updateError } = await supabase
          .from('subscriptions')
          .update({
            status: 'canceled',
          })
          .eq('user_id', userId)
          .eq('stripe_subscription_id', subscription.id)

        if (updateError) {
          console.error('Failed to update subscription status:', updateError)
        } else {
          console.log(`✅ User ${userId} downgraded to free`)
        }

        break
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object
        console.log(`✅ Payment succeeded for subscription ${invoice.subscription}`)
        break
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object
        const subscription = invoice.subscription

        // Mark subscription as past_due
        if (subscription) {
          const { error } = await supabase
            .from('subscriptions')
            .update({
              status: 'past_due',
            })
            .eq('stripe_subscription_id', subscription)

          if (error) {
            console.error('Failed to mark subscription as past_due:', error)
          }
        }

        console.warn(`⚠️ Payment failed for subscription ${subscription}`)
        break
      }

      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error: any) {
    console.error('Webhook handler error:', error)
    return NextResponse.json(
      { error: error.message || 'Webhook processing failed' },
      { status: 500 }
    )
  }
}
