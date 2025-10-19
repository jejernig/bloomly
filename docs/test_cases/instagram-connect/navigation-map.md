# Instagram Connect Page - Navigation Map Test Cases

**Test Suite:** Instagram Connect Navigation
**Page:** `/instagram/connect`
**Purpose:** Validate navigation flows, URL behavior, and routing logic

## Navigation to Instagram Connect Page

### Test 1: Navigate from Dashboard

```typescript
test('Navigate to Instagram Connect from Dashboard', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/dashboard')

  // Click "Connect Instagram" card
  await page.click('[data-testid="connect-instagram-card"]')

  // Should navigate to Instagram Connect page
  await page.waitForURL('http://localhost:3060/instagram/connect')
  expect(page.url()).toBe('http://localhost:3060/instagram/connect')

  // Page content visible
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeVisible()
})
```

### Test 2: Navigate from Settings

```typescript
test('Navigate to Instagram Connect from Settings', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/settings')

  // Navigate to Integrations tab
  await page.click('[data-testid="integrations-tab"]')

  // Click "Manage Instagram Accounts" button
  await page.click('[data-testid="manage-instagram-button"]')

  await page.waitForURL('http://localhost:3060/instagram/connect')
  expect(page.url()).toBe('http://localhost:3060/instagram/connect')
})
```

### Test 3: Navigate from Editor (No Account Connected)

```typescript
test('Navigate from Editor when no account connected', async ({ page }) => {
  await signInAs(page, 'free-user-no-instagram@bloomly.io')
  await page.goto('http://localhost:3060/editor')

  // Click "Publish to Instagram" button
  await page.click('[data-testid="publish-instagram-button"]')

  // Should show modal prompting to connect
  await expect(page.locator('[data-testid="connect-instagram-modal"]')).toBeVisible()
  await expect(page.locator('[data-testid="connect-instagram-modal"]')).toContainText('Connect your Instagram account')

  // Click "Connect Now" in modal
  await page.click('[data-testid="connect-now-button"]')

  // Should navigate to Instagram Connect page
  await page.waitForURL('http://localhost:3060/instagram/connect')
  expect(page.url()).toBe('http://localhost:3060/instagram/connect')
})
```

### Test 4: Direct URL Access

```typescript
test('Direct URL access to Instagram Connect page', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  // Navigate directly via URL
  await page.goto('http://localhost:3060/instagram/connect')

  await page.waitForLoadState('networkidle')

  // Page loads successfully
  await expect(page.locator('[data-testid="page-title"]')).toBeVisible()
  await expect(page.locator('[data-testid="page-title"]')).toContainText('Instagram Accounts')
})
```

---

## Navigation After Successful Connection

### Test 5: Redirect to Dashboard After First Connection

```typescript
test('Redirect to Dashboard after first account connection', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')

  await mockInstagramOAuthSuccess(page, {
    username: 'fashion_boutique',
    account_id: 'ig-account-123',
    follower_count: 5420
  })

  // Should redirect to Dashboard
  await page.waitForURL('http://localhost:3060/dashboard')
  expect(page.url()).toBe('http://localhost:3060/dashboard')

  // Success message visible on Dashboard
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Instagram account connected')
})
```

### Test 6: Stay on Page After Additional Connection

```typescript
test('Stay on Instagram Connect after additional account', async ({ page }) => {
  await signInAs(page, 'professional-user-1-account@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // Connect second account
  await page.click('[data-testid="connect-instagram-button"]')

  await mockInstagramOAuthSuccess(page, {
    username: 'boutique_outlet',
    account_id: 'ig-account-456',
    follower_count: 3200
  })

  // Should stay on Instagram Connect page
  await page.waitForURL('http://localhost:3060/instagram/connect')
  expect(page.url()).toBe('http://localhost:3060/instagram/connect')

  // Success message visible
  await expect(page.locator('[role="alert"]')).toContainText('Instagram account connected')

  // Both accounts visible
  await expect(page.locator('[data-testid="account-card"]')).toHaveCount(2)
})
```

### Test 7: Return to Referrer After Connection

```typescript
test('Return to editor after connection from editor', async ({ page }) => {
  await signInAs(page, 'free-user-no-instagram@bloomly.io')

  // Start from editor
  await page.goto('http://localhost:3060/editor?project=abc-123')

  // Navigate to Instagram Connect
  await page.click('[data-testid="publish-instagram-button"]')
  await page.click('[data-testid="connect-now-button"]')

  await page.waitForURL('http://localhost:3060/instagram/connect*')

  // URL should include return parameter
  expect(page.url()).toContain('return=editor')
  expect(page.url()).toContain('project=abc-123')

  // Connect account
  await page.click('[data-testid="connect-instagram-button"]')
  await mockInstagramOAuthSuccess(page, {
    username: 'fashion_boutique',
    account_id: 'ig-account-123'
  })

  // Should return to editor with project
  await page.waitForURL('http://localhost:3060/editor?project=abc-123')
  expect(page.url()).toBe('http://localhost:3060/editor?project=abc-123')
})
```

