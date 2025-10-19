# Instagram Connect Page - Role-Based Access Control Test Cases

**Test Suite:** Instagram Connect RBAC
**Page:** `/instagram/connect`
**Purpose:** Validate access control based on authentication and subscription tiers

## Authentication State Access Control

### Test 1: Unauthenticated User Blocked

```typescript
test('Unauthenticated user redirected to sign in', async ({ page }) => {
  await page.context().clearCookies()
  await page.goto('http://localhost:3060/instagram/connect')

  // Should redirect to sign in
  await page.waitForURL(/\/auth\/signin/)
  expect(page.url()).toContain('/auth/signin')
  expect(page.url()).toContain('redirect=%2Finstagram%2Fconnect')
})
```

### Test 2: Authenticated User Granted Access

```typescript
test('Authenticated user can access Instagram Connect', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  await page.waitForLoadState('networkidle')

  // Page loads successfully
  await expect(page.locator('[data-testid="page-title"]')).toBeVisible()
  await expect(page.locator('[data-testid="page-title"]')).toContainText('Instagram Accounts')
})
```

---

## Subscription Tier Access Control

### Test 3: Free Tier - Single Account Limit

```typescript
test('Free user limited to 1 Instagram account', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  // No accounts connected - can connect
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeEnabled()

  // Mock first account connection
  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true }
  ])

  await page.reload()

  // Connect button disabled (limit reached)
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeDisabled()

  // Limit message displayed
  await expect(page.locator('[data-testid="account-limit-message"]')).toBeVisible()
  await expect(page.locator('[data-testid="account-limit-message"]')).toContainText('Free plan: 1 account maximum')

  // Upgrade prompt visible
  await expect(page.locator('[data-testid="upgrade-prompt"]')).toBeVisible()
})
```

### Test 4: Professional Tier - Three Account Limit

```typescript
test('Professional user limited to 3 Instagram accounts', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  // Mock 2 existing accounts
  await mockConnectedAccounts(page, [
    { username: 'account_one', is_active: true },
    { username: 'account_two', is_active: false }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // Can still connect (2/3 used)
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeEnabled()
  await expect(page.locator('[data-testid="accounts-remaining"]')).toContainText('1 slot remaining')

  // Connect third account
  await page.click('[data-testid="connect-instagram-button"]')
  await mockInstagramOAuthSuccess(page, {
    username: 'account_three',
    account_id: 'ig-account-3'
  })

  await page.waitForURL('http://localhost:3060/instagram/connect')

  // Connect button now disabled (limit reached)
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeDisabled()
  await expect(page.locator('[data-testid="account-limit-message"]')).toContainText('Professional plan: 3 accounts maximum')
})
```

### Test 5: Enterprise Tier - Unlimited Accounts

```typescript
test('Enterprise user has unlimited Instagram accounts', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')

  // Mock 10 existing accounts
  await mockConnectedAccounts(page, Array.from({ length: 10 }, (_, i) => ({
    username: `account_${i + 1}`,
    is_active: i === 0
  })))

  await page.goto('http://localhost:3060/instagram/connect')

  // No limit message
  await expect(page.locator('[data-testid="account-limit-message"]')).not.toBeVisible()

  // Connect button enabled
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeEnabled()

  // No upgrade prompt
  await expect(page.locator('[data-testid="upgrade-prompt"]')).not.toBeVisible()
})
```

### Test 6: Admin Role - Same as Enterprise Tier

```typescript
test('Admin user has unlimited Instagram accounts', async ({ page }) => {
  await signInAs(page, 'admin@bloomly.io')

  // Mock 5 existing accounts
  await mockConnectedAccounts(page, Array.from({ length: 5 }, (_, i) => ({
    username: `account_${i + 1}`,
    is_active: i === 0
  })))

  await page.goto('http://localhost:3060/instagram/connect')

  // No limit restrictions
  await expect(page.locator('[data-testid="account-limit-message"]')).not.toBeVisible()
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeEnabled()
})
```

---

## Account Management Permissions

### Test 7: Free User - No Account Switching

```typescript
test('Free user cannot switch between accounts', async ({ page }) => {
  await signInAs(page, 'free-user-1-account@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true }
  ])

  await page.goto('http://localhost:3060/dashboard')

  // Account switcher not visible (only 1 account allowed)
  await expect(page.locator('[data-testid="instagram-account-switcher"]')).not.toBeVisible()

  // Active account displayed without dropdown
  await expect(page.locator('[data-testid="active-instagram-account"]')).toBeVisible()
  await expect(page.locator('[data-testid="active-instagram-account"]')).toContainText('@fashion_boutique')
})
```

### Test 8: Professional User - Account Switching Enabled

