# Analytics Page - Navigation Test Cases

**Test Suite:** Analytics Navigation
**Page:** `/analytics`
**Purpose:** Validate all navigation paths to/from/within analytics page

## Entry Points

### Test 1: Navigate from Dashboard

```typescript
test('User navigates to analytics from dashboard', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/dashboard')
  await page.waitForSelector('[data-testid="dashboard-overview"]')

  await page.click('text=View Analytics')

  await page.waitForURL(/\/analytics/)
  expect(page.url()).toBe('http://localhost:3060/analytics')
  await expect(page.locator('[data-testid="analytics-overview"]')).toBeVisible()
})
```

### Test 2: Navigate from Header Menu

```typescript
test('User navigates to analytics from header', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/dashboard')

  await page.click('[data-testid="header-nav-analytics"]')

  await page.waitForURL(/\/analytics/)
  await expect(page.locator('[data-testid="analytics-overview"]')).toBeVisible()
})
```

### Test 3: Direct URL Access

```typescript
test('User accesses analytics via direct URL', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')

  await expect(page.locator('[data-testid="analytics-overview"]')).toBeVisible()
  await expect(page.locator('[data-testid="performance-metrics"]')).toBeVisible()
})
```

### Test 4: Navigate from Projects (Post Performance)

```typescript
test('User navigates to analytics from published post', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"][data-status="published"]')

  await page.click('[data-testid="project-card"][data-status="published"]').first()
  await page.click('text=View Performance')

  await page.waitForURL(/\/analytics/)
  // Should show analytics filtered to this post
  expect(page.url()).toContain('post=')
})
```

---

## Exit Points

### Test 5: Navigate to Dashboard

```typescript
test('User navigates from analytics to dashboard', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="analytics-overview"]')

  await page.click('[data-testid="header-nav-dashboard"]')

  await page.waitForURL(/\/dashboard/)
  await expect(page.locator('[data-testid="dashboard-overview"]')).toBeVisible()
})
```

### Test 6: Navigate to Settings (Connect Instagram)

```typescript
test('User navigates to settings to connect Instagram', async ({ page }) => {
  await signInAs(page, 'user-without-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="no-instagram-prompt"]')

  await page.click('button:has-text("Connect Instagram")')

  await page.waitForURL(/\/settings#instagram/)
  await expect(page.locator('[data-testid="instagram-section"]')).toBeVisible()
})
```

### Test 7: Navigate to Upgrade Page

```typescript
test('User navigates to upgrade from tier limit prompt', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('[data-testid="time-range-selector"]')
  await page.click('text=Last 90 days')

  // Upgrade modal appears
  await page.click('button:has-text("Upgrade to Professional")')

  await page.waitForURL(/\/settings#subscription/)
  await expect(page.locator('[data-testid="subscription-section"]')).toBeVisible()
})
```

### Test 8: Navigate to Projects (Create Post)

```typescript
test('User navigates to projects from analytics insight', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Content')
  await page.waitForSelector('[data-testid="best-posting-times"]')

  await page.click('button:has-text("Create Post for This Time")')

  await page.waitForURL(/\/editor/)
  await expect(page.locator('[data-testid="canvas-editor"]')).toBeVisible()
})
```

---

## Internal Tab Navigation

### Test 9: Switch to Engagement Tab

```typescript
test('User switches to engagement tab', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="analytics-tabs"]')

  await page.click('[role="tab"]:has-text("Engagement")')

  await page.waitForURL(/\/analytics\?view=engagement/)
  await expect(page.locator('[data-testid="engagement-section"]')).toBeVisible()
  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Engagement')
})
```

### Test 10: Switch to Audience Tab

```typescript
test('User switches to audience tab', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')

  await page.click('[role="tab"]:has-text("Audience")')

  await page.waitForURL(/\/analytics\?view=audience/)
  await expect(page.locator('[data-testid="audience-section"]')).toBeVisible()
  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Audience')
})
```

### Test 11: Switch to Content Tab

```typescript
test('User switches to content tab', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')

  await page.click('[role="tab"]:has-text("Content")')

  await page.waitForURL(/\/analytics\?view=content/)
  await expect(page.locator('[data-testid="content-section"]')).toBeVisible()
  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Content')
})
```

### Test 12: Overview Tab is Default

```typescript
test('Overview tab is default active tab', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')

  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Overview')
  await expect(page.locator('[data-testid="analytics-overview"]')).toBeVisible()
})
```

---

## URL Parameter Handling

### Test 13: Load with Account Parameter

