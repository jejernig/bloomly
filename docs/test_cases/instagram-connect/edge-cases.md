# Instagram Connect Page - Edge Cases Test Cases

**Test Suite:** Instagram Connect Edge Cases
**Page:** `/instagram/connect`
**Purpose:** Validate error handling, tier limits, and edge scenarios

## OAuth Error Handling

### Test 1: User Denies Instagram Permission

```typescript
test('User declines Instagram permissions', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')
  await page.waitForURL(/api\.instagram\.com\/oauth\/authorize/)

  // Mock user declining permissions
  await mockInstagramOAuthError(page, {
    error: 'access_denied',
    error_reason: 'user_denied',
    error_description: 'The user denied your request'
  })

  // Should redirect back to connect page
  await page.waitForURL('http://localhost:3060/instagram/connect')

  // Error message displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Instagram connection cancelled')
  await expect(page.locator('[role="alert"]')).toContainText('You must grant permissions to connect')

  // Connect button still available
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeVisible()
})
```

### Test 2: Invalid OAuth Scope Requested

```typescript
test('Invalid OAuth scope handled gracefully', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.route('**/api/instagram/auth', route => {
    route.fulfill({
      status: 400,
      body: JSON.stringify({
        error: 'invalid_scope',
        error_description: 'The requested scope is invalid'
      })
    })
  })

  await page.click('[data-testid="connect-instagram-button"]')

  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Configuration error')
  await expect(page.locator('[role="alert"]')).toContainText('contact support')
})
```

### Test 3: Instagram Server Error During OAuth

```typescript
test('Instagram API unavailable during OAuth', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')

  // Mock Instagram server error
  await page.route(/api\.instagram\.com\/oauth\/authorize/, route => {
    route.fulfill({ status: 503 })
  })

  await page.waitForTimeout(2000)

  // Error message displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Instagram is temporarily unavailable')
  await expect(page.locator('[role="alert"]')).toContainText('try again later')
})
```

### Test 4: Malformed OAuth Callback Parameters

```typescript
test('Malformed OAuth callback rejected', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  // Navigate to callback with malformed parameters
  await page.goto('http://localhost:3060/instagram/callback?code=&state=')

  await page.waitForURL('http://localhost:3060/instagram/connect')

  // Error message displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Invalid callback parameters')
})
```

### Test 5: State Parameter Mismatch (CSRF Attack)

```typescript
test('CSRF attack prevented via state mismatch', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  // Valid code but mismatched state parameter
  await page.goto('http://localhost:3060/instagram/callback?code=valid-code-123&state=wrong-state-token')

  await page.waitForURL('http://localhost:3060/instagram/connect')

  // Security error displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Security validation failed')
  await expect(page.locator('[role="alert"]')).toContainText('Please try connecting again')
})
```

### Test 6: OAuth Timeout During Redirect

```typescript
test('OAuth timeout handled gracefully', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')

  // Mock timeout (no response from Instagram)
  await page.route(/api\.instagram\.com\/oauth\/authorize/, route => {
    // Never resolve
  })

  // Wait for timeout (30 seconds)
  await page.waitForTimeout(31000)

  // Timeout error displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Connection timed out')
})
```

---

## Tier Limit Enforcement

### Test 7: Free User Attempts Second Account Connection

```typescript
test('Free user blocked from connecting second account', async ({ page }) => {
  await signInAs(page, 'free-user-with-account@bloomly.io')

  // Mock existing connected account
  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // Should show account limit reached
  await expect(page.locator('[data-testid="account-limit-message"]')).toBeVisible()
  await expect(page.locator('[data-testid="account-limit-message"]')).toContainText('Account limit reached')
  await expect(page.locator('[data-testid="account-limit-message"]')).toContainText('Free plan: 1 account')

  // Connect button disabled
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeDisabled()

  // Upgrade prompt displayed
  await expect(page.locator('[data-testid="upgrade-prompt"]')).toBeVisible()
  await expect(page.locator('[data-testid="upgrade-button"]')).toBeVisible()
  await expect(page.locator('[data-testid="upgrade-button"]')).toContainText('Upgrade to Professional')
})
```

