/**
 * Role-Based Access Control (RBAC) Utilities
 * Handles subscription tier checks and feature access control
 */

import { SUBSCRIPTION_LIMITS, UsageLimits } from '@/types'

export type SubscriptionTier = 'free' | 'professional' | 'enterprise'

/**
 * Get usage limits for a subscription tier
 */
export function getLimitsForTier(tier: SubscriptionTier): UsageLimits {
  return SUBSCRIPTION_LIMITS[tier]
}

/**
 * Check if user has access to a specific feature
 */
export function hasFeatureAccess(
  tier: SubscriptionTier,
  feature: string
): boolean {
  const featureMap: Record<string, SubscriptionTier[]> = {
    // Basic features (all tiers)
    basic_projects: ['free', 'professional', 'enterprise'],
    canvas_editor: ['free', 'professional', 'enterprise'],
    templates_view: ['free', 'professional', 'enterprise'],
    instagram_publish: ['free', 'professional', 'enterprise'],

    // Professional+ features
    analytics: ['professional', 'enterprise'],
    brand_kits: ['professional', 'enterprise'],
    scheduling: ['professional', 'enterprise'],
    advanced_templates: ['professional', 'enterprise'],
    priority_support: ['professional', 'enterprise'],
    custom_fonts: ['professional', 'enterprise'],

    // Enterprise-only features
    team_collaboration: ['enterprise'],
    api_access: ['enterprise'],
    custom_branding: ['enterprise'],
    white_label: ['enterprise'],
    dedicated_support: ['enterprise'],
    unlimited_projects: ['enterprise'],
    unlimited_ai_generations: ['enterprise'],
    bulk_publish: ['enterprise'],
  }

  const allowedTiers = featureMap[feature]
  return allowedTiers ? allowedTiers.includes(tier) : false
}

/**
 * Check if user can perform an action based on current usage
 */
export function canPerformAction(
  tier: SubscriptionTier,
  action: 'create_project' | 'ai_generation' | 'connect_instagram',
  currentUsage: {
    projectsCount?: number
    aiGenerationsThisMonth?: number
    instagramAccountsCount?: number
  }
): { allowed: boolean; reason?: string; limit?: number } {
  const limits = getLimitsForTier(tier)

  switch (action) {
    case 'create_project': {
      const { projectsCount = 0 } = currentUsage
      const limit = limits.projectsLimit

      if (limit === -1) {
        return { allowed: true } // Unlimited
      }

      if (projectsCount >= limit) {
        return {
          allowed: false,
          reason: `Project limit reached (${limit} projects)`,
          limit,
        }
      }

      return { allowed: true, limit }
    }

    case 'ai_generation': {
      const { aiGenerationsThisMonth = 0 } = currentUsage
      const limit = limits.aiGenerationsPerMonth

      if (limit === -1) {
        return { allowed: true } // Unlimited
      }

      if (aiGenerationsThisMonth >= limit) {
        return {
          allowed: false,
          reason: `AI generation limit reached (${limit}/month)`,
          limit,
        }
      }

      return { allowed: true, limit }
    }

    case 'connect_instagram': {
      const { instagramAccountsCount = 0 } = currentUsage
      const limit = limits.instagramAccountsLimit

      if (limit === -1) {
        return { allowed: true } // Unlimited
      }

      if (instagramAccountsCount >= limit) {
        return {
          allowed: false,
          reason: `Instagram account limit reached (${limit} accounts)`,
          limit,
        }
      }

      return { allowed: true, limit }
    }

    default:
      return { allowed: false, reason: 'Unknown action' }
  }
}

/**
 * Get upgrade suggestion for denied action
 */
export function getUpgradeSuggestion(
  currentTier: SubscriptionTier,
  feature: string
): { shouldUpgrade: boolean; targetTier?: SubscriptionTier; message?: string } {
  // Enterprise users can't upgrade
  if (currentTier === 'enterprise') {
    return { shouldUpgrade: false }
  }

  // Professional features
  const professionalFeatures = [
    'analytics',
    'brand_kits',
    'scheduling',
    'advanced_templates',
    'priority_support',
  ]

  if (professionalFeatures.includes(feature) && currentTier === 'free') {
    return {
      shouldUpgrade: true,
      targetTier: 'professional',
      message: 'Upgrade to Professional to access this feature',
    }
  }

  // Enterprise features
  const enterpriseFeatures = [
    'team_collaboration',
    'api_access',
    'custom_branding',
    'white_label',
    'unlimited_projects',
    'unlimited_ai_generations',
  ]

  if (enterpriseFeatures.includes(feature)) {
    const targetTier: SubscriptionTier =
      currentTier === 'free' ? 'professional' : 'enterprise'
    return {
      shouldUpgrade: true,
      targetTier,
      message: `Upgrade to ${targetTier === 'professional' ? 'Professional' : 'Enterprise'} to access this feature`,
    }
  }

  return { shouldUpgrade: false }
}

/**
 * Format tier name for display
 */
export function formatTierName(tier: SubscriptionTier): string {
  const names: Record<SubscriptionTier, string> = {
    free: 'Free',
    professional: 'Professional',
    enterprise: 'Enterprise',
  }
  return names[tier]
}

/**
 * Get tier badge color
 */
export function getTierBadgeColor(tier: SubscriptionTier): string {
  const colors: Record<SubscriptionTier, string> = {
    free: 'bg-gray-100 text-gray-800',
    professional: 'bg-blue-100 text-blue-800',
    enterprise: 'bg-purple-100 text-purple-800',
  }
  return colors[tier]
}
