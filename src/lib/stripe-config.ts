/**
 * Stripe Configuration and Pricing
 *
 * Centralized Stripe pricing configuration for Bloomly subscription tiers
 */

export interface PricingPlan {
  tier: 'free' | 'professional' | 'enterprise'
  name: string
  price: number
  priceId: string // Stripe Price ID
  interval: 'month' | 'year'
  features: string[]
  popular?: boolean
  cta: string
}

/**
 * Bloomly Subscription Plans
 *
 * NOTE: Stripe Price IDs must be created in Stripe Dashboard first
 * These are placeholder IDs - replace with actual Stripe Price IDs from your account
 */
export const PRICING_PLANS: PricingPlan[] = [
  {
    tier: 'free',
    name: 'Free',
    price: 0,
    priceId: '', // No price ID for free tier
    interval: 'month',
    cta: 'Current Plan',
    features: [
      '5 AI generations per month',
      '3 projects',
      '1 Instagram account',
      'Basic templates',
      'Community support',
    ],
  },
  {
    tier: 'professional',
    name: 'Professional',
    price: 29,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL || 'price_professional_placeholder',
    interval: 'month',
    popular: true,
    cta: 'Upgrade to Pro',
    features: [
      '100 AI generations per month',
      '50 projects',
      '3 Instagram accounts',
      'Premium templates',
      'Brand kits (3)',
      'Priority support',
      'Analytics dashboard',
    ],
  },
  {
    tier: 'enterprise',
    name: 'Enterprise',
    price: 99,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_ENTERPRISE || 'price_enterprise_placeholder',
    interval: 'month',
    cta: 'Go Enterprise',
    features: [
      'Unlimited AI generations',
      'Unlimited projects',
      'Unlimited Instagram accounts',
      'All templates',
      'Unlimited brand kits',
      'Team collaboration',
      'Advanced analytics',
      'API access',
      'Dedicated support',
    ],
  },
]

/**
 * Get pricing plan by tier
 */
export function getPlanByTier(tier: 'free' | 'professional' | 'enterprise'): PricingPlan | undefined {
  return PRICING_PLANS.find(plan => plan.tier === tier)
}

/**
 * Get upgradeable plans for current tier
 * (e.g., if user is on Free, show Professional and Enterprise)
 */
export function getUpgradeablePlans(currentTier: 'free' | 'professional' | 'enterprise'): PricingPlan[] {
  const tierOrder = ['free', 'professional', 'enterprise']
  const currentIndex = tierOrder.indexOf(currentTier)

  return PRICING_PLANS.filter((plan, index) => index > currentIndex)
}

/**
 * Check if tier is an upgrade from current tier
 */
export function isUpgrade(currentTier: 'free' | 'professional' | 'enterprise', targetTier: 'free' | 'professional' | 'enterprise'): boolean {
  const tierOrder = ['free', 'professional', 'enterprise']
  return tierOrder.indexOf(targetTier) > tierOrder.indexOf(currentTier)
}

/**
 * Check if tier is a downgrade from current tier
 */
export function isDowngrade(currentTier: 'free' | 'professional' | 'enterprise', targetTier: 'free' | 'professional' | 'enterprise'): boolean {
  const tierOrder = ['free', 'professional', 'enterprise']
  return tierOrder.indexOf(targetTier) < tierOrder.indexOf(currentTier)
}
