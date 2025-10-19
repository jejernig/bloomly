# Settings Page - Role-Based Access Test Cases

**Test Suite:** Settings RBAC
**Page:** `/settings`
**Purpose:** Validate tier-based access control and permissions

## Authentication Requirements

### Test 1: Unauthenticated User Redirect

```typescript
test('Unauthenticated user redirected to sign in', async ({ page }) => {
  await page.context().clearCookies()
  
  await page.goto('http://localhost:3060/settings')

  await page.waitForURL(/\/auth\/signin/)
  expect(page.url()).toContain('redirect=%2Fsettings')
})
```

### Test 2: Suspended User Blocked

```typescript
test('Suspended user cannot access settings', async ({ page }) => {
  await signInAs(page, 'suspended@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')

  await page.waitForURL(/\/account-suspended/)
  await expect(page.locator('text=Account Suspended')).toBeVisible()
})
```

---

## Free Tier Access

### Test 3: Free User - Profile Access

```typescript
test('Free user can access Profile tab', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')

  await expect(page.locator('[data-testid="profile-form"]')).toBeVisible()
  await expect(page.locator('#full-name')).toBeVisible()
  await expect(page.locator('[data-testid="avatar-upload"]')).toBeVisible()
})
```

### Test 4: Free User - Instagram Limit (1 Account)

```typescript
test('Free user limited to 1 Instagram account', async ({ page }) => {
  await signInAs(page, 'free-user-with-1-ig@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#instagram')
  await page.waitForSelector('[data-testid="instagram-section"]')

  // Verify 1 account connected
  await expect(page.locator('[data-testid="instagram-account"]')).toHaveCount(1)

  // Verify connect button disabled
  await expect(page.locator('button:has-text("Connect Instagram Account")')).toBeDisabled()

  // Verify upgrade message
  await expect(page.locator('text=Upgrade to Professional')).toBeVisible()
  await expect(page.locator('text=to connect up to 3 accounts')).toBeVisible()
})
```

### Test 5: Free User - No API Tab

```typescript
test('Free user cannot see API tab', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')

  // Verify API tab not visible
  await expect(page.locator('[role="tab"]:has-text("API")')).not.toBeVisible()

  // Verify direct URL access blocked
  await page.goto('http://localhost:3060/settings#api')

  // Should redirect or show 403
  await expect(page.locator('[data-testid="tier-insufficient-message"]')).toBeVisible()
  await expect(page.locator('text=Enterprise tier required')).toBeVisible()
})
```

### Test 6: Free User - API Endpoint Blocked

```typescript
test('Free user blocked from API keys endpoint', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  const response = await page.evaluate(() => 
    fetch('/api/api-keys')
  )

  expect(response.status).toBe(403)
  const data = await response.json()
  expect(data.error).toContain('Enterprise tier required')
  expect(data.code).toBe('TIER_INSUFFICIENT')
})
```

### Test 7: Free User - Subscription Upgrade Available

```typescript
test('Free user sees upgrade options in Subscription tab', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#subscription')
  await page.waitForSelector('[data-testid="subscription-details"]')

  // Verify current tier
  await expect(page.locator('[data-testid="current-tier"]')).toContainText('Free')

  // Verify upgrade buttons
  await expect(page.locator('button:has-text("Upgrade to Professional")')).toBeVisible()
  await expect(page.locator('button:has-text("Upgrade to Professional")')).toBeEnabled()
  
  await expect(page.locator('button:has-text("Upgrade to Enterprise")')).toBeVisible()
  await expect(page.locator('button:has-text("Upgrade to Enterprise")')).toBeEnabled()

  // Verify no cancel button
  await expect(page.locator('button:has-text("Cancel Subscription")')).not.toBeVisible()
})
```

---

## Professional Tier Access

### Test 8: Professional User - All Standard Tabs Visible

```typescript
test('Professional user can access all standard tabs', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')

  // Verify all tabs visible except API (Enterprise only)
  await expect(page.locator('[role="tab"]:has-text("Profile")')).toBeVisible()
  await expect(page.locator('[role="tab"]:has-text("Security")')).toBeVisible()
  await expect(page.locator('[role="tab"]:has-text("Subscription")')).toBeVisible()
  await expect(page.locator('[role="tab"]:has-text("Instagram")')).toBeVisible()
  await expect(page.locator('[role="tab"]:has-text("Notifications")')).toBeVisible()
  await expect(page.locator('[role="tab"]:has-text("Privacy")')).toBeVisible()
  await expect(page.locator('[role="tab"]:has-text("Account")')).toBeVisible()

  // Verify API tab NOT visible
  await expect(page.locator('[role="tab"]:has-text("API")')).not.toBeVisible()
})
```

### Test 9: Professional User - Instagram Limit (3 Accounts)