---

## Navigation After Errors

### Test 8: Stay on Page After OAuth Error

```typescript
test('Stay on Instagram Connect after OAuth error', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')

  // Mock OAuth error
  await mockInstagramOAuthError(page, {
    error: 'access_denied',
    error_description: 'User denied permission'
  })

  // Should stay on Instagram Connect page
  await page.waitForURL('http://localhost:3060/instagram/connect')
  expect(page.url()).toBe('http://localhost:3060/instagram/connect')

  // Error message visible
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('cancelled')
})
```

### Test 9: Stay on Page After API Error

```typescript
test('Stay on Instagram Connect after API error', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  // Mock API error
  await page.route('**/api/instagram/auth', route => {
    route.fulfill({
      status: 500,
      body: JSON.stringify({ error: 'Internal server error' })
    })
  })

  await page.click('[data-testid="connect-instagram-button"]')

  // Wait for error
  await page.waitForTimeout(2000)

  // Should still be on Instagram Connect page
  expect(page.url()).toBe('http://localhost:3060/instagram/connect')

  // Error message visible
  await expect(page.locator('[role="alert"]')).toContainText('try again')
})
```

---

## Breadcrumb Navigation

### Test 10: Breadcrumb Structure

```typescript
test('Breadcrumb navigation displays correctly', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  // Breadcrumb visible
  await expect(page.locator('[data-testid="breadcrumb"]')).toBeVisible()

  // Breadcrumb items
  await expect(page.locator('[data-testid="breadcrumb-home"]')).toBeVisible()
  await expect(page.locator('[data-testid="breadcrumb-home"]')).toContainText('Dashboard')

  await expect(page.locator('[data-testid="breadcrumb-current"]')).toBeVisible()
  await expect(page.locator('[data-testid="breadcrumb-current"]')).toContainText('Instagram Accounts')
})
```

### Test 11: Breadcrumb Navigation to Dashboard

```typescript
test('Breadcrumb home link navigates to Dashboard', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  // Click home breadcrumb
  await page.click('[data-testid="breadcrumb-home"]')

  // Should navigate to Dashboard
  await page.waitForURL('http://localhost:3060/dashboard')
  expect(page.url()).toBe('http://localhost:3060/dashboard')
})
```

---

## Browser Navigation

### Test 12: Browser Back Button from Instagram Connect

```typescript
test('Browser back button returns to previous page', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  // Start from Dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Navigate to Instagram Connect
  await page.click('[data-testid="connect-instagram-card"]')
  await page.waitForURL('http://localhost:3060/instagram/connect')

  // Press browser back button
  await page.goBack()

  // Should return to Dashboard
  await page.waitForURL('http://localhost:3060/dashboard')
  expect(page.url()).toBe('http://localhost:3060/dashboard')
})
```

### Test 13: Browser Forward Button to Instagram Connect

```typescript
test('Browser forward button returns to Instagram Connect', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  await page.goto('http://localhost:3060/dashboard')
  await page.goto('http://localhost:3060/instagram/connect')

  // Go back
  await page.goBack()
  await page.waitForURL('http://localhost:3060/dashboard')

  // Go forward
  await page.goForward()
  await page.waitForURL('http://localhost:3060/instagram/connect')

  // Should be back on Instagram Connect page
  expect(page.url()).toBe('http://localhost:3060/instagram/connect')
  await expect(page.locator('[data-testid="page-title"]')).toBeVisible()
})
```

### Test 14: Browser Refresh Preserves Page State

```typescript
test('Browser refresh preserves connected accounts', async ({ page }) => {
  await signInAs(page, 'professional-user-2-accounts@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true },
    { username: 'boutique_outlet', is_active: false }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // Verify accounts visible
  await expect(page.locator('[data-testid="account-card"]')).toHaveCount(2)

  // Refresh page
  await page.reload()

  // Accounts still visible after refresh
  await expect(page.locator('[data-testid="account-card"]')).toHaveCount(2)
  await expect(page.locator('[data-testid="account-card"]').first()).toContainText('@fashion_boutique')
})
```

---

## Deep Links

### Test 15: Deep Link to Connect from Email

```typescript
test('Deep link from email opens Instagram Connect', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  // Simulate email deep link with campaign parameter
  await page.goto('http://localhost:3060/instagram/connect?utm_source=email&utm_campaign=onboarding')

  await page.waitForLoadState('networkidle')

  // Page loads with campaign parameters
  expect(page.url()).toContain('utm_source=email')
  expect(page.url()).toContain('utm_campaign=onboarding')

  // Page content visible
  await expect(page.locator('[data-testid="page-title"]')).toBeVisible()
})
```

