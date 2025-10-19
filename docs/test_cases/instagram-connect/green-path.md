# Instagram Connect Page - Green Path Test Cases

**Test Suite:** Instagram Connect Happy Path
**Page:** `/instagram/connect`
**Purpose:** Validate successful Instagram account connection and management

## First Account Connection

### Test 1: User Connects First Instagram Account

```typescript
test('User successfully connects first Instagram account', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  // Click "Connect Instagram" button
  await page.click('[data-testid="connect-instagram-button"]')

  // Should redirect to Instagram OAuth (mocked)
  await page.waitForURL(/api\.instagram\.com\/oauth\/authorize/)

  // Mock Instagram OAuth approval
  await mockInstagramOAuthSuccess(page, {
    username: 'fashion_boutique',
    account_id: 'ig-account-123',
    follower_count: 5420
  })

  // Should redirect back to app
  await page.waitForURL('http://localhost:3060/instagram/callback*')
  await page.waitForURL('http://localhost:3060/dashboard')

  // Success message displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Instagram account connected')
  await expect(page.locator('[role="alert"]')).toContainText('@fashion_boutique')
})
```

### Test 2: Connected Account Shows in Dashboard

```typescript
test('Connected Instagram account displayed in dashboard', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/dashboard')

  // Instagram account card visible
  await expect(page.locator('[data-testid="instagram-account-card"]')).toBeVisible()
  await expect(page.locator('[data-testid="instagram-username"]')).toContainText('@fashion_boutique')
  await expect(page.locator('[data-testid="instagram-followers"]')).toContainText('5,420')
  
  // Profile picture displayed
  await expect(page.locator('[data-testid="instagram-profile-picture"]')).toBeVisible()
})
```

---

## Multiple Account Connection (Professional Tier)

### Test 3: Professional User Connects Second Account

```typescript
test('Professional user connects second Instagram account', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  
  // First account already connected
  await mockConnectedAccount(page, {
    username: 'boutique_main',
    account_id: 'ig-account-1',
    follower_count: 3200
  })

  await page.goto('http://localhost:3060/instagram/connect')

  // Should show "Add Another Account" button
  await expect(page.locator('[data-testid="add-another-account-button"]')).toBeVisible()
  await expect(page.locator('text=/1 of 3 accounts connected/')).toBeVisible()

  // Connect second account
  await page.click('[data-testid="add-another-account-button"]')
  await mockInstagramOAuthSuccess(page, {
    username: 'boutique_outlet',
    account_id: 'ig-account-2',
    follower_count: 1800
  })

  await page.waitForURL('http://localhost:3060/dashboard')

  // Both accounts visible
  await expect(page.locator('[data-testid="instagram-account-card"]')).toHaveCount(2)
  await expect(page.locator('text=@boutique_main')).toBeVisible()
  await expect(page.locator('text=@boutique_outlet')).toBeVisible()
})
```

### Test 4: Professional User Connects Third Account

```typescript
test('Professional user connects third account (max limit)', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  
  // Two accounts already connected
  await mockConnectedAccounts(page, [
    { username: 'boutique_main', follower_count: 3200 },
    { username: 'boutique_outlet', follower_count: 1800 }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // Should show "Add Another Account" (1 slot left)
  await expect(page.locator('text=/2 of 3 accounts connected/')).toBeVisible()

  // Connect third account
  await page.click('[data-testid="add-another-account-button"]')
  await mockInstagramOAuthSuccess(page, {
    username: 'boutique_sale',
    account_id: 'ig-account-3',
    follower_count: 950
  })

  await page.waitForURL('http://localhost:3060/dashboard')

  // All 3 accounts visible
  await expect(page.locator('[data-testid="instagram-account-card"]')).toHaveCount(3)
  
  // "Add Another Account" button should be hidden (limit reached)
  await page.goto('http://localhost:3060/instagram/connect')
  expect(await page.locator('[data-testid="add-another-account-button"]').count()).toBe(0)
  await expect(page.locator('text=/3 of 3 accounts connected/')).toBeVisible()
})
```