```typescript
test('Professional user can switch between accounts', async ({ page }) => {
  await signInAs(page, 'professional-user-2-accounts@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true },
    { username: 'boutique_outlet', is_active: false }
  ])

  await page.goto('http://localhost:3060/dashboard')

  // Account switcher visible
  await expect(page.locator('[data-testid="instagram-account-switcher"]')).toBeVisible()

  // Open dropdown
  await page.click('[data-testid="instagram-account-switcher"]')

  // Both accounts listed
  await expect(page.locator('[data-testid="account-option"]')).toHaveCount(2)
  await expect(page.locator('[data-testid="account-option"]').first()).toContainText('@fashion_boutique')
  await expect(page.locator('[data-testid="account-option"]').last()).toContainText('@boutique_outlet')
})
```

### Test 9: Enterprise User - Multi-Account Management

```typescript
test('Enterprise user can manage unlimited accounts', async ({ page }) => {
  await signInAs(page, 'enterprise-user-5-accounts@bloomly.io')

  await mockConnectedAccounts(page, Array.from({ length: 5 }, (_, i) => ({
    username: `account_${i + 1}`,
    is_active: i === 0
  })))

  await page.goto('http://localhost:3060/instagram/connect')

  // All accounts displayed
  await expect(page.locator('[data-testid="account-card"]')).toHaveCount(5)

  // Can disconnect any account
  await expect(page.locator('[data-testid="disconnect-button"]')).toHaveCount(5)

  // Can add more accounts
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeEnabled()
})
```

---

## Feature Access Based on Connection Status

### Test 10: No Connection - Analytics Disabled

```typescript
test('Analytics disabled without Instagram connection', async ({ page }) => {
  await signInAs(page, 'professional-user-no-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // Analytics content hidden
  await expect(page.locator('[data-testid="analytics-content"]')).not.toBeVisible()

  // Prompt to connect Instagram
  await expect(page.locator('[data-testid="no-instagram-prompt"]')).toBeVisible()
  await expect(page.locator('[data-testid="no-instagram-prompt"]')).toContainText('Connect your Instagram account')
  await expect(page.locator('[data-testid="no-instagram-prompt"]')).toContainText('View your Instagram analytics')

  // Connect button visible
  await expect(page.locator('[data-testid="connect-instagram-analytics-button"]')).toBeVisible()
})
```

### Test 11: With Connection - Analytics Enabled

```typescript
test('Analytics enabled with Instagram connection', async ({ page }) => {
  await signInAs(page, 'professional-user-with-instagram@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true }
  ])

  await page.goto('http://localhost:3060/analytics')

  // Analytics content visible
  await expect(page.locator('[data-testid="analytics-content"]')).toBeVisible()

  // No prompt to connect
  await expect(page.locator('[data-testid="no-instagram-prompt"]')).not.toBeVisible()

  // Analytics data displayed
  await expect(page.locator('[data-testid="engagement-chart"]')).toBeVisible()
  await expect(page.locator('[data-testid="follower-growth-chart"]')).toBeVisible()
})
```

### Test 12: No Connection - Editor Publish Disabled

```typescript
test('Editor Instagram publish disabled without connection', async ({ page }) => {
  await signInAs(page, 'free-user-no-instagram@bloomly.io')
  await page.goto('http://localhost:3060/editor')

  // Publish to Instagram button disabled
  await expect(page.locator('[data-testid="publish-instagram-button"]')).toBeDisabled()

  // Tooltip displayed on hover
  await page.hover('[data-testid="publish-instagram-button"]')
  await expect(page.locator('[data-testid="publish-disabled-tooltip"]')).toBeVisible()
  await expect(page.locator('[data-testid="publish-disabled-tooltip"]')).toContainText('Connect Instagram to publish')
})
```

### Test 13: With Connection - Editor Publish Enabled

```typescript
test('Editor Instagram publish enabled with connection', async ({ page }) => {
  await signInAs(page, 'free-user-with-instagram@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true }
  ])

  await page.goto('http://localhost:3060/editor')

  // Publish to Instagram button enabled
  await expect(page.locator('[data-testid="publish-instagram-button"]')).toBeEnabled()

  // No disabled tooltip
  await page.hover('[data-testid="publish-instagram-button"]')
  await expect(page.locator('[data-testid="publish-disabled-tooltip"]')).not.toBeVisible()
})
```

---

## Suspended Account Access

### Test 14: Suspended User Cannot Connect Instagram

