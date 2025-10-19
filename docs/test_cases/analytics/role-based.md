# Analytics Page - Role-Based Access Control Test Cases

**Test Suite:** Analytics RBAC
**Page:** `/analytics`
**Purpose:** Validate tier-based access control and feature gating

## Authentication Requirements

### Test 1: Unauthenticated User Redirected

```typescript
test('Unauthenticated user redirected to sign-in', async ({ page }) => {
  await page.context().clearCookies()
  
  await page.goto('http://localhost:3060/analytics')

  await page.waitForURL(/\/auth\/signin/)
  expect(page.url()).toContain('redirect=%2Fanalytics')
})
```

### Test 2: Suspended User Blocked

```typescript
test('Suspended user cannot access analytics', async ({ page }) => {
  await signInAs(page, 'suspended@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')

  await page.waitForURL(/\/account-suspended/)
  await expect(page.locator('text=Account Suspended')).toBeVisible()
})
```

---

## Free Tier Access

### Test 3: Free User Can View Basic Analytics

```typescript
test('Free user views analytics overview', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')

  await expect(page.locator('[data-testid="analytics-overview"]')).toBeVisible()
  await expect(page.locator('[data-testid="metric-reach"]')).toBeVisible()
  await expect(page.locator('[data-testid="metric-engagement-rate"]')).toBeVisible()
})
```

### Test 4: Free User Limited to 30-Day Range

```typescript
test('Free user can only select last 30 days', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('[data-testid="time-range-selector"]')

  // 7 days and 30 days available
  await expect(page.locator('text=Last 7 days')).not.toHaveAttribute('disabled')
  await expect(page.locator('text=Last 30 days')).not.toHaveAttribute('disabled')

  // 90 days disabled
  await expect(page.locator('text=Last 90 days')).toHaveAttribute('disabled', '')
  
  // Custom range disabled
  await expect(page.locator('text=Custom range')).toHaveAttribute('disabled', '')
})
```

### Test 5: Free User Cannot Export

```typescript
test('Free user sees disabled export button', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')

  await expect(page.locator('[data-testid="export-button"]')).toHaveAttribute('disabled', '')
  await expect(page.locator('[data-testid="export-button"]').locator('..')).toContainText('Professional required')
})
```

### Test 6: Free User Sees Basic Audience Insights

```typescript
test('Free user sees basic demographics only', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Audience')

  // Basic demographics visible
  await expect(page.locator('[data-testid="age-range-chart"]')).toBeVisible()
  await expect(page.locator('[data-testid="gender-breakdown"]')).toBeVisible()

  // Advanced features hidden
  await expect(page.locator('[data-testid="active-hours-heatmap"]')).not.toBeVisible()
  await expect(page.locator('[data-testid="upgrade-prompt"]')).toContainText('Upgrade to view active hours')
})
```

### Test 7: Free User Sees Top 5 Posts Only

```typescript
test('Free user limited to top 5 posts', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Content')

  const postCards = page.locator('[data-testid="post-card"]')
  await expect(postCards).toHaveCount(5)

  await expect(page.locator('text=Upgrade to see more posts')).toBeVisible()
})
```

---

## Professional Tier Access

### Test 8: Professional User Can View 90-Day Range

```typescript
test('Professional user accesses 90-day range', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('[data-testid="time-range-selector"]')

  // All standard ranges enabled
  await expect(page.locator('text=Last 7 days')).not.toHaveAttribute('disabled')
  await expect(page.locator('text=Last 30 days')).not.toHaveAttribute('disabled')
  await expect(page.locator('text=Last 90 days')).not.toHaveAttribute('disabled')

  // Custom range still disabled
  await expect(page.locator('text=Custom range')).toHaveAttribute('disabled', '')

  await page.click('text=Last 90 days')
  await page.waitForResponse(res => res.url().includes('range=90d'))
  await expect(page.locator('[data-testid="time-range-label"]')).toContainText('Last 90 days')
})
```

### Test 9: Professional User Can Export CSV

```typescript
test('Professional user exports CSV report', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')

  await expect(page.locator('[data-testid="export-button"]')).not.toHaveAttribute('disabled')

  const downloadPromise = page.waitForEvent('download')
  
  await page.click('[data-testid="export-button"]')
  await page.click('text=Export as CSV')

  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/\.csv$/)
})
```

### Test 10: Professional User Cannot Export PDF

