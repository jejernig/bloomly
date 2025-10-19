import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import AnalyticsPage from '@/app/analytics/page'
import { useAuthStore } from '@/stores/useAuthStore'
import { useRouter } from 'next/navigation'

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}))

jest.mock('@/stores/useAuthStore')

const mockedUseAuthStore = useAuthStore as unknown as jest.Mock
const mockedUseRouter = useRouter as unknown as jest.Mock

const mockAnalyticsPayload = {
  success: true,
  data: {
    period: '30d',
    totalPosts: 12,
    totalEngagement: 480,
    averageEngagementRate: 4.5,
    topPerformingPosts: [],
    engagementTrends: [],
    audienceInsights: {
      totalFollowers: 2100,
      followerGrowth: 0,
      demographics: { ageGroups: [], genderSplit: [], locations: [] },
      activeHours: [],
    },
  },
}

describe('AnalyticsPage component', () => {
  beforeEach(() => {
    mockedUseRouter.mockReturnValue({ push: jest.fn() })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('renders analytics dashboard for Professional tier (analytics-greenfield-pro-tier-insights)', async () => {
    mockedUseAuthStore.mockReturnValue({ user: { id: 'u-1' }, isLoading: false })

    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve(mockAnalyticsPayload),
    } as unknown as Response)

    render(<AnalyticsPage />)

    await waitFor(() => expect(fetchSpy).toHaveBeenCalled())
    expect(screen.getByRole('heading', { name: /analytics/i })).toBeInTheDocument()
    expect(screen.getByText(/total posts/i)).toBeInTheDocument()
  })

  it('shows upgrade gate for Free tier (analytics-edge-upgrade-gate)', async () => {
    mockedUseAuthStore.mockReturnValue({ user: { id: 'u-1' }, isLoading: false })

    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: false,
      status: 403,
      json: () => Promise.resolve({ requiresUpgrade: true }),
    } as unknown as Response)

    render(<AnalyticsPage />)

    await waitFor(() => {
      expect(screen.getByText(/unlock analytics/i)).toBeInTheDocument()
    })
    expect(screen.getByText(/upgrade your plan/i)).toBeInTheDocument()
  })
})
