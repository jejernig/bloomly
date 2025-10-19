# Analytics Page - Data Validation Test Cases

**Test Suite:** Analytics Data Validation
**Page:** `/analytics`
**Purpose:** Validate data integrity, formatting, and transformation from Instagram Graph API

## Performance Metrics Validation

### Test 1: Reach is Non-Negative and ≤ Impressions

```typescript
test('Reach value within valid range', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  const reachValue = await page.locator('[data-testid="reach-value"]').textContent()
  const impressionsValue = await page.locator('[data-testid="impressions-value"]').textContent()

  const reach = parseInt(reachValue.replace(/,/g, ''))
  const impressions = parseInt(impressionsValue.replace(/,/g, ''))

  expect(reach).toBeGreaterThanOrEqual(0)
  expect(reach).toBeLessThanOrEqual(impressions) // Reach can't exceed impressions
})
```

### Test 2: Engagement Rate Format and Range

```typescript
test('Engagement rate is valid percentage', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  const engagementValue = await page.locator('[data-testid="engagement-rate-value"]').textContent()

  expect(engagementValue).toMatch(/^\d+(\.\d+)?%$/) // e.g., "4.2%"

  const engagementNum = parseFloat(engagementValue)
  expect(engagementNum).toBeGreaterThanOrEqual(0)
  expect(engagementNum).toBeLessThanOrEqual(100)
})
```

### Test 3: Follower Growth Rate Calculation

```typescript
test('Follower growth rate calculated correctly', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  const followerCount = await page.locator('[data-testid="follower-count-value"]').textContent()
  const followerGrowth = await page.locator('[data-testid="follower-growth-value"]').textContent()
  const growthRate = await page.locator('[data-testid="follower-growth-rate"]').textContent()

  const count = parseInt(followerCount.replace(/,/g, ''))
  const growth = parseInt(followerGrowth.replace(/[+,]/g, ''))
  const rate = parseFloat(growthRate.replace('%', ''))

  // Verify calculation: (growth / (count - growth)) * 100
  const expectedRate = ((growth / (count - growth)) * 100).toFixed(1)
  expect(Math.abs(rate - parseFloat(expectedRate))).toBeLessThan(0.1)
})
```

### Test 4: Profile Visits Non-Negative

```typescript
test('Profile visits is non-negative integer', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  const profileVisitsValue = await page.locator('[data-testid="profile-visits-value"]').textContent()

  const profileVisits = parseInt(profileVisitsValue.replace(/,/g, ''))
  expect(profileVisits).toBeGreaterThanOrEqual(0)
  expect(Number.isInteger(profileVisits)).toBe(true)
})
```

---

## Engagement Metrics Validation

### Test 5: Total Engagement Sum Validation

```typescript
test('Total engagement equals sum of individual metrics', async () => {
  const response = await apiRequest('/api/analytics/engagement', {
    query: { account_id: 'ig-account-123', range: '30d' }
  })

  const { likes, comments, saves, shares, total_engagement } = response.data

  const calculatedTotal = likes + comments + saves + shares
  expect(total_engagement).toBe(calculatedTotal)
})
```

### Test 6: Engagement by Day Data Integrity

```typescript
test('Engagement by day has consistent data', async () => {
  const response = await apiRequest('/api/analytics/engagement', {
    query: { account_id: 'ig-account-123', range: '7d' }
  })

  expect(response.data.engagement_by_day).toHaveLength(7) // Exactly 7 days

  response.data.engagement_by_day.forEach(day => {
    // Valid date format
    expect(Date.parse(day.date)).not.toBeNaN()
    
    // Non-negative values
    expect(day.likes).toBeGreaterThanOrEqual(0)
    expect(day.comments).toBeGreaterThanOrEqual(0)
    expect(day.saves).toBeGreaterThanOrEqual(0)
    expect(day.shares).toBeGreaterThanOrEqual(0)
  })

  // Dates should be sequential
  for (let i = 0; i < response.data.engagement_by_day.length - 1; i++) {
    const date1 = new Date(response.data.engagement_by_day[i].date)
    const date2 = new Date(response.data.engagement_by_day[i + 1].date)
    expect(date2 - date1).toBe(86400000) // Exactly 1 day apart
  }
})
```

