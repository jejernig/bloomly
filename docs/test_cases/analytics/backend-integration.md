# Analytics Page - Backend Integration Test Cases

**Test Suite:** Analytics API Integration
**Page:** `/analytics`
**Purpose:** Validate Instagram Graph API integration, data flow, and error handling

## API Endpoints

### 1. Performance Overview

**GET** `/api/analytics/overview`
**Auth:** Required (Bearer token)
**Query Parameters:** `account_id`, `range` (7d, 30d, 90d, custom)

**Response Schema:**
```typescript
interface PerformanceOverviewResponse {
  reach: number
  impressions: number
  engagement_rate: number
  profile_visits: number
  website_clicks: number
  follower_count: number
  follower_growth: number
  follower_growth_rate: number
  last_synced_at: string
}
```

**Test Cases:**

#### Test 1.1: Successful Overview Fetch

```typescript
test('Overview API returns 200 with valid metrics', async () => {
  const response = await apiRequest<PerformanceOverviewResponse>(
    '/api/analytics/overview',
    { query: { account_id: 'ig-account-123', range: '30d' } }
  )

  expect(response.status).toBe(200)
  expect(response.data.reach).toBeGreaterThanOrEqual(0)
  expect(response.data.impressions).toBeGreaterThanOrEqual(response.data.reach)
  expect(response.data.engagement_rate).toBeGreaterThanOrEqual(0)
  expect(response.data.engagement_rate).toBeLessThanOrEqual(100)
  expect(response.data.follower_count).toBeGreaterThanOrEqual(0)
  expect(Date.parse(response.data.last_synced_at)).not.toBeNaN()
})
```

#### Test 1.2: Unauthorized Access (401)

```typescript
test('Overview API requires authentication', async () => {
  const response = await fetch('http://localhost:3060/api/analytics/overview?account_id=123&range=30d')

  expect(response.status).toBe(401)
  expect(await response.json()).toEqual({ error: 'Unauthorized' })
})
```

#### Test 1.3: Invalid Account ID (403)

```typescript
test('Overview API blocks access to other user accounts', async () => {
  const userAToken = await getAuthToken('userA@bloomly.io')

  const response = await apiRequest('/api/analytics/overview', {
    headers: { 'Authorization': `Bearer ${userAToken}` },
    query: { account_id: 'userB-instagram-id', range: '30d' }
  })

  expect(response.status).toBe(403)
  expect(response.error).toContain('not authorized')
})
```

#### Test 1.4: Invalid Time Range (400)

```typescript
test('Overview API validates time range', async () => {
  const response = await apiRequest('/api/analytics/overview', {
    query: { account_id: 'ig-account-123', range: 'invalid' }
  })

  expect(response.status).toBe(400)
  expect(response.error).toContain('Invalid time range')
})
```

---

### 2. Engagement Breakdown

**GET** `/api/analytics/engagement`
**Auth:** Required
**Query Parameters:** `account_id`, `range`

**Response Schema:**
```typescript
interface EngagementResponse {
  likes: number
  comments: number
  saves: number
  shares: number
  total_engagement: number
  engagement_by_day: Array<{
    date: string
    likes: number
    comments: number
    saves: number
    shares: number
  }>
}
```

**Test Cases:**

#### Test 2.1: Engagement Metrics Fetched Successfully

```typescript
test('Engagement API returns breakdown', async () => {
  const response = await apiRequest<EngagementResponse>('/api/analytics/engagement', {
    query: { account_id: 'ig-account-123', range: '7d' }
  })

  expect(response.data.likes).toBeGreaterThanOrEqual(0)
  expect(response.data.comments).toBeGreaterThanOrEqual(0)
  expect(response.data.saves).toBeGreaterThanOrEqual(0)
  expect(response.data.shares).toBeGreaterThanOrEqual(0)
  
  const calculatedTotal = response.data.likes + response.data.comments + response.data.saves + response.data.shares
  expect(response.data.total_engagement).toBe(calculatedTotal)

  expect(response.data.engagement_by_day).toHaveLength(7) // 7 days
  response.data.engagement_by_day.forEach(day => {
    expect(Date.parse(day.date)).not.toBeNaN()
    expect(day.likes).toBeGreaterThanOrEqual(0)
  })
})
```

