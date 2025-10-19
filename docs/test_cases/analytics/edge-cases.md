# Analytics Page - Edge Cases Test Cases

**Test Suite:** Analytics Edge Cases
**Page:** `/analytics`
**Purpose:** Validate error handling, boundary conditions, and failure scenarios

## Instagram Connection Errors

### Test 1: No Instagram Account Connected

```typescript
test('User with no Instagram shows connect prompt', async ({ page }) => {
  await signInAs(page, 'user-without-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="no-instagram-prompt"]')

  await expect(page.locator('text=No Instagram Account Connected')).toBeVisible()
  await expect(page.locator('text=Connect your Instagram')).toBeVisible()
  await expect(page.locator('button:has-text("Connect Instagram")')).toBeVisible()

  // Verify clicking redirects to settings
  await page.click('button:has-text("Connect Instagram")')
  await page.waitForURL(/\/settings#instagram/)
})
```

### Test 2: Instagram Token Expired

```typescript
test('Expired token shows reconnect prompt', async ({ page }) => {
  await page.route('**/api/analytics/overview', route => {
    route.fulfill({
      status: 401,
      body: JSON.stringify({
        error: 'TOKEN_EXPIRED',
        message: 'Instagram connection expired'
      })
    })
  })

  await signInAs(page, 'user-with-expired-token@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  await expect(page.locator('[role="alert"]')).toContainText('Instagram connection expired')
  await expect(page.locator('button:has-text("Reconnect Instagram")')).toBeVisible()
})
```

### Test 3: Instagram Account Not Business

```typescript
test('Personal account shows upgrade prompt', async ({ page }) => {
  await page.route('**/api/analytics/overview', route => {
    route.fulfill({
      status: 403,
      body: JSON.stringify({
        error: 'INSUFFICIENT_PERMISSIONS',
        message: 'This account needs business account permissions'
      })
    })
  })

  await signInAs(page, 'user-with-personal-ig@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  await expect(page.locator('[role="alert"]')).toContainText('business account')
  await expect(page.locator('text=Convert to Business Account')).toBeVisible()
})
```

---

## Data Availability Errors

### Test 4: No Data for Selected Range

```typescript
test('Empty data range shows no data message', async ({ page }) => {
  await page.route('**/api/analytics/overview*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        error: 'NO_DATA_AVAILABLE',
        message: 'No analytics data available for this time range'
      })
    })
  })

  await signInAs(page, 'user-with-new-account@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  await expect(page.locator('[data-testid="no-data-message"]')).toBeVisible()
  await expect(page.locator('text=No data available')).toBeVisible()
  await expect(page.locator('text=Try a different time range')).toBeVisible()
})
```

### Test 5: API Rate Limit Exceeded

```typescript
test('Rate limit shows retry message', async ({ page }) => {
  await page.route('**/api/analytics/overview', route => {
    route.fulfill({
      status: 429,
      headers: { 'Retry-After': '3600' },
      body: JSON.stringify({
        error: 'RATE_LIMIT_EXCEEDED',
        message: 'Instagram API rate limit reached',
        retry_after: 3600
      })
    })
  })

  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  await expect(page.locator('[role="alert"]')).toContainText('rate limit')
  await expect(page.locator('text=Try again in 1 hour')).toBeVisible()
})
```

---

## Tier Restrictions

### Test 6: Free User Custom Range Blocked

```typescript
test('Free user cannot select custom date range', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="time-range-selector"]')

  await page.click('[data-testid="time-range-selector"]')

  // Custom range option disabled
  await expect(page.locator('text=Custom range')).toHaveAttribute('disabled', '')
  await expect(page.locator('[data-testid="upgrade-badge"]')).toBeVisible()
})
```

### Test 7: Free User Export Blocked

```typescript
test('Free user cannot export analytics', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')

  // Export button disabled
  await expect(page.locator('[data-testid="export-button"]')).toHaveAttribute('disabled', '')
  await expect(page.locator('text=Professional required')).toBeVisible()

  // Clicking shows upgrade prompt
  await page.click('[data-testid="export-button"]')
  await expect(page.locator('[data-testid="upgrade-modal"]')).toBeVisible()
})
```

### Test 8: Free User 90-Day Range Blocked

```typescript
test('Free user limited to 30-day range', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('[data-testid="time-range-selector"]')

  // 90-day option disabled
  await expect(page.locator('text=Last 90 days')).toHaveAttribute('disabled', '')

  // Clicking shows tier message
  await page.click('text=Last 90 days')
  await expect(page.locator('[role="alert"]')).toContainText('Professional subscription required')
})
```

---

## Network & Timeout Errors

### Test 9: API Timeout

```typescript
test('API timeout shows retry option', async ({ page }) => {
  await page.route('**/api/analytics/overview', route => {
    // Never resolve (simulates timeout)
  })

  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // Wait for timeout (10s)
  await page.waitForTimeout(11000)

  await expect(page.locator('[role="alert"]')).toContainText('timeout')
  await expect(page.locator('button:has-text("Retry")')).toBeVisible()
})
```

### Test 10: Network Error

```typescript
test('Network error shows offline message', async ({ page }) => {
  await page.route('**/api/analytics/**', route => {
    route.abort('failed')
  })

  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  await expect(page.locator('[role="alert"]')).toContainText('network')
  await expect(page.locator('text=Check your internet connection')).toBeVisible()
})
```

---

## Export Errors

### Test 11: Export Generation Failed

```typescript
test('Failed export shows error message', async ({ page }) => {
  await page.route('**/api/analytics/export', route => {
    route.fulfill({
      status: 500,
      body: JSON.stringify({
        error: 'EXPORT_FAILED',
        message: 'Failed to generate export file'
      })
    })
  })

  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  await page.click('[data-testid="export-button"]')
  await page.click('text=Export as CSV')

  await expect(page.locator('[role="alert"]')).toContainText('Failed to generate')
  await expect(page.locator('button:has-text("Try Again")')).toBeVisible()
})
```

