import { Page } from '@playwright/test'

type Tier = 'free' | 'professional' | 'enterprise'

interface SeedAuthOptions {
  tier?: Tier
  email?: string
  features?: Record<string, unknown>
}

export async function seedAuthState(page: Page, options: SeedAuthOptions = {}): Promise<void> {
  const tier = options.tier ?? 'free'
  const email = options.email ?? `qa+${tier}@bloomly.io`

  await page.addInitScript(({ tier: injectedTier, email: injectedEmail, features }) => {
    const baseState = {
      state: {
        user: {
          id: 'test-user-id',
          email: injectedEmail,
          aud: 'authenticated' as const,
          role: 'authenticated' as const,
          email_confirmed_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        profile: {
          id: 'test-user-id',
          email: injectedEmail,
          full_name: 'QA Automation',
          subscription_tier: injectedTier,
          feature_flags: features ?? {},
        },
        instagramAccounts: [],
        isLoading: false,
        error: null,
      },
      version: 0,
    }

    window.localStorage.setItem('auth-storage', JSON.stringify(baseState))
  }, { tier, email, features: options.features ?? {} })
}

export {}