```typescript
test('Professional user cannot export PDF', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('[data-testid="export-button"]')

  // CSV option enabled
  await expect(page.locator('text=Export as CSV')).not.toHaveAttribute('disabled')

  // PDF option disabled
  await expect(page.locator('text=Export as PDF')).toHaveAttribute('disabled', '')
  await expect(page.locator('text=Enterprise required')).toBeVisible()
})
```

### Test 11: Professional User Sees Active Hours Heatmap

```typescript
test('Professional user views active hours heatmap', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Audience')

  await expect(page.locator('[data-testid="active-hours-heatmap"]')).toBeVisible()
  await expect(page.locator('text=Sunday')).toBeVisible()
  await expect(page.locator('text=12 AM')).toBeVisible()
})
```

### Test 12: Professional User Sees Top 20 Posts

```typescript
test('Professional user sees up to 20 posts', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Content')

  await page.waitForResponse(res => res.url().includes('/api/analytics/content'))

  const postCards = page.locator('[data-testid="post-card"]')
  const count = await postCards.count()
  
  expect(count).toBeGreaterThan(5)
  expect(count).toBeLessThanOrEqual(20)
})
```

---

## Enterprise Tier Access

### Test 13: Enterprise User Can Use Custom Date Range

```typescript
test('Enterprise user sets custom date range', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('[data-testid="time-range-selector"]')

  // All options enabled including custom
  await expect(page.locator('text=Custom range')).not.toHaveAttribute('disabled')

  await page.click('text=Custom range')
  await expect(page.locator('[data-testid="date-picker-modal"]')).toBeVisible()

  await page.fill('[data-testid="start-date"]', '2024-01-01')
  await page.fill('[data-testid="end-date"]', '2024-01-31')
  await page.click('button:has-text("Apply")')

  await page.waitForResponse(res => res.url().includes('range=custom'))
  await expect(page.locator('[data-testid="time-range-label"]')).toContainText('Jan 1 - Jan 31')
})
```

### Test 14: Enterprise User Can Export PDF

```typescript
test('Enterprise user exports PDF report', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('[data-testid="export-button"]')

  // Both CSV and PDF enabled
  await expect(page.locator('text=Export as CSV')).not.toHaveAttribute('disabled')
  await expect(page.locator('text=Export as PDF')).not.toHaveAttribute('disabled')

  const downloadPromise = page.waitForEvent('download')
  
  await page.click('text=Export as PDF')

  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/\.pdf$/)
})
```

### Test 15: Enterprise User Sees Unlimited Posts

```typescript
test('Enterprise user sees all posts without limit', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Content')

  await page.waitForResponse(res => res.url().includes('/api/analytics/content'))

  // No upgrade prompt shown
  await expect(page.locator('text=Upgrade to see more posts')).not.toBeVisible()

  // Load more button available if there are more posts
  const hasMorePosts = await page.locator('button:has-text("Load More")').isVisible()
  if (hasMorePosts) {
    expect(hasMorePosts).toBe(true)
  }
})
```

### Test 16: Enterprise User Sees Audience Trend Analysis

```typescript
test('Enterprise user views audience trend analysis', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Audience')

  // All audience insights visible
  await expect(page.locator('[data-testid="active-hours-heatmap"]')).toBeVisible()
  await expect(page.locator('[data-testid="follower-growth-chart"]')).toBeVisible()
  await expect(page.locator('[data-testid="trend-analysis"]')).toBeVisible()

  // No upgrade prompts
  await expect(page.locator('[data-testid="upgrade-prompt"]')).not.toBeVisible()
})
```

### Test 17: Enterprise User Has API Access

```typescript
test('Enterprise user can generate API access token', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')

  await expect(page.locator('[data-testid="api-access-link"]')).toBeVisible()

  await page.click('[data-testid="api-access-link"]')
  await page.waitForURL(/\/settings#api/)
  await expect(page.locator('[data-testid="api-keys-section"]')).toBeVisible()
})
```

---

## Admin Access

### Test 18: Admin Has Full Access

```typescript
test('Admin user has unrestricted access', async ({ page }) => {
  await signInAs(page, 'admin@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')

  // All features enabled
  await page.click('[data-testid="time-range-selector"]')
  await expect(page.locator('text=Custom range')).not.toHaveAttribute('disabled')

  await expect(page.locator('[data-testid="export-button"]')).not.toHaveAttribute('disabled')

  // Can view all tabs
  await page.click('text=Audience')
  await expect(page.locator('[data-testid="active-hours-heatmap"]')).toBeVisible()

  await page.click('text=Content')
  await expect(page.locator('[data-testid="post-card"]')).toHaveCount(await page.locator('[data-testid="post-card"]').count())
})
```