### Test 8: Professional User Attempts Fourth Account Connection

```typescript
test('Professional user blocked from connecting fourth account', async ({ page }) => {
  await signInAs(page, 'professional-user-3-accounts@bloomly.io')

  // Mock 3 existing connected accounts
  await mockConnectedAccounts(page, [
    { username: 'account_one', is_active: true },
    { username: 'account_two', is_active: false },
    { username: 'account_three', is_active: false }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // Should show account limit reached
  await expect(page.locator('[data-testid="account-limit-message"]')).toBeVisible()
  await expect(page.locator('[data-testid="account-limit-message"]')).toContainText('Account limit reached')
  await expect(page.locator('[data-testid="account-limit-message"]')).toContainText('Professional plan: 3 accounts')

  // Connect button disabled
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeDisabled()

  // Upgrade prompt for Enterprise
  await expect(page.locator('[data-testid="upgrade-prompt"]')).toBeVisible()
  await expect(page.locator('[data-testid="upgrade-button"]')).toContainText('Upgrade to Enterprise')
})
```

### Test 9: Enterprise User Connects Unlimited Accounts

```typescript
test('Enterprise user connects unlimited accounts', async ({ page }) => {
  await signInAs(page, 'enterprise-user-10-accounts@bloomly.io')

  // Mock 10 existing connected accounts
  await mockConnectedAccounts(page, Array.from({ length: 10 }, (_, i) => ({
    username: `account_${i + 1}`,
    is_active: i === 0
  })))

  await page.goto('http://localhost:3060/instagram/connect')

  // No limit message
  await expect(page.locator('[data-testid="account-limit-message"]')).not.toBeVisible()

  // Connect button enabled
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeEnabled()

  // Can connect 11th account
  await page.click('[data-testid="connect-instagram-button"]')
  await mockInstagramOAuthSuccess(page, {
    username: 'account_11',
    account_id: 'ig-account-11',
    follower_count: 3200
  })

  await page.waitForURL('http://localhost:3060/dashboard')
  await expect(page.locator('[role="alert"]')).toContainText('Instagram account connected')
})
```

### Test 10: Tier Downgrade with Existing Accounts

```typescript
test('Tier downgrade retains existing accounts', async ({ page }) => {
  await signInAs(page, 'user-downgraded-to-free@bloomly.io')

  // Mock Professional user downgraded to Free with 3 existing accounts
  await mockUserTier(page, 'free')
  await mockConnectedAccounts(page, [
    { username: 'account_one', is_active: true },
    { username: 'account_two', is_active: false },
    { username: 'account_three', is_active: false }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // Existing accounts retained
  await expect(page.locator('[data-testid="connected-accounts"]')).toBeVisible()
  await expect(page.locator('[data-testid="account-card"]')).toHaveCount(3)

  // Cannot add new accounts (limit reached)
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeDisabled()

  // Warning message displayed
  await expect(page.locator('[data-testid="tier-limit-warning"]')).toBeVisible()
  await expect(page.locator('[data-testid="tier-limit-warning"]')).toContainText('Your Free plan allows 1 account')
  await expect(page.locator('[data-testid="tier-limit-warning"]')).toContainText('Existing accounts retained')
})
```

---

## Business Account Validation

### Test 11: Personal Instagram Account Rejected

```typescript
test('Personal Instagram account rejected', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')
  await page.waitForURL(/api\.instagram\.com\/oauth\/authorize/)

  // Mock OAuth success but personal account type
  await mockInstagramOAuthSuccess(page, {
    username: 'personal_user',
    account_id: 'ig-personal-123',
    account_type: 'PERSONAL', // Not BUSINESS
    follower_count: 250
  })

  await page.waitForURL('http://localhost:3060/instagram/connect')

  // Error message displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Business account required')
  await expect(page.locator('[role="alert"]')).toContainText('@personal_user is a personal account')

  // Help link displayed
  await expect(page.locator('[data-testid="convert-to-business-link"]')).toBeVisible()
  await expect(page.locator('[data-testid="convert-to-business-link"]')).toContainText('Convert to Business Account')
})
```