---

## Account List Display

### Test 5: Account List Shows Correct Information

```typescript
test('Account list displays all account details', async ({ page }) => {
  await signInAs(page, 'user-with-multiple-accounts@bloomly.io')
  
  await mockConnectedAccounts(page, [
    { 
      username: 'fashion_boutique',
      follower_count: 5420,
      connected_at: '2025-01-10T10:30:00Z'
    },
    { 
      username: 'boutique_outlet',
      follower_count: 1800,
      connected_at: '2025-01-12T14:45:00Z'
    }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // First account
  const account1 = page.locator('[data-testid="instagram-account-card"]').nth(0)
  await expect(account1.locator('[data-testid="username"]')).toContainText('@fashion_boutique')
  await expect(account1.locator('[data-testid="followers"]')).toContainText('5,420')
  await expect(account1.locator('[data-testid="connected-date"]')).toContainText('Jan 10')

  // Second account
  const account2 = page.locator('[data-testid="instagram-account-card"]').nth(1)
  await expect(account2.locator('[data-testid="username"]')).toContainText('@boutique_outlet')
  await expect(account2.locator('[data-testid="followers"]')).toContainText('1,800')
  await expect(account2.locator('[data-testid="connected-date"]')).toContainText('Jan 12')
})
```

---

## Account Switching

### Test 6: User Switches Between Instagram Accounts

```typescript
test('User switches active Instagram account', async ({ page }) => {
  await signInAs(page, 'user-with-multiple-accounts@bloomly.io')
  
  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true },
    { username: 'boutique_outlet', is_active: false }
  ])

  await page.goto('http://localhost:3060/dashboard')

  // Active account displayed
  await expect(page.locator('[data-testid="active-instagram-account"]')).toContainText('@fashion_boutique')

  // Open account switcher dropdown
  await page.click('[data-testid="instagram-account-switcher"]')
  await expect(page.locator('[data-testid="account-dropdown"]')).toBeVisible()

  // Switch to second account
  await page.click('[data-testid="account-option-boutique_outlet"]')

  // Active account updated
  await expect(page.locator('[data-testid="active-instagram-account"]')).toContainText('@boutique_outlet')
  
  // Analytics refreshed for new account
  await expect(page.locator('[data-testid="instagram-stats"]')).toBeVisible()
})
```

### Test 7: Account Switcher Shows Checkmark on Active Account

```typescript
test('Active account marked in switcher dropdown', async ({ page }) => {
  await signInAs(page, 'user-with-multiple-accounts@bloomly.io')
  
  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true },
    { username: 'boutique_outlet', is_active: false }
  ])

  await page.goto('http://localhost:3060/dashboard')

  // Open switcher
  await page.click('[data-testid="instagram-account-switcher"]')

  // Active account has checkmark
  const activeOption = page.locator('[data-testid="account-option-fashion_boutique"]')
  await expect(activeOption.locator('[data-icon="check"]')).toBeVisible()

  // Inactive account no checkmark
  const inactiveOption = page.locator('[data-testid="account-option-boutique_outlet"]')
  expect(await inactiveOption.locator('[data-icon="check"]').count()).toBe(0)
})
```

---

## OAuth State Validation

### Test 8: OAuth State Token Validated