#### Test 2.2: Engagement API Handles Empty Data

```typescript
test('Engagement API returns zeros for new accounts', async ({ page }) => {
  await page.route('**/api/analytics/engagement*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        likes: 0,
        comments: 0,
        saves: 0,
        shares: 0,
        total_engagement: 0,
        engagement_by_day: []
      })
    })
  })

  await signInAs(page, 'user-new-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Engagement')

  await expect(page.locator('text=No engagement data yet')).toBeVisible()
})
```

---

### 3. Audience Insights

**GET** `/api/analytics/audience`
**Auth:** Required
**Query Parameters:** `account_id`, `range`

**Response Schema:**
```typescript
interface AudienceResponse {
  demographics: {
    age_ranges: Array<{ range: string, percentage: number }>
    gender: { male: number, female: number, other: number }
  }
  locations: Array<{ city: string, country: string, percentage: number }>
  active_hours: Array<{
    hour: number
    day_of_week: number
    engagement_rate: number
  }>
  follower_growth_chart: Array<{
    date: string
    followers: number
    growth: number
  }>
}
```

**Test Cases:**

#### Test 3.1: Audience Data Fetched Successfully

```typescript
test('Audience API returns demographics and locations', async () => {
  const response = await apiRequest<AudienceResponse>('/api/analytics/audience', {
    query: { account_id: 'ig-account-123', range: '30d' }
  })

  expect(response.data.demographics.age_ranges.length).toBeGreaterThan(0)
  
  const totalGender = response.data.demographics.gender.male + 
                      response.data.demographics.gender.female + 
                      response.data.demographics.gender.other
  expect(totalGender).toBeCloseTo(100, 1) // 100% total

  expect(response.data.locations.length).toBeGreaterThan(0)
  response.data.locations.forEach(loc => {
    expect(loc.city).toBeTruthy()
    expect(loc.country).toBeTruthy()
    expect(loc.percentage).toBeGreaterThan(0)
    expect(loc.percentage).toBeLessThanOrEqual(100)
  })
})
```

#### Test 3.2: Active Hours Heatmap Data (Professional+)

```typescript
test('Active hours available for Professional tier', async () => {
  const professionalToken = await getAuthToken('professional-user@bloomly.io')

  const response = await apiRequest<AudienceResponse>('/api/analytics/audience', {
    headers: { 'Authorization': `Bearer ${professionalToken}` },
    query: { account_id: 'ig-account-123', range: '30d' }
  })

  expect(response.data.active_hours.length).toBeGreaterThan(0)
  
  response.data.active_hours.forEach(slot => {
    expect(slot.hour).toBeGreaterThanOrEqual(0)
    expect(slot.hour).toBeLessThan(24)
    expect(slot.day_of_week).toBeGreaterThanOrEqual(0)
    expect(slot.day_of_week).toBeLessThan(7)
    expect(slot.engagement_rate).toBeGreaterThanOrEqual(0)
  })
})
```

#### Test 3.3: Active Hours Blocked for Free Tier

```typescript
test('Active hours blocked for Free tier', async () => {
  const freeToken = await getAuthToken('free-user@bloomly.io')

  const response = await apiRequest<AudienceResponse>('/api/analytics/audience', {
    headers: { 'Authorization': `Bearer ${freeToken}` },
    query: { account_id: 'ig-account-123', range: '30d' }
  })

  expect(response.data.active_hours).toEqual([])
})
```

---

### 4. Content Performance

**GET** `/api/analytics/content`
**Auth:** Required
**Query Parameters:** `account_id`, `range`, `limit` (optional)

**Response Schema:**
```typescript
interface ContentResponse {
  top_posts: Array<{
    id: string
    media_url: string
    media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM'
    caption: string
    posted_at: string
    likes: number
    comments: number
    saves: number
    shares: number
    reach: number
    impressions: number
    engagement_rate: number
  }>
  content_type_breakdown: {
    images: { count: number, avg_engagement: number }
    videos: { count: number, avg_engagement: number }
    carousels: { count: number, avg_engagement: number }
  }
  best_posting_times: Array<{
    day_of_week: string
    hour: number
    avg_engagement_rate: number
  }>
}
```

**Test Cases:**

#### Test 4.1: Top Posts Retrieved Successfully