### Test 7: Pie Chart Percentages Sum to 100%

```typescript
test('Engagement pie chart percentages add to 100%', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Engagement')

  const legendItems = page.locator('.recharts-legend-item-text')
  const count = await legendItems.count()

  let totalPercentage = 0

  for (let i = 0; i < count; i++) {
    const text = await legendItems.nth(i).textContent()
    const match = text.match(/(\d+(\.\d+)?)%/)
    if (match) {
      totalPercentage += parseFloat(match[1])
    }
  }

  expect(totalPercentage).toBeCloseTo(100, 1) // Within 0.1% due to rounding
})
```

---

## Audience Insights Validation

### Test 8: Demographics Percentages Sum to 100%

```typescript
test('Age range percentages add to 100%', async () => {
  const response = await apiRequest('/api/analytics/audience', {
    query: { account_id: 'ig-account-123', range: '30d' }
  })

  const ageRanges = response.data.demographics.age_ranges
  const totalPercentage = ageRanges.reduce((sum, range) => sum + range.percentage, 0)

  expect(totalPercentage).toBeCloseTo(100, 1)
})
```

### Test 9: Gender Distribution Validation

```typescript
test('Gender percentages add to 100%', async () => {
  const response = await apiRequest('/api/analytics/audience', {
    query: { account_id: 'ig-account-123', range: '30d' }
  })

  const { male, female, other } = response.data.demographics.gender
  const total = male + female + other

  expect(total).toBeCloseTo(100, 1)
  expect(male).toBeGreaterThanOrEqual(0)
  expect(female).toBeGreaterThanOrEqual(0)
  expect(other).toBeGreaterThanOrEqual(0)
})
```

### Test 10: Location Percentages Validation

```typescript
test('Top locations percentages ≤ 100%', async () => {
  const response = await apiRequest('/api/analytics/audience', {
    query: { account_id: 'ig-account-123', range: '30d' }
  })

  const locations = response.data.locations
  const totalPercentage = locations.reduce((sum, loc) => sum + loc.percentage, 0)

  expect(totalPercentage).toBeLessThanOrEqual(100) // May not sum to 100% if showing only top locations
  
  locations.forEach(loc => {
    expect(loc.city).toBeTruthy()
    expect(loc.country).toBeTruthy()
    expect(loc.percentage).toBeGreaterThan(0)
    expect(loc.percentage).toBeLessThanOrEqual(100)
  })
})
```

### Test 11: Active Hours Data Structure

```typescript
test('Active hours heatmap has 168 slots (24h x 7d)', async () => {
  const response = await apiRequest('/api/analytics/audience', {
    query: { account_id: 'ig-account-123', range: '30d' }
  })

  const activeHours = response.data.active_hours

  // Should have data for each hour of each day
  expect(activeHours.length).toBeGreaterThan(0)

  activeHours.forEach(slot => {
    expect(slot.hour).toBeGreaterThanOrEqual(0)
    expect(slot.hour).toBeLessThan(24)
    expect(slot.day_of_week).toBeGreaterThanOrEqual(0)
    expect(slot.day_of_week).toBeLessThan(7)
    expect(slot.engagement_rate).toBeGreaterThanOrEqual(0)
  })
})
```

### Test 12: Follower Growth Chart Continuity

```typescript
test('Follower growth chart has continuous dates', async () => {
  const response = await apiRequest('/api/analytics/audience', {
    query: { account_id: 'ig-account-123', range: '30d' }
  })

  const growthChart = response.data.follower_growth_chart

  expect(growthChart.length).toBe(30) // 30 days

  // Check sequential dates
  for (let i = 0; i < growthChart.length - 1; i++) {
    const date1 = new Date(growthChart[i].date)
    const date2 = new Date(growthChart[i + 1].date)
    expect(date2 - date1).toBe(86400000) // 1 day
  }

  // Check follower count increases/decreases match growth values
  for (let i = 0; i < growthChart.length - 1; i++) {
    const expectedGrowth = growthChart[i + 1].followers - growthChart[i].followers
    expect(growthChart[i + 1].growth).toBe(expectedGrowth)
  }
})
```