### Test 12: Account Type Validation After OAuth

```typescript
test('Account type validated via Graph API', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  await page.route('**/api/instagram/callback*', async route => {
    const request = route.request()
    
    // Mock callback processing
    await route.fulfill({
      status: 200,
      body: JSON.stringify({
        error: 'invalid_account_type',
        account_type: 'PERSONAL',
        message: 'Only Business accounts can be connected'
      })
    })
  })

  await page.goto('http://localhost:3060/instagram/callback?code=valid-code&state=valid-state')

  await page.waitForURL('http://localhost:3060/instagram/connect')

  await expect(page.locator('[role="alert"]')).toContainText('Business account required')
})
```

### Test 13: Account Type Detection Failure

```typescript
test('Account type detection failure handled', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')

  // Mock Graph API failure during account type check
  await page.route('**/graph.instagram.com/me*', route => {
    route.fulfill({ status: 500 })
  })

  await mockInstagramOAuthCallback(page, {
    code: 'valid-code-123',
    state: 'valid-state-token'
  })

  await page.waitForURL('http://localhost:3060/instagram/connect')

  // Error message displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Failed to verify account')
  await expect(page.locator('[role="alert"]')).toContainText('try again')
})
```

### Test 14: Convert to Business Account Link

```typescript
test('Convert to Business link opens Instagram help', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  // Trigger personal account error
  await page.click('[data-testid="connect-instagram-button"]')
  await mockInstagramOAuthSuccess(page, {
    username: 'personal_user',
    account_type: 'PERSONAL'
  })

  await page.waitForURL('http://localhost:3060/instagram/connect')

  // Click convert to business link
  const [newPage] = await Promise.all([
    page.context().waitForEvent('page'),
    page.click('[data-testid="convert-to-business-link"]')
  ])

  // Should open Instagram help in new tab
  await newPage.waitForLoadState()
  expect(newPage.url()).toContain('help.instagram.com')
  expect(newPage.url()).toContain('business-account')
})
```

---

## Token Expiration Edge Cases

### Test 15: Token Expires During OAuth Flow

```typescript
test('Token expires during OAuth process', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')

  // Mock expired token response
  await page.route('**/api/instagram/callback*', route => {
    route.fulfill({
      status: 400,
      body: JSON.stringify({
        error: 'expired_token',
        error_description: 'The authorization code has expired'
      })
    })
  })

  await mockInstagramOAuthCallback(page, {
    code: 'expired-code-123',
    state: 'valid-state-token'
  })

  await page.waitForURL('http://localhost:3060/instagram/connect')

  // Error message displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Connection expired')
  await expect(page.locator('[role="alert"]')).toContainText('Please try connecting again')
})
```

### Test 16: Token Expires Immediately After Connection

```typescript
test('Token expiration detected immediately', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  // Mock account with already expired token
  await mockConnectedAccount(page, {
    username: 'fashion_boutique',
    access_token: 'expired-token-123',
    token_expires_at: Date.now() - 1000 // Expired 1 second ago
  })

  await page.goto('http://localhost:3060/dashboard')

  // Warning displayed
  await expect(page.locator('[data-testid="token-expired-warning"]')).toBeVisible()
  await expect(page.locator('[data-testid="token-expired-warning"]')).toContainText('Instagram connection expired')
  await expect(page.locator('[data-testid="reconnect-button"]')).toBeVisible()
})
```

### Test 17: Token Refresh Fails