```typescript
test('Analytics loads with account query parameter', async ({ page }) => {
  await signInAs(page, 'user-with-2-ig-accounts@bloomly.io')
  
  const accountId = 'instagram-account-id-2'
  await page.goto(`http://localhost:3060/analytics?account=${accountId}`)

  await page.waitForResponse(res => 
    res.url().includes('/api/analytics/overview') && 
    res.url().includes(`account=${accountId}`)
  )

  await expect(page.locator('[data-testid="selected-account-name"]')).not.toBeEmpty()
})
```

### Test 14: Load with Range Parameter

```typescript
test('Analytics loads with range query parameter', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics?range=7d')

  await page.waitForResponse(res => 
    res.url().includes('/api/analytics/overview') && 
    res.url().includes('range=7d')
  )

  await expect(page.locator('[data-testid="time-range-label"]')).toContainText('Last 7 days')
})
```

### Test 15: Load with View Parameter

```typescript
test('Analytics loads with view query parameter', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics?view=engagement')

  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Engagement')
  await expect(page.locator('[data-testid="engagement-section"]')).toBeVisible()
})
```

### Test 16: Invalid View Parameter Defaults to Overview

```typescript
test('Invalid view parameter defaults to overview', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics?view=invalid')

  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Overview')
  await expect(page.locator('[data-testid="analytics-overview"]')).toBeVisible()
})
```

---

## Browser Navigation

### Test 17: Browser Back Button

```typescript
test('Browser back returns to previous page', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/dashboard')
  await page.click('text=View Analytics')
  await page.waitForURL(/\/analytics/)

  await page.goBack()

  await page.waitForURL(/\/dashboard/)
  await expect(page.locator('[data-testid="dashboard-overview"]')).toBeVisible()
})
```

### Test 18: Browser Forward Button

```typescript
test('Browser forward returns to analytics', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/dashboard')
  await page.click('text=View Analytics')
  await page.waitForURL(/\/analytics/)
  await page.goBack()
  await page.waitForURL(/\/dashboard/)

  await page.goForward()

  await page.waitForURL(/\/analytics/)
  await expect(page.locator('[data-testid="analytics-overview"]')).toBeVisible()
})
```

### Test 19: Browser Refresh Preserves State

```typescript
test('Browser refresh preserves selected tab and range', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('[role="tab"]:has-text("Engagement")')
  await page.click('[data-testid="time-range-selector"]')
  await page.click('text=Last 7 days')

  await page.reload()

  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Engagement')
  await expect(page.locator('[data-testid="time-range-label"]')).toContainText('Last 7 days')
})
```

---

## Account Switching Navigation

### Test 20: Switch Account Updates URL

```typescript
test('Switching account updates URL parameter', async ({ page }) => {
  await signInAs(page, 'user-with-2-ig-accounts@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="account-selector"]')

  await page.click('[data-testid="account-selector"]')
  await page.click('[data-testid="account-option"]').nth(1)

  await page.waitForURL(/\/analytics\?.*account=/)
  expect(page.url()).toContain('account=')
})
```

---

## Modal Navigation

### Test 21: Open Export Modal

```typescript
test('Export button opens modal', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('[data-testid="export-button"]')

  await expect(page.locator('[data-testid="export-modal"]')).toBeVisible()
  await expect(page.locator('text=Export Analytics Report')).toBeVisible()
})
```

### Test 22: Close Export Modal with Escape

```typescript
test('Escape key closes export modal', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('[data-testid="export-button"]')
  await expect(page.locator('[data-testid="export-modal"]')).toBeVisible()

  await page.keyboard.press('Escape')

  await expect(page.locator('[data-testid="export-modal"]')).not.toBeVisible()
})
```

### Test 23: Open Date Picker Modal

```typescript
test('Custom range opens date picker modal', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics')
  await page.click('[data-testid="time-range-selector"]')
  await page.click('text=Custom range')

  await expect(page.locator('[data-testid="date-picker-modal"]')).toBeVisible()
  await expect(page.locator('text=Select Date Range')).toBeVisible()
})
```

---

## Deep Linking

### Test 24: Deep Link to Engagement with 7-Day Range

```typescript
test('Deep link to engagement tab with 7-day range', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics?view=engagement&range=7d')

  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Engagement')
  await expect(page.locator('[data-testid="time-range-label"]')).toContainText('Last 7 days')
  await expect(page.locator('[data-testid="engagement-section"]')).toBeVisible()
})
```

### Test 25: Deep Link to Specific Account and Content Tab

```typescript
test('Deep link to content tab with specific account', async ({ page }) => {
  await signInAs(page, 'user-with-2-ig-accounts@bloomly.io')
  
  const accountId = 'instagram-account-id-2'
  await page.goto(`http://localhost:3060/analytics?view=content&account=${accountId}`)

  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Content')
  await page.waitForResponse(res => res.url().includes(`account=${accountId}`))
})
```

---

## Post-Specific Navigation

### Test 26: Navigate to Specific Post Analytics

```typescript
test('Navigate to analytics for specific post', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  const postId = 'published-post-id'
  await page.goto(`http://localhost:3060/analytics?post=${postId}`)

  await expect(page.locator('[data-testid="post-detail-analytics"]')).toBeVisible()
  await expect(page.locator('[data-testid="post-image"]')).toBeVisible()
  await expect(page.locator('[data-testid="post-metrics"]')).toBeVisible()
})
```

### Test 27: Return to Overall Analytics from Post View

```typescript
test('Return to overall analytics from post view', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await page.goto('http://localhost:3060/analytics?post=post-id')
  await page.waitForSelector('[data-testid="post-detail-analytics"]')

  await page.click('button:has-text("View Overall Analytics")')

  await page.waitForURL('http://localhost:3060/analytics')
  expect(page.url()).not.toContain('post=')
  await expect(page.locator('[data-testid="analytics-overview"]')).toBeVisible()
})
```

---

## Navigation Summary

**Total Navigation Tests:** 27

**Entry Points (4):**
- Dashboard → Analytics
- Header menu → Analytics
- Direct URL
- Projects (post) → Analytics

**Exit Points (4):**
- Analytics → Dashboard
- Analytics → Settings (Instagram)
- Analytics → Settings (Upgrade)
- Analytics → Editor (Create post)

**Internal Navigation (4):**
- Tab switching (Overview, Engagement, Audience, Content)

**URL Parameters (4):**
- Account parameter
- Range parameter
- View parameter
- Invalid parameter handling

**Browser Navigation (3):**
- Back button
- Forward button
- Refresh preserves state

**Account Switching (1):**
- Switch account updates URL

**Modal Navigation (3):**
- Export modal
- Date picker modal
- Modal dismissal

**Deep Linking (2):**
- Multiple parameters combined
- Account + view combination

**Post-Specific (2):**
- Navigate to post analytics
- Return to overall analytics

**Navigation Patterns:**
- URL state preservation on refresh
- Query parameter management
- Modal focus trapping
- Breadcrumb navigation
- Tab state synchronization