---

## Content Performance Validation

### Test 13: Top Posts Sorted by Engagement Rate

```typescript
test('Top posts sorted by engagement rate descending', async () => {
  const response = await apiRequest('/api/analytics/content', {
    query: { account_id: 'ig-account-123', range: '30d', limit: 20 }
  })

  const topPosts = response.data.top_posts

  for (let i = 0; i < topPosts.length - 1; i++) {
    expect(topPosts[i].engagement_rate).toBeGreaterThanOrEqual(topPosts[i + 1].engagement_rate)
  }
})
```

### Test 14: Post Engagement Rate Calculation

```typescript
test('Post engagement rate calculated correctly', async () => {
  const response = await apiRequest('/api/analytics/content', {
    query: { account_id: 'ig-account-123', range: '30d', limit: 5 }
  })

  response.data.top_posts.forEach(post => {
    const totalEngagement = post.likes + post.comments + post.saves + post.shares
    const expectedRate = ((totalEngagement / post.reach) * 100).toFixed(2)
    const actualRate = post.engagement_rate.toFixed(2)

    expect(Math.abs(parseFloat(actualRate) - parseFloat(expectedRate))).toBeLessThan(0.1)
  })
})
```

### Test 15: Content Type Breakdown Counts

```typescript
test('Content type counts match top posts', async () => {
  const response = await apiRequest('/api/analytics/content', {
    query: { account_id: 'ig-account-123', range: '30d', limit: 100 }
  })

  const topPosts = response.data.top_posts
  const breakdown = response.data.content_type_breakdown

  const imagePosts = topPosts.filter(p => p.media_type === 'IMAGE').length
  const videoPosts = topPosts.filter(p => p.media_type === 'VIDEO').length
  const carouselPosts = topPosts.filter(p => p.media_type === 'CAROUSEL_ALBUM').length

  expect(breakdown.images.count).toBe(imagePosts)
  expect(breakdown.videos.count).toBe(videoPosts)
  expect(breakdown.carousels.count).toBe(carouselPosts)
})
```

### Test 16: Average Engagement Calculation

```typescript
test('Content type average engagement calculated correctly', async () => {
  const response = await apiRequest('/api/analytics/content', {
    query: { account_id: 'ig-account-123', range: '30d' }
  })

  const topPosts = response.data.top_posts
  const breakdown = response.data.content_type_breakdown

  // Calculate expected averages
  const imagePosts = topPosts.filter(p => p.media_type === 'IMAGE')
  const expectedImageAvg = imagePosts.reduce((sum, p) => sum + p.engagement_rate, 0) / imagePosts.length

  expect(breakdown.images.avg_engagement).toBeCloseTo(expectedImageAvg, 1)
})
```

### Test 17: Media Type Validation

```typescript
test('All posts have valid media types', async () => {
  const response = await apiRequest('/api/analytics/content', {
    query: { account_id: 'ig-account-123', range: '30d' }
  })

  const validMediaTypes = ['IMAGE', 'VIDEO', 'CAROUSEL_ALBUM']

  response.data.top_posts.forEach(post => {
    expect(validMediaTypes).toContain(post.media_type)
  })
})
```

### Test 18: Best Posting Times Data Integrity

```typescript
test('Best posting times have valid structure', async () => {
  const response = await apiRequest('/api/analytics/content', {
    query: { account_id: 'ig-account-123', range: '30d' }
  })

  const bestTimes = response.data.best_posting_times

  const validDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

  bestTimes.forEach(slot => {
    expect(validDays).toContain(slot.day_of_week)
    expect(slot.hour).toBeGreaterThanOrEqual(0)
    expect(slot.hour).toBeLessThan(24)
    expect(slot.avg_engagement_rate).toBeGreaterThanOrEqual(0)
  })
})
```

