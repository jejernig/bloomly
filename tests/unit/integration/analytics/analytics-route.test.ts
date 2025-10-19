import { NextRequest } from 'next/server'
import { GET } from '@/app/api/analytics/route'
import { createServerClient } from '@supabase/ssr'
import { getAPIUser } from '@/lib/auth-helpers'

jest.mock('@supabase/ssr', () => ({
  createServerClient: jest.fn(),
}))

jest.mock('@/lib/auth-helpers', () => ({
  getAPIUser: jest.fn(),
}))

describe('Analytics API route SERF bindings', () => {
  const mockedCreateServerClient = createServerClient as unknown as jest.MockedFunction<typeof createServerClient>
  const mockedGetAPIUser = getAPIUser as unknown as jest.MockedFunction<typeof getAPIUser>

  beforeEach(() => {
    jest.resetAllMocks()
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://supabase.test'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key'

    mockedCreateServerClient.mockReturnValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            gte: () => ({
              order: () => Promise.resolve({ data: [], error: null }),
            }),
          }),
        }),
      }),
    })
  })

  it('enforces upgrade gate for Free tier (analytics-edge-upgrade-gate)', async () => {
    mockedGetAPIUser.mockResolvedValue({
      user: { id: 'user-1', user_metadata: { subscription_tier: 'free' } },
      error: null,
    })

    const request = new NextRequest('http://localhost/api/analytics?range=30d')
    const response = await GET(request)

    expect(response.status).toBe(403)
    const body = await response.json()
    expect(body.requiresUpgrade).toBe(true)
  })

  it('returns analytics payload for Professional tier (analytics-greenfield-pro-tier-insights)', async () => {
    mockedGetAPIUser.mockResolvedValue({
      user: { id: 'user-1', user_metadata: { subscription_tier: 'professional' } },
      error: null,
    })

    const request = new NextRequest('http://localhost/api/analytics?range=7d')
    const response = await GET(request)

    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.success).toBe(true)
    expect(body.data.period).toBe('7d')
  })
})
