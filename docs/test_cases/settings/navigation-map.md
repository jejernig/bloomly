# Settings Page - Navigation Map Test Cases

**Test Suite:** Settings Navigation
**Page:** `/settings`
**Purpose:** Validate all navigation paths and URL management

## Entry Points

### Test 1: Navigate from Dashboard

```typescript
test('User navigates to Settings from Dashboard', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/dashboard')
  await page.waitForSelector('[data-testid="dashboard-content"]')

  // Click settings link in header or sidebar
  await page.click('[data-testid="settings-link"]')

  await page.waitForURL(/\/settings/)
  await expect(page.locator('[data-testid="settings-tabs"]')).toBeVisible()
  
  // Verify default tab (Profile)
  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Profile')
})
```

### Test 2: Navigate from Header Menu

```typescript
test('User navigates to Settings from header menu', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/dashboard')
  
  // Click user avatar in header
  await page.click('[data-testid="user-menu-trigger"]')
  await expect(page.locator('[data-testid="user-menu"]')).toBeVisible()

  // Click Settings option
  await page.click('[data-testid="user-menu"] a:has-text("Settings")')

  await page.waitForURL(/\/settings/)
  await expect(page.locator('[data-testid="settings-tabs"]')).toBeVisible()
})
```

### Test 3: Direct URL Access

```typescript
test('User accesses Settings via direct URL', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')

  await expect(page.locator('[data-testid="settings-tabs"]')).toBeVisible()
  await expect(page.locator('[data-testid="profile-form"]')).toBeVisible()
})
```

### Test 4: Navigate from Subscription Limit Warning

```typescript
test('User navigates to Settings from AI limit warning', async ({ page }) => {
  await signInAs(page, 'free-user-at-limit@bloomly.io')
  
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('[data-testid="ai-panel"]')

  // Try to use AI (at limit)
  await page.click('[data-testid="generate-caption-button"]')

  // Limit warning modal appears
  await expect(page.locator('[data-testid="limit-warning-modal"]')).toBeVisible()
  await expect(page.locator('text=AI generation limit reached')).toBeVisible()

  // Click "Upgrade Now" button
  await page.click('button:has-text("Upgrade Now")')

  // Redirected to settings subscription tab
  await page.waitForURL(/\/settings#subscription/)
  await expect(page.locator('[data-testid="subscription-details"]')).toBeVisible()
})
```

---

## Exit Points

### Test 5: Navigate to Dashboard

```typescript
test('User navigates from Settings to Dashboard', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="settings-tabs"]')

  // Click Dashboard link in sidebar
  await page.click('[data-testid="sidebar-dashboard-link"]')

  await page.waitForURL(/\/dashboard/)
  await expect(page.locator('[data-testid="dashboard-content"]')).toBeVisible()
})
```

### Test 6: Navigate to Editor After Profile Update

```typescript
test('User navigates to Editor after updating profile', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.fill('#full-name', 'Updated Name')
  await page.click('button:has-text("Save Changes")')

  await expect(page.locator('[role="alert"]')).toContainText('Profile updated')

  // Navigate to Editor
  await page.click('[data-testid="sidebar-editor-link"]')

  await page.waitForURL(/\/editor/)
  await expect(page.locator('canvas')).toBeVisible()
})
```

### Test 7: Stripe Checkout Redirect

```typescript
test('Subscription upgrade redirects to Stripe checkout', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#subscription')
  await page.waitForSelector('[data-testid="subscription-details"]')

  // Click upgrade button
  await page.click('button:has-text("Upgrade to Professional")')

  // Wait for checkout session creation
  const [response] = await Promise.all([
    page.waitForResponse(res => res.url().includes('/api/subscription/checkout')),
    page.waitForNavigation() // May navigate or open popup
  ])

  expect(response.status()).toBe(200)
  const data = await response.json()
  expect(data.checkout_url).toContain('stripe.com')
})
```

### Test 8: Instagram OAuth Popup

```typescript
test('Instagram connection opens OAuth popup', async ({ page, context }) => {
  await signInAs(page, 'pro-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#instagram')
  await page.waitForSelector('[data-testid="instagram-section"]')

  // Click connect button
  const popupPromise = context.waitForEvent('page')
  await page.click('button:has-text("Connect Instagram Account")')

  // Verify popup opened
  const popup = await popupPromise
  await popup.waitForURL(/instagram.com/)
  expect(popup.url()).toContain('instagram.com')
})
```

---

## Tab Navigation

### Test 9: Switch to Security Tab

```typescript
test('User switches to Security tab', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="settings-tabs"]')

  await page.click('[role="tab"]:has-text("Security")')

  await page.waitForURL(/\/settings#security/)
  await expect(page.locator('[data-testid="security-form"]')).toBeVisible()
  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Security')
})
```

### Test 10: Switch to Subscription Tab