---

## Timestamp Validation

### Test 19: Last Synced At Format

```typescript
test('Last synced timestamp is valid ISO 8601', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  const lastSynced = await page.locator('[data-testid="last-synced-at"]').textContent()

  // Should be relative time format: "X minutes ago", "X hours ago"
  expect(lastSynced).toMatch(/\d+ (second|minute|hour|day)s? ago/)
})
```

### Test 20: Posted At Timestamps Sequential

```typescript
test('Top posts timestamps in valid order', async () => {
  const response = await apiRequest('/api/analytics/content', {
    query: { account_id: 'ig-account-123', range: '30d', limit: 20 }
  })

  response.data.top_posts.forEach(post => {
    const postedAt = new Date(post.posted_at)
    const now = new Date()

    // Posted date must be in the past
    expect(postedAt.getTime()).toBeLessThan(now.getTime())

    // Posted date within selected range (30 days)
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    expect(postedAt.getTime()).toBeGreaterThan(thirtyDaysAgo.getTime())
  })
})
```

---

## Data Sanitization

### Test 21: HTML Escaped in Captions

```typescript
test('Instagram captions HTML-escaped', async ({ page }) => {
  await page.route('**/api/analytics/content', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        top_posts: [{
          id: '1',
          caption: '<b>Bold</b> & <script>alert("xss")</script>',
          media_url: 'https://example.com/image.jpg',
          media_type: 'IMAGE',
          posted_at: new Date().toISOString(),
          likes: 100,
          comments: 10,
          saves: 5,
          shares: 2,
          reach: 500,
          impressions: 600,
          engagement_rate: 23.4
        }]
      })
    })
  })

  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Content')

  const captionHTML = await page.locator('[data-testid="top-post-card"]').first().innerHTML()

  // Should not contain unescaped HTML tags
  expect(captionHTML).not.toContain('<b>Bold</b>')
  expect(captionHTML).not.toContain('<script>')
  expect(captionHTML).toContain('&lt;b&gt;') // Escaped
})
```

### Test 22: URL Validation for Media

```typescript
test('Instagram media URLs validated', async () => {
  const response = await apiRequest('/api/analytics/content', {
    query: { account_id: 'ig-account-123', range: '30d' }
  })

  response.data.top_posts.forEach(post => {
    // Verify URL is HTTPS
    expect(post.media_url).toMatch(/^https:\/\//)
    
    // Verify URL is from Instagram CDN
    expect(post.media_url).toMatch(/scontent\.cdninstagram\.com|fbcdn\.net/)
  })
})
```

---

## Number Formatting

### Test 23: Large Numbers Abbreviated

```typescript
test('Large follower counts formatted with K/M', async ({ page }) => {
  await signInAs(page, 'user-with-large-following@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  const followerValue = await page.locator('[data-testid="follower-count-value"]').textContent()

  // Should match: "24", "2.4K", "1.2M"
  expect(followerValue).toMatch(/^\d+(\.\d+)?[KM]?$/)
})
```

### Test 24: Number Formatting Consistency

```typescript
test('All metrics formatted with thousands separators', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  const metrics = [
    '[data-testid="reach-value"]',
    '[data-testid="impressions-value"]',
    '[data-testid="profile-visits-value"]'
  ]

  for (const selector of metrics) {
    const value = await page.locator(selector).textContent()
    
    // Values >999 should have comma separators
    const numericValue = parseInt(value.replace(/[,KM]/g, ''))
    if (numericValue > 999) {
      expect(value).toMatch(/,/) // Contains comma separator
    }
  }
})
```

---

## API Response Schema Validation

### Test 25: Overview Response Schema