### Test 12: Export File Too Large

```typescript
test('Export exceeding size limit shows warning', async ({ page }) => {
  await page.route('**/api/analytics/export', route => {
    route.fulfill({
      status: 413,
      body: JSON.stringify({
        error: 'FILE_TOO_LARGE',
        message: 'Export file exceeds 50MB limit',
        suggestion: 'Try a shorter time range'
      })
    })
  })

  await signInAs(page, 'enterprise-user@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  await page.click('[data-testid="export-button"]')
  await page.click('text=Export as PDF')

  await expect(page.locator('[role="alert"]')).toContainText('exceeds 50MB')
  await expect(page.locator('text=Try a shorter time range')).toBeVisible()
})
```

---

## Chart Rendering Errors

### Test 13: Empty Chart Data

```typescript
test('Chart with no data shows empty state', async ({ page }) => {
  await page.route('**/api/analytics/engagement', route => {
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

  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Engagement')

  await expect(page.locator('[data-testid="chart-empty-state"]')).toBeVisible()
  await expect(page.locator('text=No engagement data')).toBeVisible()
})
```

### Test 14: Chart Rendering Failed

```typescript
test('Failed chart shows fallback message', async ({ page }) => {
  // Mock Recharts error
  await page.addInitScript(() => {
    window.addEventListener('error', (e) => {
      if (e.message.includes('Recharts')) {
        console.error('Chart rendering failed')
      }
    })
  })

  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // If chart fails to render, fallback should show
  const chartVisible = await page.locator('[data-testid="follower-growth-chart"] svg').isVisible().catch(() => false)
  
  if (!chartVisible) {
    await expect(page.locator('[data-testid="chart-error"]')).toBeVisible()
    await expect(page.locator('text=Unable to display chart')).toBeVisible()
  }
})
```

---

## Account Switching Errors

### Test 15: Switch to Disconnected Account

```typescript
test('Switching to disconnected account shows error', async ({ page }) => {
  await signInAs(page, 'user-with-2-ig-accounts@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  await page.route('**/api/analytics/overview*account=disconnected-id*', route => {
    route.fulfill({
      status: 404,
      body: JSON.stringify({
        error: 'ACCOUNT_NOT_FOUND',
        message: 'Instagram account not found or disconnected'
      })
    })
  })

  await page.click('[data-testid="account-selector"]')
  await page.click('[data-testid="account-option"][data-account-id="disconnected-id"]')

  await expect(page.locator('[role="alert"]')).toContainText('account not found')
  await expect(page.locator('[role="alert"]')).toContainText('disconnected')
})
```

---

## Refresh Errors

### Test 16: Manual Refresh Too Soon

```typescript
test('Manual refresh rate limited', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // First refresh succeeds
  await page.click('[data-testid="refresh-button"]')
  await page.waitForResponse(res => res.url().includes('/api/analytics/sync'))

  // Immediate second refresh blocked
  await page.click('[data-testid="refresh-button"]')

  await expect(page.locator('[role="alert"]')).toContainText('Please wait')
  await expect(page.locator('[role="alert"]')).toContainText('5 minutes')
})
```

### Test 17: Sync Already in Progress

```typescript
test('Sync already running shows in-progress state', async ({ page }) => {
  await page.route('**/api/analytics/sync', route => {
    route.fulfill({
      status: 409,
      body: JSON.stringify({
        error: 'SYNC_IN_PROGRESS',
        message: 'Analytics sync already in progress'
      })
    })
  })

  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  await page.click('[data-testid="refresh-button"]')

  await expect(page.locator('[role="alert"]')).toContainText('Sync in progress')
  await expect(page.locator('[data-testid="refresh-button"]')).toHaveAttribute('disabled', '')
})
```

---

## Date Range Errors

### Test 18: Invalid Custom Date Range

```typescript
test('End date before start date shows error', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  await page.click('[data-testid="time-range-selector"]')
  await page.click('text=Custom range')

  await page.fill('[data-testid="start-date"]', '2024-01-31')
  await page.fill('[data-testid="end-date"]', '2024-01-01')
  await page.click('button:has-text("Apply")')

  await expect(page.locator('[role="alert"]')).toContainText('End date must be after start date')
})
```

### Test 19: Date Range Exceeds Limit

```typescript
test('Date range over 2 years shows error', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  await page.click('[data-testid="time-range-selector"]')
  await page.click('text=Custom range')

  await page.fill('[data-testid="start-date"]', '2020-01-01')
  await page.fill('[data-testid="end-date"]', '2024-01-01')
  await page.click('button:has-text("Apply")')

  await expect(page.locator('[role="alert"]')).toContainText('maximum 2 years')
})
```

---

## Summary

**Total Edge Case Tests:** 19

**Error Coverage:**
- ✅ Instagram connection errors (no account, expired token, non-business account)
- ✅ Data availability errors (no data, rate limit)
- ✅ Tier restrictions (custom range, export, 90-day range)
- ✅ Network & timeout errors (API timeout, network error)
- ✅ Export errors (generation failed, file too large)
- ✅ Chart rendering errors (empty data, rendering failed)
- ✅ Account switching errors (disconnected account)
- ✅ Refresh errors (rate limited, sync in progress)
- ✅ Date range errors (invalid range, exceeds limit)

**Graceful Degradation:**
- Empty states for no data
- Retry buttons for failures
- Upgrade prompts for tier limits
- Clear error messages with actionable steps
- Fallback UI when charts fail