```typescript
test('User switches to Subscription tab', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  
  await page.click('[role="tab"]:has-text("Subscription")')

  await page.waitForURL(/\/settings#subscription/)
  await expect(page.locator('[data-testid="subscription-details"]')).toBeVisible()
})
```

### Test 11: Switch to Instagram Tab

```typescript
test('User switches to Instagram tab', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  
  await page.click('[role="tab"]:has-text("Instagram")')

  await page.waitForURL(/\/settings#instagram/)
  await expect(page.locator('[data-testid="instagram-section"]')).toBeVisible()
})
```

### Test 12: Switch to Notifications Tab

```typescript
test('User switches to Notifications tab', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  
  await page.click('[role="tab"]:has-text("Notifications")')

  await page.waitForURL(/\/settings#notifications/)
  await expect(page.locator('[data-testid="notifications-form"]')).toBeVisible()
})
```

### Test 13: Switch to Privacy Tab

```typescript
test('User switches to Privacy tab', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  
  await page.click('[role="tab"]:has-text("Privacy")')

  await page.waitForURL(/\/settings#privacy/)
  await expect(page.locator('[data-testid="privacy-form"]')).toBeVisible()
})
```

### Test 14: Switch to API Tab (Enterprise Only)

```typescript
test('Enterprise user switches to API tab', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  
  // Verify API tab visible for Enterprise
  await expect(page.locator('[role="tab"]:has-text("API")')).toBeVisible()

  await page.click('[role="tab"]:has-text("API")')

  await page.waitForURL(/\/settings#api/)
  await expect(page.locator('[data-testid="api-keys-section"]')).toBeVisible()
})
```

### Test 15: Switch to Account Tab

```typescript
test('User switches to Account tab', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  
  await page.click('[role="tab"]:has-text("Account")')

  await page.waitForURL(/\/settings#account/)
  await expect(page.locator('[data-testid="account-section"]')).toBeVisible()
})
```

---

## URL Hash Handling

### Test 16: Direct URL with Hash - Profile

```typescript
test('Direct URL with #profile hash', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#profile')

  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Profile')
  await expect(page.locator('[data-testid="profile-form"]')).toBeVisible()
})
```

### Test 17: Direct URL with Hash - Security

```typescript
test('Direct URL with #security hash', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#security')

  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Security')
  await expect(page.locator('[data-testid="security-form"]')).toBeVisible()
})
```

### Test 18: Direct URL with Hash - Subscription

```typescript
test('Direct URL with #subscription hash', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#subscription')

  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Subscription')
  await expect(page.locator('[data-testid="subscription-details"]')).toBeVisible()
})
```

### Test 19: Direct URL with Hash - Instagram

```typescript
test('Direct URL with #instagram hash', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#instagram')

  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Instagram')
  await expect(page.locator('[data-testid="instagram-section"]')).toBeVisible()
})
```

### Test 20: Direct URL with Hash - Notifications

```typescript
test('Direct URL with #notifications hash', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#notifications')

  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Notifications')
  await expect(page.locator('[data-testid="notifications-form"]')).toBeVisible()
})
```

### Test 21: Direct URL with Hash - Privacy

```typescript
test('Direct URL with #privacy hash', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#privacy')

  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Privacy')
  await expect(page.locator('[data-testid="privacy-form"]')).toBeVisible()
})
```

### Test 22: Direct URL with Hash - API (Enterprise)

```typescript
test('Direct URL with #api hash for Enterprise user', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#api')

  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('API')
  await expect(page.locator('[data-testid="api-keys-section"]')).toBeVisible()
})
```

### Test 23: Direct URL with Hash - Account

```typescript
test('Direct URL with #account hash', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#account')

  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Account')
  await expect(page.locator('[data-testid="account-section"]')).toBeVisible()
})
```

### Test 24: Invalid Hash Falls Back to Profile

```typescript
test('Invalid hash defaults to Profile tab', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#invalid-tab')

  // Should fall back to Profile tab
  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Profile')
  await expect(page.locator('[data-testid="profile-form"]')).toBeVisible()
})
```

---

## Browser Navigation

### Test 25: Browser Back After Tab Switch

```typescript
test('Browser back restores previous tab', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Profile')

  // Navigate to Security tab
  await page.click('[role="tab"]:has-text("Security")')
  await page.waitForURL(/\/settings#security/)

  // Navigate to Subscription tab
  await page.click('[role="tab"]:has-text("Subscription")')
  await page.waitForURL(/\/settings#subscription/)

  // Browser back
  await page.goBack()
  await page.waitForURL(/\/settings#security/)
  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Security')

  // Browser back again
  await page.goBack()
  await page.waitForURL(/\/settings(?:#profile)?$/)
  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Profile')
})
```

### Test 26: Browser Forward After Back

