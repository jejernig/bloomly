# Analytics Page - Green Path Test Cases

**Test Suite:** Analytics Happy Path
**Page:** `/analytics`
**Purpose:** Validate core analytics functionality works as expected

## Test 1: View Analytics Overview

```typescript
test('User views analytics overview with metrics', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="analytics-overview"]')

  // Verify performance metrics displayed
  await expect(page.locator('[data-testid="metric-reach"]')).toBeVisible()
  await expect(page.locator('[data-testid="metric-impressions"]')).toBeVisible()
  await expect(page.locator('[data-testid="metric-engagement-rate"]')).toBeVisible()
  await expect(page.locator('[data-testid="metric-follower-count"]')).toBeVisible()

  // Verify metrics have numeric values
  const reach = await page.locator('[data-testid="metric-reach-value"]').textContent()
  expect(parseInt(reach.replace(/,/g, ''))).toBeGreaterThanOrEqual(0)
})
```

---

## Test 2: Change Time Range to 7 Days

```typescript
test('User switches time range to last 7 days', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="time-range-selector"]')

  await page.click('[data-testid="time-range-selector"]')
  await page.click('text=Last 7 days')

  await page.waitForResponse(res => 
    res.url().includes('/api/analytics/overview') && 
    res.url().includes('range=7d')
  )

  await expect(page.locator('[data-testid="time-range-label"]')).toContainText('Last 7 days')
  await expect(page.locator('[data-testid="analytics-overview"]')).toBeVisible()
})
```

---

## Test 3: View Engagement Breakdown Chart

```typescript
test('User views engagement breakdown pie chart', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="engagement-section"]')

  await page.click('text=Engagement')
  await page.waitForSelector('[data-testid="engagement-pie-chart"]')

  // Verify chart rendered
  await expect(page.locator('[data-testid="engagement-pie-chart"] svg')).toBeVisible()

  // Verify legend items
  await expect(page.locator('text=Likes')).toBeVisible()
  await expect(page.locator('text=Comments')).toBeVisible()
  await expect(page.locator('text=Saves')).toBeVisible()
  await expect(page.locator('text=Shares')).toBeVisible()
})
```

---

## Test 4: View Follower Growth Chart

```typescript
test('User views follower growth line chart', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="follower-growth-section"]')

  await page.click('text=Audience')
  await page.waitForSelector('[data-testid="follower-growth-chart"]')

  // Verify line chart rendered
  await expect(page.locator('[data-testid="follower-growth-chart"] svg')).toBeVisible()

  // Hover over data point to show tooltip
  await page.hover('[data-testid="follower-growth-chart"] .recharts-line-curve')
  await expect(page.locator('[class*="recharts-tooltip"]')).toBeVisible()
})
```

---

## Test 5: View Top Posts

```typescript
test('User views top performing posts', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="content-performance"]')

  await page.click('text=Content')
  await page.waitForSelector('[data-testid="top-posts-grid"]')

  // Verify at least one post card displayed
  await expect(page.locator('[data-testid="post-card"]').first()).toBeVisible()

  // Verify post card has required elements
  await expect(page.locator('[data-testid="post-card"]').first().locator('[data-testid="post-image"]')).toBeVisible()
  await expect(page.locator('[data-testid="post-card"]').first().locator('[data-testid="post-likes"]')).toBeVisible()
  await expect(page.locator('[data-testid="post-card"]').first().locator('[data-testid="post-engagement-rate"]')).toBeVisible()
})
```

---

## Test 6: View Audience Demographics

```typescript
test('User views audience demographics breakdown', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Audience')
  await page.waitForSelector('[data-testid="demographics-section"]')

  // Verify age range breakdown
  await expect(page.locator('[data-testid="age-range-chart"]')).toBeVisible()

  // Verify gender breakdown
  await expect(page.locator('[data-testid="gender-breakdown"]')).toBeVisible()
  await expect(page.locator('text=Male')).toBeVisible()
  await expect(page.locator('text=Female')).toBeVisible()
})
```

---

## Test 7: View Top Locations

```typescript
test('User views top audience locations', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Audience')
  await page.waitForSelector('[data-testid="locations-section"]')

  // Verify location list
  await expect(page.locator('[data-testid="location-item"]').first()).toBeVisible()

  // Verify location has city, country, and percentage
  const firstLocation = page.locator('[data-testid="location-item"]').first()
  await expect(firstLocation.locator('[data-testid="location-city"]')).toBeVisible()
  await expect(firstLocation.locator('[data-testid="location-country"]')).toBeVisible()
  await expect(firstLocation.locator('[data-testid="location-percentage"]')).toContainText('%')
})
```

---

## Test 8: Switch Instagram Account

```typescript
test('User switches between Instagram accounts', async ({ page }) => {
  await signInAs(page, 'user-with-2-ig-accounts@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="account-selector"]')

  // Get current account name
  const currentAccount = await page.locator('[data-testid="selected-account-name"]').textContent()

  // Switch to different account
  await page.click('[data-testid="account-selector"]')
  await page.click('[data-testid="account-option"]:not(:has-text("' + currentAccount + '"))').first()

  await page.waitForResponse(res => res.url().includes('/api/analytics/overview'))

  // Verify URL updated with new account parameter
  expect(page.url()).toContain('account=')
  
  // Verify account switched
  const newAccount = await page.locator('[data-testid="selected-account-name"]').textContent()
  expect(newAccount).not.toBe(currentAccount)
})
```

---

## Test 9: Export Analytics as CSV