```typescript
test('Token refresh failure handled', async ({ page }) => {
  await signInAs(page, 'user-with-failing-refresh@bloomly.io')

  // Mock account with token expiring soon
  await mockConnectedAccount(page, {
    username: 'fashion_boutique',
    token_expires_at: Date.now() + (6 * 24 * 60 * 60 * 1000) // 6 days
  })

  // Mock refresh failure
  await page.route('**/api/instagram/refresh-token*', route => {
    route.fulfill({
      status: 400,
      body: JSON.stringify({
        error: 'invalid_grant',
        error_description: 'Token refresh failed'
      })
    })
  })

  await page.goto('http://localhost:3060/dashboard')

  // Wait for auto-refresh attempt
  await page.waitForTimeout(2000)

  // Error notification displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Failed to refresh Instagram connection')
  await expect(page.locator('[role="alert"]')).toContainText('Reconnect your account')
})
```

### Test 18: Manual Token Refresh by User

```typescript
test('User manually refreshes expired token', async ({ page }) => {
  await signInAs(page, 'user-with-expired-token@bloomly.io')

  await mockConnectedAccount(page, {
    username: 'fashion_boutique',
    token_expires_at: Date.now() - 1000 // Expired
  })

  await page.goto('http://localhost:3060/instagram/connect')

  // Account shown with expired status
  await expect(page.locator('[data-testid="account-status"]')).toContainText('Expired')

  // Click reconnect button
  await page.click('[data-testid="reconnect-button"]')

  // OAuth flow initiated
  await page.waitForURL(/api\.instagram\.com\/oauth\/authorize/)

  await mockInstagramOAuthSuccess(page, {
    username: 'fashion_boutique',
    account_id: 'ig-account-123',
    follower_count: 5420
  })

  await page.waitForURL('http://localhost:3060/dashboard')

  // Success message
  await expect(page.locator('[role="alert"]')).toContainText('Instagram account reconnected')
})
```

---

## Network and API Errors

### Test 19: Instagram Graph API Unavailable

```typescript
test('Instagram Graph API 503 error', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')

  // Mock Graph API failure
  await page.route('**/graph.instagram.com/**', route => {
    route.fulfill({ status: 503 })
  })

  await mockInstagramOAuthCallback(page, {
    code: 'valid-code-123',
    state: 'valid-state-token'
  })

  await page.waitForURL('http://localhost:3060/instagram/connect')

  // Error message displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Instagram is temporarily unavailable')
  await expect(page.locator('[role="alert"]')).toContainText('try again in a few minutes')
})
```

### Test 20: Network Timeout During Token Exchange

```typescript
test('Token exchange timeout handled', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')

  // Mock timeout during token exchange
  await page.route('**/api/instagram/callback*', route => {
    // Never resolve (simulates timeout)
  })

  await mockInstagramOAuthCallback(page, {
    code: 'valid-code-123',
    state: 'valid-state-token'
  })

  // Wait for timeout (30 seconds)
  await page.waitForTimeout(31000)

  // Timeout error displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Connection timed out')
  await expect(page.locator('[role="alert"]')).toContainText('try again')
})
```

### Test 21: Slow Network Connection Handling

```typescript
test('Slow network displays loading state', async ({ page, context }) => {
  // Throttle network to Slow 3G
  await context.route('**/*', route => {
    setTimeout(() => route.continue(), 2000) // 2 second delay
  })

  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')

  // Loading spinner displayed
  await expect(page.locator('[data-testid="oauth-loading"]')).toBeVisible()
  await expect(page.locator('[data-testid="oauth-loading"]')).toContainText('Connecting to Instagram')

  // Connect button disabled during loading
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeDisabled()

  await page.waitForURL(/api\.instagram\.com\/oauth\/authorize/, { timeout: 10000 })
})
```

### Test 22: Offline Mode Error Handling

```typescript
test('Offline mode prevents connection', async ({ page, context }) => {
  // Simulate offline mode
  await context.setOffline(true)

  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.click('[data-testid="connect-instagram-button"]')

  // Offline error displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('No internet connection')
  await expect(page.locator('[role="alert"]')).toContainText('Check your network')
})
```

---

## Account Disconnection Edge Cases

### Test 23: Disconnect Active Account with Multiple Accounts