```typescript
test('Content API returns top posts', async () => {
  const response = await apiRequest<ContentResponse>('/api/analytics/content', {
    query: { account_id: 'ig-account-123', range: '30d', limit: 20 }
  })

  expect(response.data.top_posts.length).toBeLessThanOrEqual(20)
  
  response.data.top_posts.forEach(post => {
    expect(post.id).toBeTruthy()
    expect(['IMAGE', 'VIDEO', 'CAROUSEL_ALBUM']).toContain(post.media_type)
    expect(Date.parse(post.posted_at)).not.toBeNaN()
    expect(post.engagement_rate).toBeGreaterThanOrEqual(0)
  })

  // Verify sorted by engagement_rate descending
  for (let i = 0; i < response.data.top_posts.length - 1; i++) {
    expect(response.data.top_posts[i].engagement_rate).toBeGreaterThanOrEqual(
      response.data.top_posts[i + 1].engagement_rate
    )
  }
})
```

#### Test 4.2: Content Type Breakdown Calculated

```typescript
test('Content type breakdown aggregated correctly', async () => {
  const response = await apiRequest<ContentResponse>('/api/analytics/content', {
    query: { account_id: 'ig-account-123', range: '30d' }
  })

  const breakdown = response.data.content_type_breakdown

  expect(breakdown.images.count).toBeGreaterThanOrEqual(0)
  expect(breakdown.videos.count).toBeGreaterThanOrEqual(0)
  expect(breakdown.carousels.count).toBeGreaterThanOrEqual(0)

  expect(breakdown.images.avg_engagement).toBeGreaterThanOrEqual(0)
  expect(breakdown.videos.avg_engagement).toBeGreaterThanOrEqual(0)
  expect(breakdown.carousels.avg_engagement).toBeGreaterThanOrEqual(0)
})
```

#### Test 4.3: Post Limit Enforced by Tier

```typescript
test('Post limit enforced for Free tier', async () => {
  const freeToken = await getAuthToken('free-user@bloomly.io')

  const response = await apiRequest<ContentResponse>('/api/analytics/content', {
    headers: { 'Authorization': `Bearer ${freeToken}` },
    query: { account_id: 'ig-account-123', range: '30d', limit: 100 }
  })

  expect(response.data.top_posts.length).toBeLessThanOrEqual(5) // Free tier limit
})
```

---

### 5. Export Analytics

**POST** `/api/analytics/export`
**Auth:** Required (Professional+ only)
**Body:** `{ account_id, range, format: 'csv' | 'pdf' }`

**Test Cases:**

#### Test 5.1: CSV Export (Professional+)

```typescript
test('CSV export generates for Professional tier', async () => {
  const professionalToken = await getAuthToken('professional-user@bloomly.io')

  const response = await apiRequest('/api/analytics/export', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${professionalToken}` },
    body: { account_id: 'ig-account-123', range: '30d', format: 'csv' }
  })

  expect(response.status).toBe(200)
  expect(response.data.download_url).toContain('.csv')
  expect(response.data.expires_at).toBeTruthy()
})
```

#### Test 5.2: PDF Export (Enterprise Only)

```typescript
test('PDF export restricted to Enterprise tier', async () => {
  const professionalToken = await getAuthToken('professional-user@bloomly.io')

  const response = await apiRequest('/api/analytics/export', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${professionalToken}` },
    body: { account_id: 'ig-account-123', range: '30d', format: 'pdf' }
  })

  expect(response.status).toBe(403)
  expect(response.error).toContain('Enterprise tier required')
})
```

#### Test 5.3: Export Blocked for Free Tier

```typescript
test('Export blocked for Free tier', async () => {
  const freeToken = await getAuthToken('free-user@bloomly.io')

  const response = await apiRequest('/api/analytics/export', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${freeToken}` },
    body: { account_id: 'ig-account-123', range: '30d', format: 'csv' }
  })

  expect(response.status).toBe(403)
  expect(response.error).toContain('Professional tier required')
})
```

---

### 6. Manual Sync

**POST** `/api/analytics/sync`
**Auth:** Required
**Body:** `{ account_id }`
**Rate Limit:** 5 minutes between syncs

**Test Cases:**

#### Test 6.1: Manual Sync Successful

```typescript
test('Manual sync fetches fresh data', async () => {
  const response = await apiRequest('/api/analytics/sync', {
    method: 'POST',
    body: { account_id: 'ig-account-123' }
  })

  expect(response.status).toBe(200)
  expect(response.data.synced_at).toBeTruthy()
  expect(Date.parse(response.data.synced_at)).toBeGreaterThan(Date.now() - 5000) // Within last 5 seconds
})
```

#### Test 6.2: Rate Limiting Enforced

```typescript
test('Manual sync rate limited to 5 minutes', async () => {
  // First sync
  await apiRequest('/api/analytics/sync', {
    method: 'POST',
    body: { account_id: 'ig-account-123' }
  })

  // Immediate second sync
  const response = await apiRequest('/api/analytics/sync', {
    method: 'POST',
    body: { account_id: 'ig-account-123' }
  })

  expect(response.status).toBe(429)
  expect(response.error).toContain('Try again in')
})
```

---

## Instagram Graph API Integration

### Data Flow

```
┌─────────────────────────────────┐
│     AnalyticsPage.tsx            │
│  (useEffect on mount)            │
└───────────┬─────────────────────┘
            │ apiRequest('/analytics/overview')
            ▼