```typescript
test('Suspended user blocked from Instagram Connect', async ({ page }) => {
  await signInAs(page, 'suspended-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  // Should redirect to account suspended page
  await page.waitForURL(/\/account-suspended/)
  expect(page.url()).toContain('/account-suspended')

  // Suspension message displayed
  await expect(page.locator('[data-testid="suspension-message"]')).toBeVisible()
  await expect(page.locator('[data-testid="suspension-message"]')).toContainText('Account suspended')
})
```

### Test 15: Suspended User Retains Existing Connections

```typescript
test('Suspended user cannot add accounts but retains existing', async ({ page }) => {
  await signInAs(page, 'suspended-user-with-instagram@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true }
  ])

  // Mock account status check
  await page.route('**/api/user/status', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({ status: 'suspended' })
    })
  })

  await page.goto('http://localhost:3060/dashboard')

  // Existing Instagram account still displayed (read-only)
  await expect(page.locator('[data-testid="active-instagram-account"]')).toBeVisible()
  await expect(page.locator('[data-testid="active-instagram-account"]')).toContainText('@fashion_boutique')

  // Cannot navigate to Instagram Connect to add more
  await page.goto('http://localhost:3060/instagram/connect')
  await page.waitForURL(/\/account-suspended/)
})
```

---

## Tier Upgrade/Downgrade Scenarios

### Test 16: Upgrade from Free to Professional

```typescript
test('Upgrade unlocks additional account slots', async ({ page }) => {
  await signInAs(page, 'user-upgrading-to-professional@bloomly.io')

  // Start as Free user with 1 account
  await mockUserTier(page, 'free')
  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // Connect button disabled (Free limit reached)
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeDisabled()

  // Simulate upgrade to Professional
  await mockUserTier(page, 'professional')
  await page.reload()

  // Connect button now enabled (Professional limit not reached)
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeEnabled()
  await expect(page.locator('[data-testid="accounts-remaining"]')).toContainText('2 slots remaining')
})
```

### Test 17: Downgrade from Professional to Free

```typescript
test('Downgrade retains existing accounts', async ({ page }) => {
  await signInAs(page, 'user-downgrading-to-free@bloomly.io')

  // Start as Professional user with 3 accounts
  await mockUserTier(page, 'professional')
  await mockConnectedAccounts(page, [
    { username: 'account_one', is_active: true },
    { username: 'account_two', is_active: false },
    { username: 'account_three', is_active: false }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // All accounts visible
  await expect(page.locator('[data-testid="account-card"]')).toHaveCount(3)

  // Simulate downgrade to Free
  await mockUserTier(page, 'free')
  await page.reload()

  // All accounts still visible
  await expect(page.locator('[data-testid="account-card"]')).toHaveCount(3)

  // Connect button disabled (Free limit exceeded)
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeDisabled()

  // Warning message displayed
  await expect(page.locator('[data-testid="tier-limit-warning"]')).toBeVisible()
  await expect(page.locator('[data-testid="tier-limit-warning"]')).toContainText('Your Free plan allows 1 account')
  await expect(page.locator('[data-testid="tier-limit-warning"]')).toContainText('Existing accounts retained')
  await expect(page.locator('[data-testid="tier-limit-warning"]')).toContainText('Cannot add new accounts')
})
```

---

## Access Control Matrix

| Role | Can Access Page | Max Accounts | Account Switching | Analytics Access |
|------|----------------|--------------|-------------------|------------------|
| Unauthenticated | ❌ Redirect to Sign In | 0 | N/A | ❌ |
| Free | ✅ | 1 | ❌ (single account) | ✅ (with connection) |
| Professional | ✅ | 3 | ✅ | ✅ (with connection) |
| Enterprise | ✅ | Unlimited | ✅ | ✅ (with connection) |
| Admin | ✅ | Unlimited | ✅ | ✅ (with connection) |
| Suspended | ❌ Redirect to Suspension | 0 (read-only existing) | ❌ | ❌ |

---

## Summary

**Total RBAC Tests:** 17
- Authentication State: 2 tests
- Subscription Tier Access: 4 tests
- Account Management Permissions: 3 tests
- Feature Access Based on Connection: 4 tests
- Suspended Account Access: 2 tests
- Tier Upgrade/Downgrade: 2 tests

**Tier Limitations Enforced:**
- ✅ Free: 1 Instagram account maximum
- ✅ Professional: 3 Instagram accounts maximum
- ✅ Enterprise: Unlimited Instagram accounts
- ✅ Admin: Unlimited Instagram accounts
- ✅ Suspended: Read-only access to existing accounts, cannot add new

**Feature Gating:**
- ✅ Analytics page requires Instagram connection
- ✅ Editor Instagram publish requires connection
- ✅ Account switcher only available with multiple accounts
- ✅ Upgrade prompts displayed when tier limits reached
- ✅ Downgrade retains existing accounts (read-only over limit)