```typescript
test('Disconnect active account switches to another', async ({ page }) => {
  await signInAs(page, 'professional-user-2-accounts@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true, account_id: 'ig-1' },
    { username: 'boutique_outlet', is_active: false, account_id: 'ig-2' }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // Disconnect active account
  await page.click('[data-testid="disconnect-button-ig-1"]')

  // Confirmation modal
  await expect(page.locator('[data-testid="disconnect-modal"]')).toBeVisible()
  await expect(page.locator('[data-testid="disconnect-modal"]')).toContainText('This is your active account')
  await expect(page.locator('[data-testid="disconnect-modal"]')).toContainText('Another account will become active')

  await page.click('[data-testid="confirm-disconnect"]')

  // Success message
  await expect(page.locator('[role="alert"]')).toContainText('Instagram account disconnected')

  // Second account now active
  await expect(page.locator('[data-testid="active-instagram-account"]')).toContainText('@boutique_outlet')
})
```

### Test 24: Disconnect Last Account

```typescript
test('Disconnect last account returns to empty state', async ({ page }) => {
  await signInAs(page, 'free-user-1-account@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true, account_id: 'ig-1' }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // Disconnect last account
  await page.click('[data-testid="disconnect-button-ig-1"]')

  // Warning modal
  await expect(page.locator('[data-testid="disconnect-modal"]')).toBeVisible()
  await expect(page.locator('[data-testid="disconnect-modal"]')).toContainText('This is your only connected account')
  await expect(page.locator('[data-testid="disconnect-modal"]')).toContainText('You will lose access to Instagram features')

  await page.click('[data-testid="confirm-disconnect"]')

  // Success message
  await expect(page.locator('[role="alert"]')).toContainText('Instagram account disconnected')

  // Empty state displayed
  await expect(page.locator('[data-testid="no-accounts-message"]')).toBeVisible()
  await expect(page.locator('[data-testid="no-accounts-message"]')).toContainText('No Instagram accounts connected')

  // Connect button available
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeEnabled()
})
```

### Test 25: Disconnect Fails Due to API Error

```typescript
test('Disconnect API error handled gracefully', async ({ page }) => {
  await signInAs(page, 'professional-user-2-accounts@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true, account_id: 'ig-1' },
    { username: 'boutique_outlet', is_active: false, account_id: 'ig-2' }
  ])

  // Mock disconnect API failure
  await page.route('**/api/instagram/accounts/ig-1', route => {
    if (route.request().method() === 'DELETE') {
      route.fulfill({
        status: 500,
        body: JSON.stringify({ error: 'Failed to disconnect account' })
      })
    }
  })

  await page.goto('http://localhost:3060/instagram/connect')

  // Attempt disconnect
  await page.click('[data-testid="disconnect-button-ig-1"]')
  await page.click('[data-testid="confirm-disconnect"]')

  // Error message displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Failed to disconnect account')
  await expect(page.locator('[role="alert"]')).toContainText('try again')

  // Account still connected
  await expect(page.locator('[data-testid="account-card-ig-1"]')).toBeVisible()
})
```

---

## Summary

**Total Edge Case Tests:** 25
- OAuth Error Handling: 6 tests
- Tier Limit Enforcement: 4 tests
- Business Account Validation: 4 tests
- Token Expiration Edge Cases: 4 tests
- Network and API Errors: 4 tests
- Account Disconnection Edge Cases: 3 tests

**Error Coverage:**
- ✅ OAuth errors (access_denied, invalid_scope, server errors, malformed params, CSRF, timeout)
- ✅ Tier limits (Free 1 account, Professional 3 accounts, Enterprise unlimited, downgrade handling)
- ✅ Account type validation (personal vs business, detection failure, conversion guidance)
- ✅ Token lifecycle issues (expiration during flow, immediate expiration, refresh failure, manual refresh)
- ✅ Network errors (API unavailable, timeout, slow connection, offline mode)
- ✅ Disconnection edge cases (active account switch, last account removal, API errors)