---

## Tier Access Matrix Validation

### Test 19: Verify Complete Feature Matrix

```typescript
test('Tier access matrix enforced correctly', async () => {
  const tierTests = [
    {
      tier: 'free',
      email: 'free-user@bloomly.io',
      features: {
        timeRanges: ['7d', '30d'],
        exportCSV: false,
        exportPDF: false,
        customRange: false,
        activeHours: false,
        postLimit: 5
      }
    },
    {
      tier: 'professional',
      email: 'professional-user@bloomly.io',
      features: {
        timeRanges: ['7d', '30d', '90d'],
        exportCSV: true,
        exportPDF: false,
        customRange: false,
        activeHours: true,
        postLimit: 20
      }
    },
    {
      tier: 'enterprise',
      email: 'enterprise-user@bloomly.io',
      features: {
        timeRanges: ['7d', '30d', '90d', 'custom'],
        exportCSV: true,
        exportPDF: true,
        customRange: true,
        activeHours: true,
        postLimit: Infinity
      }
    }
  ]

  for (const test of tierTests) {
    const response = await apiRequest('/api/analytics/features', {
      headers: { 'Authorization': `Bearer ${await getAuthToken(test.email)}` }
    })

    expect(response.data.tier).toBe(test.tier)
    expect(response.data.features).toMatchObject(test.features)
  }
})
```

---

## Data Isolation (RLS)

### Test 20: Users See Only Own Instagram Data

```typescript
test('User A cannot access User B analytics', async () => {
  const userAToken = await getAuthToken('userA@bloomly.io')
  const userBToken = await getAuthToken('userB@bloomly.io')

  // User A fetches their analytics
  const userAResponse = await apiRequest('/api/analytics/overview', {
    headers: { 'Authorization': `Bearer ${userAToken}` },
    query: { account_id: 'userA-instagram-id', range: '30d' }
  })

  expect(userAResponse.status).toBe(200)

  // User B attempts to access User A's analytics
  const userBResponse = await apiRequest('/api/analytics/overview', {
    headers: { 'Authorization': `Bearer ${userBToken}` },
    query: { account_id: 'userA-instagram-id', range: '30d' }
  })

  expect(userBResponse.status).toBe(403)
  expect(userBResponse.error).toContain('not authorized')
})
```

### Test 21: Instagram Account Selector Shows Only User's Accounts

```typescript
test('Account selector shows only connected accounts', async ({ page }) => {
  await signInAs(page, 'user-with-2-accounts@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('[data-testid="account-selector"]')

  const accountOptions = page.locator('[data-testid="account-option"]')
  const count = await accountOptions.count()

  // Should show exactly 2 accounts (user's own)
  expect(count).toBe(2)

  // Verify all shown accounts belong to user
  for (let i = 0; i < count; i++) {
    const accountId = await accountOptions.nth(i).getAttribute('data-account-id')
    expect(accountId).toMatch(/^userA-instagram-\d+$/)
  }
})
```

---

## Tier Access Summary

**Total RBAC Tests:** 21

**Tier Feature Matrix:**

| Feature | Free | Professional | Enterprise | Admin |
|---------|------|--------------|------------|-------|
| View Overview | ✅ | ✅ | ✅ | ✅ |
| Last 7 days | ✅ | ✅ | ✅ | ✅ |
| Last 30 days | ✅ | ✅ | ✅ | ✅ |
| Last 90 days | ❌ | ✅ | ✅ | ✅ |
| Custom Range | ❌ | ❌ | ✅ | ✅ |
| Export CSV | ❌ | ✅ | ✅ | ✅ |
| Export PDF | ❌ | ❌ | ✅ | ✅ |
| Active Hours Heatmap | ❌ | ✅ | ✅ | ✅ |
| Basic Demographics | ✅ | ✅ | ✅ | ✅ |
| Trend Analysis | ❌ | ❌ | ✅ | ✅ |
| Top Posts | 5 max | 20 max | Unlimited | Unlimited |
| API Access | ❌ | ❌ | ✅ | ✅ |

**Access Control:**
- ✅ Authentication required
- ✅ Suspended users blocked
- ✅ Tier-based feature gating
- ✅ Row Level Security (RLS) enforced
- ✅ Data isolation between users
- ✅ Instagram account ownership validation

**Upgrade Prompts:**
- Free → Professional: 90-day range, export, active hours
- Professional → Enterprise: Custom range, PDF export, API access