```typescript
test('Browser forward restores next tab', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  
  // Navigate through tabs
  await page.click('[role="tab"]:has-text("Security")')
  await page.waitForURL(/\/settings#security/)
  
  await page.click('[role="tab"]:has-text("Subscription")')
  await page.waitForURL(/\/settings#subscription/)

  // Browser back
  await page.goBack()
  await page.waitForURL(/\/settings#security/)

  // Browser forward
  await page.goForward()
  await page.waitForURL(/\/settings#subscription/)
  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Subscription')
})
```

### Test 27: Refresh Preserves Current Tab

```typescript
test('Browser refresh preserves active tab', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.click('[role="tab"]:has-text("Subscription")')
  await page.waitForURL(/\/settings#subscription/)

  // Refresh page
  await page.reload()

  // Verify tab preserved
  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Subscription')
  await expect(page.locator('[data-testid="subscription-details"]')).toBeVisible()
})
```

---

## Modal Navigation

### Test 28: Change Email Modal Open/Close

```typescript
test('Change Email modal navigation', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  
  // Open modal
  await page.click('text=Change Email')
  await expect(page.locator('[data-testid="change-email-modal"]')).toBeVisible()

  // Close modal (X button)
  await page.click('[data-testid="modal-close"]')
  await expect(page.locator('[data-testid="change-email-modal"]')).not.toBeVisible()

  // Reopen modal
  await page.click('text=Change Email')
  await expect(page.locator('[data-testid="change-email-modal"]')).toBeVisible()

  // Close modal (Escape key)
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-testid="change-email-modal"]')).not.toBeVisible()

  // Reopen modal
  await page.click('text=Change Email')
  await expect(page.locator('[data-testid="change-email-modal"]')).toBeVisible()

  // Close modal (backdrop click)
  await page.click('[data-testid="modal-backdrop"]')
  await expect(page.locator('[data-testid="change-email-modal"]')).not.toBeVisible()
})
```

### Test 29: Cancel Subscription Modal Navigation

```typescript
test('Cancel Subscription modal navigation', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#subscription')
  
  // Open modal
  await page.click('button:has-text("Cancel Subscription")')
  await expect(page.locator('[data-testid="cancel-modal"]')).toBeVisible()

  // Cancel (close modal)
  await page.click('button:has-text("No, Keep Subscription")')
  await expect(page.locator('[data-testid="cancel-modal"]')).not.toBeVisible()

  // Verify still on subscription tab
  expect(page.url()).toContain('#subscription')
})
```

### Test 30: Create API Key Modal Navigation

```typescript
test('Create API Key modal navigation', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#api')
  
  // Open modal
  await page.click('button:has-text("Create API Key")')
  await expect(page.locator('[data-testid="create-api-key-modal"]')).toBeVisible()

  // Close without creating
  await page.click('button:has-text("Cancel")')
  await expect(page.locator('[data-testid="create-api-key-modal"]')).not.toBeVisible()

  // Verify still on API tab
  expect(page.url()).toContain('#api')
})
```

---

## Deep Linking

### Test 31: Email Link to Subscription Tab

```typescript
test('Email link directs to Subscription tab', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  // Simulate clicking link from email (e.g., "Upgrade your account")
  await page.goto('http://localhost:3060/settings#subscription')

  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Subscription')
  await expect(page.locator('[data-testid="subscription-details"]')).toBeVisible()
  await expect(page.locator('button:has-text("Upgrade")')).toBeVisible()
})
```

### Test 32: Notification Link to Instagram Tab

```typescript
test('Notification link directs to Instagram tab', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  // Simulate clicking notification about Instagram token expiry
  await page.goto('http://localhost:3060/settings#instagram')

  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Instagram')
  await expect(page.locator('[data-testid="instagram-section"]')).toBeVisible()
})
```

---

## Summary

**Total Navigation Tests:** 32
- Entry Points: 4 tests (Dashboard, Header Menu, Direct URL, Upgrade prompt)
- Exit Points: 4 tests (Dashboard, Editor, Stripe redirect, Instagram OAuth)
- Tab Navigation: 7 tests (Security, Subscription, Instagram, Notifications, Privacy, API, Account)
- URL Hash Handling: 9 tests (All tabs + invalid hash fallback)
- Browser Navigation: 3 tests (Back, Forward, Refresh)
- Modal Navigation: 3 tests (Change Email, Cancel Subscription, Create API Key)
- Deep Linking: 2 tests (Email link, Notification link)

**Navigation Patterns:**
- ✅ All entry points tested
- ✅ All exit points tested
- ✅ All tab switches tested
- ✅ URL hash preservation on reload
- ✅ Browser back/forward support
- ✅ Modal open/close flows
- ✅ Deep linking support (email, notifications)
- ✅ Keyboard navigation (Escape to close modals)
- ✅ Invalid hash fallback handling