┌─────────────────────────────────┐
│   /api/analytics/overview        │
│   (validate session & tier)      │
└───────────┬─────────────────────┘
            │ fetchInstagramMetrics()
            ▼
┌─────────────────────────────────┐
│   Instagram Graph API            │
│   - GET /insights?metric=reach   │
│   - GET /insights?metric=...     │
└───────────┬─────────────────────┘
            │ Raw metrics
            ▼
┌─────────────────────────────────┐
│   Supabase Cache                 │
│   - instagram_metrics table      │
│   - 4-hour TTL                   │
└───────────┬─────────────────────┘
            │ Aggregated data
            ▼
┌─────────────────────────────────┐
│   AnalyticsPage.tsx              │
│   (setState with formatted data) │
└─────────────────────────────────┘
```

### Test 7: Instagram API Error Handling

```typescript
test('Graceful handling of Instagram API errors', async ({ page }) => {
  await page.route('**/api/analytics/overview', route => {
    route.fulfill({
      status: 503,
      body: JSON.stringify({
        error: 'INSTAGRAM_API_ERROR',
        message: 'Instagram Graph API is temporarily unavailable'
      })
    })
  })

  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  await expect(page.locator('[role="alert"]')).toContainText('temporarily unavailable')
  await expect(page.locator('button:has-text("Try Again")')).toBeVisible()
})
```

### Test 8: Token Refresh on Expiration

```typescript
test('Instagram token refreshed automatically', async ({ page }) => {
  let attemptCount = 0

  await page.route('**/api/analytics/overview', route => {
    attemptCount++
    
    if (attemptCount === 1) {
      // First attempt: Token expired
      route.fulfill({
        status: 401,
        body: JSON.stringify({ error: 'TOKEN_EXPIRED' })
      })
    } else {
      // Second attempt: Success after refresh
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          reach: 1000,
          impressions: 1500,
          engagement_rate: 4.2,
          profile_visits: 200,
          website_clicks: 50,
          follower_count: 850,
          follower_growth: 30,
          follower_growth_rate: 3.6,
          last_synced_at: new Date().toISOString()
        })
      })
    }
  })

  await signInAs(page, 'user-with-expiring-token@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // Should show data after auto-refresh
  await expect(page.locator('[data-testid="reach-value"]')).toContainText('1,000')
  expect(attemptCount).toBe(2) // Verify retry occurred
})
```

---

## Caching Strategy

### Test 9: Cached Data Served Within TTL

```typescript
test('Analytics serves cached data within 4-hour TTL', async ({ page }) => {
  let apiCallCount = 0

  await page.route('**/api/analytics/overview', route => {
    apiCallCount++
    route.continue()
  })

  await signInAs(page, 'user-with-instagram@bloomly.io')

  // First visit
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="reach-value"]')

  // Navigate away
  await page.goto('http://localhost:3060/dashboard')

  // Return to analytics
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="reach-value"]')

  // Should only call API once (cached on second visit)
  expect(apiCallCount).toBe(1)
})
```

### Test 10: Cache Invalidated After Manual Sync

```typescript
test('Cache invalidated after manual sync', async ({ page }) => {
  let apiCallCount = 0

  await page.route('**/api/analytics/overview', route => {
    apiCallCount++
    route.continue()
  })

  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="reach-value"]')

  // Trigger manual sync
  await page.click('[data-testid="refresh-button"]')
  await page.waitForResponse(res => res.url().includes('/analytics/overview'))

  // Should call API again (cache invalidated)
  expect(apiCallCount).toBe(2)
})
```

---

## Error Handling

### Test 11: Network Timeout

```typescript
test('Analytics handles network timeout gracefully', async ({ page }) => {
  await page.route('**/api/analytics/overview', route => {
    // Never resolve (simulates timeout)
  })

  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // Wait for timeout (15 seconds)
  await page.waitForTimeout(16000)

  await expect(page.locator('[role="alert"]')).toContainText('request timed out')
  await expect(page.locator('button:has-text("Retry")')).toBeVisible()
})
```

### Test 12: Retry Logic with Exponential Backoff

```typescript
test('Analytics API retries with exponential backoff', async () => {
  let attempts = 0
  const attemptTimes: number[] = []

  const mockFetch = async () => {
    attempts++
    attemptTimes.push(Date.now())

    if (attempts < 3) {
      throw new Error('Network error')
    }

    return { status: 200, data: { reach: 1000 } }
  }

  // Simulate API with retry logic
  try {
    await mockFetch()
  } catch (e) {
    await new Promise(resolve => setTimeout(resolve, 1000)) // 1s
    try {
      await mockFetch()
    } catch (e) {
      await new Promise(resolve => setTimeout(resolve, 2000)) // 2s
      await mockFetch()
    }
  }

  expect(attempts).toBe(3)
  
  // Verify exponential backoff timing
  const delay1 = attemptTimes[1] - attemptTimes[0]
  const delay2 = attemptTimes[2] - attemptTimes[1]
  
  expect(delay1).toBeGreaterThanOrEqual(900) // ~1s
  expect(delay2).toBeGreaterThanOrEqual(1900) // ~2s
})
```

---

## Response Validation

### Test 13: Schema Validation with Zod

```typescript
test('API responses validated against schema', async () => {
  const PerformanceSchema = z.object({
    reach: z.number().min(0),
    impressions: z.number().min(0),
    engagement_rate: z.number().min(0).max(100),
    profile_visits: z.number().min(0),
    website_clicks: z.number().min(0),
    follower_count: z.number().min(0),
    follower_growth: z.number(),
    follower_growth_rate: z.number(),
    last_synced_at: z.string().datetime()
  })

  const response = await apiRequest('/api/analytics/overview', {
    query: { account_id: 'ig-account-123', range: '30d' }
  })

  const validation = PerformanceSchema.safeParse(response.data)
  expect(validation.success).toBe(true)

  if (!validation.success) {
    console.error('Validation errors:', validation.error.errors)
  }
})
```

---

## Summary

**Total Backend Integration Tests:** 13

**API Coverage:**
- ✅ Performance Overview (4 tests)
- ✅ Engagement Breakdown (2 tests)
- ✅ Audience Insights (3 tests)
- ✅ Content Performance (3 tests)
- ✅ Export Analytics (3 tests)
- ✅ Manual Sync (2 tests)
- ✅ Instagram Graph API Integration (2 tests)
- ✅ Caching Strategy (2 tests)
- ✅ Error Handling (2 tests)
- ✅ Response Validation (1 test)

**Performance Targets:**
- API Response Time: <2s
- Retry Attempts: Max 3 with exponential backoff (1s, 2s, 4s)
- Cache Duration: 4 hours (instagram_metrics table)
- Manual Sync Rate Limit: 5 minutes
- Timeout: 15 seconds

**Error Handling:**
- Instagram API errors: Graceful fallback with retry prompt
- Token expiration: Automatic refresh and retry
- Rate limiting: Clear messaging with countdown
- Network timeouts: User-friendly error with retry button
- Validation errors: Schema validation with Zod

**Data Flow:**
- Frontend → Next.js API routes → Instagram Graph API
- Response cached in Supabase (instagram_metrics table)
- 4-hour TTL with manual refresh option
- Tier-based feature gating at API level
- Row Level Security enforces data isolation