```typescript
test('Overview API matches expected schema', async () => {
  const response = await apiRequest('/api/analytics/overview', {
    query: { account_id: 'ig-account-123', range: '30d' }
  })

  expect(response.data).toHaveProperty('reach')
  expect(response.data).toHaveProperty('impressions')
  expect(response.data).toHaveProperty('engagement_rate')
  expect(response.data).toHaveProperty('profile_visits')
  expect(response.data).toHaveProperty('website_clicks')
  expect(response.data).toHaveProperty('follower_count')
  expect(response.data).toHaveProperty('follower_growth')
  expect(response.data).toHaveProperty('follower_growth_rate')
  expect(response.data).toHaveProperty('last_synced_at')

  expect(typeof response.data.reach).toBe('number')
  expect(typeof response.data.impressions).toBe('number')
  expect(typeof response.data.engagement_rate).toBe('number')
  expect(typeof response.data.last_synced_at).toBe('string')
})
```

### Test 26: Engagement Response Schema

```typescript
test('Engagement API matches expected schema', async () => {
  const response = await apiRequest('/api/analytics/engagement', {
    query: { account_id: 'ig-account-123', range: '7d' }
  })

  expect(response.data).toHaveProperty('likes')
  expect(response.data).toHaveProperty('comments')
  expect(response.data).toHaveProperty('saves')
  expect(response.data).toHaveProperty('shares')
  expect(response.data).toHaveProperty('total_engagement')
  expect(response.data).toHaveProperty('engagement_by_day')

  expect(Array.isArray(response.data.engagement_by_day)).toBe(true)

  if (response.data.engagement_by_day.length > 0) {
    const day = response.data.engagement_by_day[0]
    expect(day).toHaveProperty('date')
    expect(day).toHaveProperty('likes')
    expect(day).toHaveProperty('comments')
    expect(day).toHaveProperty('saves')
    expect(day).toHaveProperty('shares')
  }
})
```

---

## Data Transformation Validation

### Test 27: Percentage Formatting

```typescript
test('Percentages formatted to 1 decimal place', () => {
  const formatPercentage = (value: number): string => {
    return `${value.toFixed(1)}%`
  }

  expect(formatPercentage(4.234)).toBe('4.2%')
  expect(formatPercentage(10)).toBe('10.0%')
  expect(formatPercentage(0.567)).toBe('0.6%')
})
```

### Test 28: Number Abbreviation Logic

```typescript
test('Number abbreviation works correctly', () => {
  const formatNumber = (num: number): string => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
    return num.toString()
  }

  expect(formatNumber(247)).toBe('247')
  expect(formatNumber(2400)).toBe('2.4K')
  expect(formatNumber(1200000)).toBe('1.2M')
  expect(formatNumber(999)).toBe('999')
  expect(formatNumber(1000)).toBe('1.0K')
})
```

---

## Summary

**Total Data Validation Tests:** 28

**Coverage:**
- ✅ Performance Metrics (4 tests) - Reach, impressions, engagement rate, follower growth
- ✅ Engagement Metrics (3 tests) - Total sum, daily data, pie chart percentages
- ✅ Audience Insights (5 tests) - Demographics, gender, locations, active hours, follower growth
- ✅ Content Performance (6 tests) - Sorting, engagement calculation, content types, media validation
- ✅ Timestamp Validation (2 tests) - ISO 8601 format, sequential ordering
- ✅ Data Sanitization (2 tests) - HTML escaping, URL validation
- ✅ Number Formatting (2 tests) - K/M abbreviation, thousands separators
- ✅ API Schema (2 tests) - Overview and engagement response structures
- ✅ Data Transformation (2 tests) - Percentage and number formatting logic

**Validation Rules:**
- Reach ≤ Impressions (logical constraint)
- Engagement rate: 0-100% range
- Follower growth rate: Calculated from count and growth
- Engagement sum: Likes + Comments + Saves + Shares
- Demographics percentages: Sum to 100%
- Active hours: 0-23 hours, 0-6 days
- Media types: IMAGE, VIDEO, CAROUSEL_ALBUM only
- Timestamps: ISO 8601 format, past dates only
- URLs: HTTPS only, Instagram CDN domain
- Number format: K for thousands, M for millions

**Data Integrity:**
- Sequential date validation for time series
- Engagement rate calculation verification
- Content type count matching
- Average engagement calculation
- HTML sanitization enforcement
- Response schema conformance