```typescript
test('OAuth state token validated on callback', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')

  // Capture state parameter from OAuth URL
  const oauthUrl = await page.waitForURL(/api\.instagram\.com\/oauth\/authorize/)
  const url = new URL(page.url())
  const state = url.searchParams.get('state')

  expect(state).toBeDefined()
  expect(state.length).toBeGreaterThan(20) // Strong CSRF token

  // Mock callback with matching state
  await page.goto(`http://localhost:3060/instagram/callback?code=auth-code-123&state=${state}`)

  // Should succeed
  await page.waitForURL('http://localhost:3060/dashboard')
  await expect(page.locator('[role="alert"]')).toContainText('connected')
})
```

---

## Token Exchange

### Test 9: Short-Lived Token Exchanged for Long-Lived

```typescript
test('OAuth code exchanged for long-lived token', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')

  // Mock Instagram OAuth
  await mockInstagramOAuthSuccess(page, {
    short_lived_token: 'short-token-123',
    long_lived_token: 'long-token-456',
    expires_in: 5184000 // 60 days
  })

  await page.waitForURL('http://localhost:3060/dashboard')

  // Verify long-lived token stored (via API check)
  const { data } = await supabase
    .from('instagram_accounts')
    .select('token_expires_at')
    .eq('user_id', 'free-user-id')
    .single()

  const expiresIn = data.token_expires_at - Date.now()
  const sixtyDays = 60 * 24 * 60 * 60 * 1000

  expect(expiresIn).toBeGreaterThan(sixtyDays - 1000) // ~60 days
  expect(expiresIn).toBeLessThan(sixtyDays + 1000)
})
```

---

## Success Messages

### Test 10: Success Toast Displayed on Connection

```typescript
test('Success toast shows account username', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')

  await mockInstagramOAuthSuccess(page, {
    username: 'my_boutique'
  })

  await page.waitForURL('http://localhost:3060/dashboard')

  // Success toast visible
  await expect(page.locator('[role="alert"][class*="toast"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Instagram account connected')
  await expect(page.locator('[role="alert"]')).toContainText('@my_boutique')

  // Toast auto-dismisses after 5 seconds
  await page.waitForTimeout(5500)
  expect(await page.locator('[role="alert"]').count()).toBe(0)
})
```

---

## Dashboard Integration

### Test 11: Instagram Stats Visible After Connection

```typescript
test('Instagram stats appear in dashboard after connection', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  // Before connection - no Instagram data
  await page.goto('http://localhost:3060/dashboard')
  expect(await page.locator('[data-testid="instagram-stats"]').count()).toBe(0)

  // Connect Instagram
  await page.goto('http://localhost:3060/instagram/connect')
  await page.click('[data-testid="connect-instagram-button"]')
  await mockInstagramOAuthSuccess(page, {
    username: 'fashion_boutique',
    follower_count: 5420
  })

  await page.waitForURL('http://localhost:3060/dashboard')

  // Instagram stats now visible
  await expect(page.locator('[data-testid="instagram-stats"]')).toBeVisible()
  await expect(page.locator('[data-testid="followers-count"]')).toContainText('5,420')
})
```

### Test 12: Analytics Page Enabled After Connection

```typescript
test('Analytics page accessible after Instagram connection', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  // Connect Instagram
  await page.goto('http://localhost:3060/instagram/connect')
  await page.click('[data-testid="connect-instagram-button"]')
  await mockInstagramOAuthSuccess(page, {
    username: 'fashion_boutique'
  })

  await page.waitForURL('http://localhost:3060/dashboard')

  // Navigate to analytics
  await page.click('a[href="/analytics"]')
  await page.waitForURL('http://localhost:3060/analytics')

  // Analytics data visible
  await expect(page.locator('[data-testid="engagement-chart"]')).toBeVisible()
  await expect(page.locator('[data-testid="audience-insights"]')).toBeVisible()
})
```

---

## Editor Integration

### Test 13: Instagram Publish Available After Connection

```typescript
test('Publish to Instagram enabled in editor', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  // Connect Instagram
  await page.goto('http://localhost:3060/instagram/connect')
  await page.click('[data-testid="connect-instagram-button"]')
  await mockInstagramOAuthSuccess(page, {
    username: 'fashion_boutique'
  })

  // Go to editor
  await page.goto('http://localhost:3060/editor')

  // Create a post
  await page.click('[data-testid="add-text-button"]')
  await page.fill('[data-testid="text-input"]', 'New collection!')

  // Publish button available
  await expect(page.locator('[data-testid="publish-instagram-button"]')).toBeVisible()
  await expect(page.locator('[data-testid="publish-instagram-button"]')).not.toBeDisabled()

  // Click publish
  await page.click('[data-testid="publish-instagram-button"]')

  // Publish modal shows connected account
  await expect(page.locator('[data-testid="publish-modal"]')).toBeVisible()
  await expect(page.locator('[data-testid="publish-account"]')).toContainText('@fashion_boutique')
})
```

---

## Token Refresh

### Test 14: Token Auto-Refresh Before Expiration

```typescript
test('Access token refreshed automatically', async ({ page }) => {
  await signInAs(page, 'user-with-expiring-token@bloomly.io')

  // Mock account with token expiring in 5 days
  await mockConnectedAccount(page, {
    username: 'fashion_boutique',
    access_token: 'old-token-123',
    token_expires_at: Date.now() + (5 * 24 * 60 * 60 * 1000) // 5 days
  })

  await page.goto('http://localhost:3060/dashboard')

  // Wait for auto-refresh (triggered on page load if <7 days remaining)
  await page.waitForTimeout(2000)

  // Verify token was refreshed
  const { data } = await supabase
    .from('instagram_accounts')
    .select('token_expires_at')
    .eq('user_id', 'user-with-expiring-token-id')
    .single()

  const newExpiresIn = data.token_expires_at - Date.now()
  const sixtyDays = 60 * 24 * 60 * 60 * 1000

  expect(newExpiresIn).toBeGreaterThan(sixtyDays - 1000) // Refreshed to ~60 days
})
```

---

## Account Disconnect

### Test 15: User Disconnects Instagram Account

```typescript
test('User successfully disconnects Instagram account', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  
  await mockConnectedAccount(page, {
    username: 'fashion_boutique',
    follower_count: 5420
  })

  await page.goto('http://localhost:3060/instagram/connect')

  // Click disconnect button
  await page.click('[data-testid="disconnect-button-fashion_boutique"]')

  // Confirmation modal appears
  await expect(page.locator('[data-testid="disconnect-modal"]')).toBeVisible()
  await expect(page.locator('[data-testid="disconnect-modal"]')).toContainText('Are you sure')
  await expect(page.locator('[data-testid="disconnect-modal"]')).toContainText('@fashion_boutique')

  // Confirm disconnect
  await page.click('[data-testid="confirm-disconnect-button"]')

  // Success message
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('disconnected')

  // Account card removed
  expect(await page.locator('[data-testid="instagram-account-card"]').count()).toBe(0)
  
  // "Connect Instagram" button visible again
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeVisible()
})
```

---

## Summary

**Total Green Path Tests:** 15

**Test Coverage:**
- ✅ First Account Connection: 2 tests
- ✅ Multiple Accounts (Pro): 2 tests
- ✅ Account List Display: 1 test
- ✅ Account Switching: 2 tests
- ✅ OAuth Security: 1 test (state validation)
- ✅ Token Exchange: 1 test
- ✅ Success Messages: 1 test
- ✅ Dashboard Integration: 2 tests
- ✅ Editor Integration: 1 test
- ✅ Token Refresh: 1 test
- ✅ Account Disconnect: 1 test

**Critical Flows Tested:**
- OAuth authorization flow
- Token exchange (short-lived → long-lived)
- Multi-account support with tier limits
- Account switching
- Token auto-refresh
- Dashboard and editor integration
- Account disconnection

**Success Criteria:**
- OAuth redirects work correctly
- Tokens stored encrypted
- Account data fetched and displayed
- Multi-account switching functional
- Token refresh before expiration
- Integration with dashboard, analytics, and editor
- Clean disconnection with token revocation