```typescript
test('User exports analytics report as CSV', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="export-button"]')

  const downloadPromise = page.waitForEvent('download')

  await page.click('[data-testid="export-button"]')
  await page.click('text=Export as CSV')

  await page.waitForResponse(res => res.url().includes('/api/analytics/export'))

  const download = await downloadPromise

  // Verify filename
  expect(download.suggestedFilename()).toMatch(/analytics-report-\d+\.csv/)

  // Save and verify file exists
  const path = await download.path()
  expect(path).toBeTruthy()
})
```

---

## Test 10: Manually Refresh Analytics Data

```typescript
test('User manually refreshes analytics data', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="refresh-button"]')

  // Get current last sync time
  const lastSync = await page.locator('[data-testid="last-sync-time"]').textContent()

  await page.click('[data-testid="refresh-button"]')

  // Verify loading state
  await expect(page.locator('[data-testid="refresh-button"]')).toHaveAttribute('disabled', '')

  await page.waitForResponse(res => res.url().includes('/api/analytics/sync'))

  // Verify data refreshed
  await expect(page.locator('[role="alert"]')).toContainText('Analytics refreshed')

  // Verify last sync time updated
  const newLastSync = await page.locator('[data-testid="last-sync-time"]').textContent()
  expect(newLastSync).not.toBe(lastSync)
})
```

---

## Test 11: View Active Hours Heatmap

```typescript
test('User views audience active hours heatmap', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Audience')
  await page.waitForSelector('[data-testid="active-hours-heatmap"]')

  // Verify heatmap rendered
  await expect(page.locator('[data-testid="active-hours-heatmap"]')).toBeVisible()

  // Verify day labels
  await expect(page.locator('text=Sunday')).toBeVisible()
  await expect(page.locator('text=Monday')).toBeVisible()

  // Verify hour labels
  await expect(page.locator('text=12 AM')).toBeVisible()
  await expect(page.locator('text=12 PM')).toBeVisible()

  // Hover over cell to show tooltip
  await page.hover('[data-testid="heatmap-cell"]').first()
  await expect(page.locator('[class*="tooltip"]')).toBeVisible()
})
```

---

## Test 12: View Content Type Performance

```typescript
test('User views performance by content type', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Content')
  await page.waitForSelector('[data-testid="content-type-chart"]')

  // Verify bar chart rendered
  await expect(page.locator('[data-testid="content-type-chart"] svg')).toBeVisible()

  // Verify content types displayed
  await expect(page.locator('text=Images')).toBeVisible()
  await expect(page.locator('text=Videos')).toBeVisible()
  await expect(page.locator('text=Carousels')).toBeVisible()

  // Verify engagement rates shown
  await expect(page.locator('[data-testid="image-engagement"]')).toContainText('%')
  await expect(page.locator('[data-testid="video-engagement"]')).toContainText('%')
})
```

---

## Test 13: Navigate to Analytics from Dashboard

```typescript
test('User navigates to analytics from dashboard', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/dashboard')
  await page.waitForSelector('[data-testid="dashboard-stats"]')

  await page.click('text=View Analytics')

  await page.waitForURL(/\/analytics/)
  await expect(page.locator('[data-testid="analytics-overview"]')).toBeVisible()
})
```

---

## Test 14: Custom Date Range (Professional)

```typescript
test('Professional user sets custom date range', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="time-range-selector"]')

  await page.click('[data-testid="time-range-selector"]')
  await page.click('text=Custom range')

  // Date picker modal opens
  await expect(page.locator('[data-testid="date-picker-modal"]')).toBeVisible()

  await page.fill('[data-testid="start-date"]', '2024-01-01')
  await page.fill('[data-testid="end-date"]', '2024-01-31')
  await page.click('button:has-text("Apply")')

  await page.waitForResponse(res => 
    res.url().includes('/api/analytics/overview') && 
    res.url().includes('range=custom')
  )

  await expect(page.locator('[data-testid="time-range-label"]')).toContainText('Jan 1 - Jan 31, 2024')
})
```

---

## Test 15: View Best Posting Times

```typescript
test('User views best posting times recommendation', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Content')
  await page.waitForSelector('[data-testid="best-posting-times"]')

  // Verify recommendations displayed
  await expect(page.locator('[data-testid="best-posting-times"]')).toBeVisible()

  // Verify at least one recommended time
  await expect(page.locator('[data-testid="recommended-time"]').first()).toBeVisible()

  // Verify time format (e.g., "Monday at 10 AM")
  const timeText = await page.locator('[data-testid="recommended-time"]').first().textContent()
  expect(timeText).toMatch(/\w+ at \d{1,2} (AM|PM)/)

  // Verify engagement rate shown
  await expect(page.locator('[data-testid="recommended-time"]').first().locator('[data-testid="engagement-rate"]')).toContainText('%')
})
```

---

## Summary

**Total Green Path Tests:** 15

**Test Coverage:**
- ✅ View analytics overview (reach, impressions, engagement)
- ✅ Change time range (7, 30, 90 days)
- ✅ View engagement breakdown (pie chart)
- ✅ View follower growth (line chart)
- ✅ View top posts (grid)
- ✅ View audience demographics (age, gender)
- ✅ View top locations (city, country)
- ✅ Switch Instagram account
- ✅ Export CSV report (Professional+)
- ✅ Manual data refresh
- ✅ View active hours heatmap
- ✅ View content type performance (bar chart)
- ✅ Navigate from dashboard
- ✅ Custom date range (Professional+)
- ✅ View best posting times

**User Flows:**
1. View metrics → Change time range → Refresh data
2. View audience insights → Demographics → Locations → Active hours
3. View content performance → Top posts → Content types → Best times
4. Switch account → View new analytics → Export report