```typescript
test('Professional user limited to 3 Instagram accounts', async ({ page }) => {
  await signInAs(page, 'pro-user-with-3-ig@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#instagram')
  await page.waitForSelector('[data-testid="instagram-section"]')

  // Verify 3 accounts connected
  await expect(page.locator('[data-testid="instagram-account"]')).toHaveCount(3)

  // Verify connect button disabled
  await expect(page.locator('button:has-text("Connect Instagram Account")')).toBeDisabled()

  // Verify upgrade message
  await expect(page.locator('text=Upgrade to Enterprise')).toBeVisible()
  await expect(page.locator('text=to connect unlimited accounts')).toBeVisible()
})
```

### Test 10: Professional User - No API Access

```typescript
test('Professional user cannot access API keys', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')

  // Verify API tab not visible
  await expect(page.locator('[role="tab"]:has-text("API")')).not.toBeVisible()

  // Direct API access blocked
  const response = await page.evaluate(() => 
    fetch('/api/api-keys')
  )

  expect(response.status).toBe(403)
  const data = await response.json()
  expect(data.code).toBe('TIER_INSUFFICIENT')
})
```

### Test 11: Professional User - Can Cancel Subscription

```typescript
test('Professional user can cancel subscription', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#subscription')
  await page.waitForSelector('[data-testid="subscription-details"]')

  // Verify current tier
  await expect(page.locator('[data-testid="current-tier"]')).toContainText('Professional')

  // Verify upgrade to Enterprise available
  await expect(page.locator('button:has-text("Upgrade to Enterprise")')).toBeVisible()

  // Verify cancel button visible and enabled
  await expect(page.locator('button:has-text("Cancel Subscription")')).toBeVisible()
  await expect(page.locator('button:has-text("Cancel Subscription")')).toBeEnabled()
})
```

---

## Enterprise Tier Access

### Test 12: Enterprise User - All Tabs Visible

```typescript
test('Enterprise user can access all tabs including API', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')

  // Verify all tabs visible
  await expect(page.locator('[role="tab"]:has-text("Profile")')).toBeVisible()
  await expect(page.locator('[role="tab"]:has-text("Security")')).toBeVisible()
  await expect(page.locator('[role="tab"]:has-text("Subscription")')).toBeVisible()
  await expect(page.locator('[role="tab"]:has-text("Instagram")')).toBeVisible()
  await expect(page.locator('[role="tab"]:has-text("Notifications")')).toBeVisible()
  await expect(page.locator('[role="tab"]:has-text("Privacy")')).toBeVisible()
  await expect(page.locator('[role="tab"]:has-text("API")')).toBeVisible() // Enterprise only
  await expect(page.locator('[role="tab"]:has-text("Account")')).toBeVisible()
})
```

### Test 13: Enterprise User - Unlimited Instagram Accounts

```typescript
test('Enterprise user has unlimited Instagram accounts', async ({ page }) => {
  await signInAs(page, 'enterprise-user-with-5-ig@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#instagram')
  await page.waitForSelector('[data-testid="instagram-section"]')

  // Verify 5 accounts connected
  await expect(page.locator('[data-testid="instagram-account"]')).toHaveCount(5)

  // Verify connect button enabled (unlimited)
  await expect(page.locator('button:has-text("Connect Instagram Account")')).toBeEnabled()

  // Verify no upgrade message
  await expect(page.locator('text=Upgrade to Enterprise')).not.toBeVisible()
})
```

### Test 14: Enterprise User - Can Create API Keys

```typescript
test('Enterprise user can create and manage API keys', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#api')
  await page.waitForSelector('[data-testid="api-keys-section"]')

  // Verify API tab content visible
  await expect(page.locator('[data-testid="api-keys-list"]')).toBeVisible()
  await expect(page.locator('button:has-text("Create API Key")')).toBeVisible()
  await expect(page.locator('button:has-text("Create API Key")')).toBeEnabled()

  // Verify can access API endpoint
  const response = await page.evaluate(() => 
    fetch('/api/api-keys')
  )

  expect(response.status).toBe(200)
})
```

### Test 15: Enterprise User - Can Cancel Subscription

```typescript
test('Enterprise user can cancel subscription', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#subscription')
  await page.waitForSelector('[data-testid="subscription-details"]')

  // Verify current tier
  await expect(page.locator('[data-testid="current-tier"]')).toContainText('Enterprise')

  // Verify no upgrade buttons (already at highest tier)
  await expect(page.locator('button:has-text("Upgrade to Professional")')).not.toBeVisible()
  await expect(page.locator('button:has-text("Upgrade to Enterprise")')).not.toBeVisible()

  // Verify cancel button visible and enabled
  await expect(page.locator('button:has-text("Cancel Subscription")')).toBeVisible()
  await expect(page.locator('button:has-text("Cancel Subscription")')).toBeEnabled()
})
```

---

## Admin Access

### Test 16: Admin User - Full Access