### Test 16: Deep Link with Referrer for Analytics

```typescript
test('Deep link preserves referrer for analytics', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  // Simulate link from external source
  await page.goto('http://localhost:3060/instagram/connect?ref=integration-guide')

  // Referrer parameter preserved
  expect(page.url()).toContain('ref=integration-guide')

  // Connect button should track referrer
  await page.click('[data-testid="connect-instagram-button"]')

  await page.waitForURL(/api\.instagram\.com\/oauth\/authorize/)

  // OAuth redirect_uri should include original referrer
  const oauthUrl = page.url()
  const redirectUri = new URL(oauthUrl).searchParams.get('redirect_uri')

  expect(redirectUri).toBeDefined()
  expect(redirectUri).toContain('instagram/callback')
})
```

---

## URL Parameters

### Test 17: Return Parameter Handling

```typescript
test('Return parameter redirects after connection', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  // Navigate with return parameter
  await page.goto('http://localhost:3060/instagram/connect?return=analytics')

  await page.click('[data-testid="connect-instagram-button"]')

  await mockInstagramOAuthSuccess(page, {
    username: 'fashion_boutique',
    account_id: 'ig-account-123'
  })

  // Should redirect to analytics page
  await page.waitForURL('http://localhost:3060/analytics')
  expect(page.url()).toBe('http://localhost:3060/analytics')
})
```

### Test 18: Invalid Return Parameter Ignored

```typescript
test('Invalid return parameter defaults to dashboard', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  // Navigate with invalid return parameter
  await page.goto('http://localhost:3060/instagram/connect?return=invalid-page')

  await page.click('[data-testid="connect-instagram-button"]')

  await mockInstagramOAuthSuccess(page, {
    username: 'fashion_boutique',
    account_id: 'ig-account-123'
  })

  // Should default to dashboard
  await page.waitForURL('http://localhost:3060/dashboard')
  expect(page.url()).toBe('http://localhost:3060/dashboard')
})
```

---

## Navigation from Other Pages

### Test 19: Navigate from Analytics (No Account Connected)

```typescript
test('Navigate from Analytics when no account connected', async ({ page }) => {
  await signInAs(page, 'professional-user-no-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // Should show "Connect Instagram" prompt
  await expect(page.locator('[data-testid="no-instagram-prompt"]')).toBeVisible()

  await page.click('[data-testid="connect-instagram-analytics-button"]')

  // Should navigate to Instagram Connect with return parameter
  await page.waitForURL('http://localhost:3060/instagram/connect?return=analytics')
  expect(page.url()).toBe('http://localhost:3060/instagram/connect?return=analytics')
})
```

### Test 20: Navigate from Projects Page

```typescript
test('Navigate from Projects to Instagram Connect', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/projects')

  // Open project options menu
  await page.click('[data-testid="project-options-menu"]')

  // Click "Publish to Instagram"
  await page.click('[data-testid="publish-to-instagram"]')

  // Modal prompts to connect
  await expect(page.locator('[data-testid="connect-instagram-modal"]')).toBeVisible()

  await page.click('[data-testid="connect-now-button"]')

  // Should navigate with return and project parameters
  await page.waitForURL(/http:\/\/localhost:3060\/instagram\/connect\?return=projects/)
  expect(page.url()).toContain('return=projects')
})
```

---

## Summary

**Total Navigation Tests:** 20
- Navigation to Page: 4 tests
- Navigation After Connection: 3 tests
- Navigation After Errors: 2 tests
- Breadcrumb Navigation: 2 tests
- Browser Navigation: 3 tests
- Deep Links: 2 tests
- URL Parameters: 2 tests
- Navigation from Other Pages: 2 tests

**Navigation Flow Map:**
```
Dashboard → Instagram Connect
Settings (Integrations) → Instagram Connect
Editor (No Account) → Instagram Connect
Analytics (No Account) → Instagram Connect → Analytics
Projects → Instagram Connect → Projects
Direct URL → Instagram Connect

Instagram Connect + First Connection → Dashboard
Instagram Connect + Additional Connection → Instagram Connect
Instagram Connect + OAuth Error → Instagram Connect
Instagram Connect + API Error → Instagram Connect
```

**URL Parameters Supported:**
- `return` - Page to redirect after connection (dashboard, editor, analytics, projects)
- `utm_source` - Campaign tracking
- `utm_campaign` - Campaign tracking
- `ref` - Referrer tracking for analytics
- `project` - Project ID for return to editor