```typescript
test('Admin user has full access to all features', async ({ page }) => {
  await signInAs(page, 'admin@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')

  // Verify all tabs visible
  await expect(page.locator('[role="tab"]:has-text("API")')).toBeVisible()

  // Can access API keys
  await page.goto('http://localhost:3060/settings#api')
  await expect(page.locator('[data-testid="api-keys-section"]')).toBeVisible()

  // Can manage unlimited Instagram accounts
  await page.goto('http://localhost:3060/settings#instagram')
  await expect(page.locator('button:has-text("Connect Instagram Account")')).toBeEnabled()

  // Admin badge visible
  await expect(page.locator('[data-testid="admin-badge"]')).toBeVisible()
})
```

---

## Tier Access Matrix

### Tier Comparison Table

| Feature | Free | Professional | Enterprise | Admin |
|---------|------|--------------|------------|-------|
| Profile Settings | ✅ | ✅ | ✅ | ✅ |
| Security Settings | ✅ | ✅ | ✅ | ✅ |
| Subscription Management | ✅ (view, upgrade) | ✅ (view, upgrade, cancel) | ✅ (view, cancel) | ✅ |
| Instagram Accounts | 1 max | 3 max | Unlimited | Unlimited |
| Notification Preferences | ✅ | ✅ | ✅ | ✅ |
| Privacy Settings | ✅ | ✅ | ✅ | ✅ |
| API Keys | ❌ (403) | ❌ (403) | ✅ | ✅ |
| Account Deletion | ✅ | ✅ | ✅ | ✅ |

### Test 17: Tier Access Matrix Validation

```typescript
test('All tier access restrictions enforced', async ({ page }) => {
  // Free Tier
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/settings#api')
  await expect(page.locator('text=Enterprise tier required')).toBeVisible()

  // Professional Tier
  await signInAs(page, 'pro-user@bloomly.io')
  await page.goto('http://localhost:3060/settings#api')
  await expect(page.locator('text=Enterprise tier required')).toBeVisible()

  // Enterprise Tier
  await signInAs(page, 'enterprise-user@bloomly.io')
  await page.goto('http://localhost:3060/settings#api')
  await expect(page.locator('[data-testid="api-keys-section"]')).toBeVisible()
})
```

---

## Data Isolation (Row Level Security)

### Test 18: User Data Isolation

```typescript
test('Users can only access their own settings', async () => {
  // User 1 profile
  const { data: user1Profile } = await supabase
    .from('users')
    .select('*')
    .auth('user1-token')
    .single()

  expect(user1Profile.id).toBe('user1-id')

  // User 2 cannot access User 1's profile
  const { data: user2Profile } = await supabase
    .from('users')
    .select('*')
    .eq('id', 'user1-id')
    .auth('user2-token')
    .single()

  expect(user2Profile).toBeNull()
})
```

### Test 19: Instagram Account Ownership

```typescript
test('Users can only see their own Instagram accounts', async () => {
  // User 1 Instagram accounts
  const { data: user1Accounts } = await supabase
    .from('instagram_accounts')
    .select('*')
    .auth('user1-token')

  expect(user1Accounts.every(a => a.user_id === 'user1-id')).toBe(true)

  // User 2 cannot see User 1's accounts
  const { data: user2Accounts } = await supabase
    .from('instagram_accounts')
    .select('*')
    .eq('user_id', 'user1-id')
    .auth('user2-token')

  expect(user2Accounts).toHaveLength(0)
})
```

### Test 20: API Key Ownership

```typescript
test('Enterprise users can only see their own API keys', async () => {
  // User 1 API keys
  const { data: user1Keys } = await supabase
    .from('api_keys')
    .select('*')
    .auth('enterprise-user1-token')

  expect(user1Keys.every(k => k.user_id === 'enterprise-user1-id')).toBe(true)

  // User 2 cannot see User 1's keys
  const { data: user2Keys } = await supabase
    .from('api_keys')
    .select('*')
    .eq('user_id', 'enterprise-user1-id')
    .auth('enterprise-user2-token')

  expect(user2Keys).toHaveLength(0)
})
```

---

## Summary

**Total RBAC Tests:** 20
- Authentication: 2 tests (unauthenticated, suspended)
- Free Tier: 5 tests (profile, Instagram limit 1, no API tab, API blocked, upgrade available)
- Professional Tier: 4 tests (all standard tabs, Instagram limit 3, no API, cancel subscription)
- Enterprise Tier: 4 tests (all tabs including API, unlimited Instagram, create API keys, cancel subscription)
- Admin: 1 test (full access)
- Tier Matrix: 1 test (comprehensive validation)
- Data Isolation: 3 tests (profile, Instagram, API keys)

**Access Control Matrix:**
- ✅ Free: 1 Instagram account, no API access
- ✅ Professional: 3 Instagram accounts, no API access, can cancel
- ✅ Enterprise: Unlimited Instagram, API access, can cancel
- ✅ Admin: Full access to all features
- ✅ Row Level Security enforced for all user data
- ✅ Tier-based feature restrictions enforced at UI and API levels
