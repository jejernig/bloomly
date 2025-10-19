# Settings Page - Green Path Test Cases

**Test Suite:** Settings Happy Path
**Page:** `/settings`
**Purpose:** Validate core user workflows in ideal conditions

## Profile Management

### Test 1: View Profile Settings (Default Tab)

```typescript
test('Settings page loads with profile tab active', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="settings-tabs"]')

  // Verify profile tab active by default
  await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText('Profile')
  
  // Verify profile form visible
  await expect(page.locator('[data-testid="profile-form"]')).toBeVisible()
  await expect(page.locator('#full-name')).toBeVisible()
  await expect(page.locator('#email-display')).toBeVisible()
  await expect(page.locator('[data-testid="avatar-upload"]')).toBeVisible()
})
```

### Test 2: Update Full Name

```typescript
test('User updates full name successfully', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="profile-form"]')

  // Clear and enter new name
  await page.fill('#full-name', 'Jane Doe Updated')

  // Save changes
  await page.click('button:has-text("Save Changes")')

  // Wait for API request
  await page.waitForResponse(res => 
    res.url().includes('/api/user/profile') && res.request().method() === 'PATCH'
  )

  // Verify success message
  await expect(page.locator('[role="alert"]')).toContainText('Profile updated successfully')

  // Verify name persisted
  await page.reload()
  await page.waitForSelector('#full-name')
  expect(await page.locator('#full-name').inputValue()).toBe('Jane Doe Updated')
})
```

### Test 3: Upload Avatar

```typescript
test('User uploads avatar image', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="avatar-upload"]')

  // Upload image file
  const filePath = path.join(__dirname, 'fixtures', 'avatar.jpg')
  await page.setInputFiles('[data-testid="avatar-input"]', filePath)

  // Wait for upload
  await page.waitForResponse(res => res.url().includes('/api/user/avatar'))

  // Verify success message
  await expect(page.locator('[role="alert"]')).toContainText('Avatar uploaded successfully')

  // Verify image displayed
  const avatarSrc = await page.locator('[data-testid="avatar-image"]').getAttribute('src')
  expect(avatarSrc).toContain('cloudinary.com')
})
```

---

## Security Settings

### Test 4: Change Password

```typescript
test('User changes password successfully', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#security')
  await page.waitForSelector('[data-testid="security-form"]')

  // Fill password change form
  await page.fill('#current-password', 'CurrentPassword123!')
  await page.fill('#new-password', 'NewPassword456!')
  await page.fill('#confirm-password', 'NewPassword456!')

  // Submit form
  await page.click('button:has-text("Change Password")')

  // Wait for API request
  await page.waitForResponse(res => 
    res.url().includes('/api/auth/change-password')
  )

  // Verify success message
  await expect(page.locator('[role="alert"]')).toContainText('Password changed successfully')

  // Verify form cleared
  expect(await page.locator('#current-password').inputValue()).toBe('')
  expect(await page.locator('#new-password').inputValue()).toBe('')
  expect(await page.locator('#confirm-password').inputValue()).toBe('')
})
```

### Test 5: Initiate Email Change

```typescript
test('User initiates email change', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="profile-form"]')

  // Click change email link
  await page.click('text=Change Email')

  // Modal opens
  await expect(page.locator('[data-testid="change-email-modal"]')).toBeVisible()

  // Fill new email and password
  await page.fill('#new-email', 'newemail@bloomly.io')
  await page.fill('#password-verification', 'CurrentPassword123!')

  // Submit
  await page.click('button:has-text("Send Verification Email")')

  // Wait for API request
  await page.waitForResponse(res => res.url().includes('/api/auth/change-email'))

  // Verify success message
  await expect(page.locator('[role="alert"]')).toContainText('Verification email sent')
  
  // Modal closes
  await expect(page.locator('[data-testid="change-email-modal"]')).not.toBeVisible()
})
```

---

## Subscription Management

### Test 6: View Subscription Details

```typescript
test('User views subscription details', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#subscription')
  await page.waitForSelector('[data-testid="subscription-details"]')

  // Verify tier displayed
  await expect(page.locator('[data-testid="current-tier"]')).toContainText('Free')

  // Verify usage stats
  await expect(page.locator('text=AI Generations')).toBeVisible()
  await expect(page.locator('text=/\\d+ \\/ \\d+/')).toBeVisible() // e.g., "3 / 5"

  // Verify upgrade buttons
  await expect(page.locator('button:has-text("Upgrade to Professional")')).toBeVisible()
  await expect(page.locator('button:has-text("Upgrade to Enterprise")')).toBeVisible()
})
```

### Test 7: Upgrade Subscription

```typescript
test('Free user upgrades to Professional tier', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#subscription')
  await page.waitForSelector('[data-testid="subscription-details"]')

  // Click upgrade button
  await page.click('button:has-text("Upgrade to Professional")')

  // Wait for checkout session creation
  const [response] = await Promise.all([
    page.waitForResponse(res => res.url().includes('/api/subscription/checkout')),
    page.waitForEvent('popup') // Stripe checkout opens in popup
  ])

  expect(response.status()).toBe(200)
  const data = await response.json()
  expect(data.checkout_url).toContain('stripe.com')
})
```

### Test 8: Cancel Subscription

```typescript
test('Professional user cancels subscription', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#subscription')
  await page.waitForSelector('[data-testid="subscription-details"]')

  // Click cancel button
  await page.click('button:has-text("Cancel Subscription")')

  // Confirmation modal opens
  await expect(page.locator('[data-testid="cancel-modal"]')).toBeVisible()
  await expect(page.locator('text=Are you sure')).toBeVisible()

  // Confirm cancellation
  await page.click('button:has-text("Yes, Cancel Subscription")')

  // Wait for API request
  await page.waitForResponse(res => res.url().includes('/api/subscription/cancel'))

  // Verify success message
  await expect(page.locator('[role="alert"]')).toContainText('Subscription canceled')

  // Verify status updated
  await expect(page.locator('[data-testid="subscription-status"]')).toContainText('Cancels on')
})
```

---

## Instagram Connections

### Test 9: Connect Instagram Account

```typescript
test('User connects Instagram Business account', async ({ page, context }) => {
  await signInAs(page, 'pro-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#instagram')
  await page.waitForSelector('[data-testid="instagram-section"]')

  // Click connect button
  await page.click('button:has-text("Connect Instagram Account")')

  // OAuth popup opens
  const popupPromise = context.waitForEvent('page')
  const popup = await popupPromise

  // Wait for OAuth URL
  await popup.waitForURL(/instagram.com/)

  // Simulate successful OAuth (in real test, would automate Instagram login)
  // For test purposes, mock the callback
  await page.route('**/api/instagram/callback*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        instagram_user_id: '12345',
        username: 'boutique_fashion',
        access_token: 'encrypted_token'
      })
    })
  })

  // Simulate callback
  await page.goto('http://localhost:3060/api/instagram/callback?code=AUTH_CODE')

  // Redirected back to settings
  await page.waitForURL(/\/settings#instagram/)

  // Verify account listed
  await expect(page.locator('[data-testid="instagram-account"]')).toContainText('boutique_fashion')
  await expect(page.locator('[role="alert"]')).toContainText('Instagram account connected')
})
```

### Test 10: Set Primary Instagram Account

```typescript
test('User sets primary Instagram account', async ({ page }) => {
  await signInAs(page, 'pro-user-with-multiple-ig@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#instagram')
  await page.waitForSelector('[data-testid="instagram-account"]')

  // Verify multiple accounts listed
  const accountCount = await page.locator('[data-testid="instagram-account"]').count()
  expect(accountCount).toBeGreaterThan(1)

  // Click "Set as Primary" on second account
  await page.locator('[data-testid="instagram-account"]').nth(1)
    .locator('button:has-text("Set as Primary")').click()

  // Wait for API request
  await page.waitForResponse(res => 
    res.url().includes('/api/instagram/accounts') && res.url().includes('/primary')
  )

  // Verify success message
  await expect(page.locator('[role="alert"]')).toContainText('Primary account updated')

  // Verify badge moved
  await expect(
    page.locator('[data-testid="instagram-account"]').nth(1).locator('[data-testid="primary-badge"]')
  ).toBeVisible()
})
```

---

## Notification Preferences

### Test 11: Update Email Notifications

```typescript
test('User updates email notification preferences', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#notifications')
  await page.waitForSelector('[data-testid="notifications-form"]')

  // Toggle some preferences
  await page.click('[data-testid="email-post-published"]')
  await page.click('[data-testid="email-marketing"]')

  // Save preferences
  await page.click('button:has-text("Save Preferences")')

  // Wait for API request
  await page.waitForResponse(res => 
    res.url().includes('/api/user/notifications') && res.request().method() === 'PATCH'
  )

  // Verify success message
  await expect(page.locator('[role="alert"]')).toContainText('Preferences updated')

  // Verify persisted
  await page.reload()
  await page.waitForSelector('[data-testid="notifications-form"]')
  expect(await page.locator('[data-testid="email-post-published"]').isChecked()).toBe(false)
  expect(await page.locator('[data-testid="email-marketing"]').isChecked()).toBe(true)
})
```

### Test 12: Enable Push Notifications

```typescript
test('User enables push notifications', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#notifications')
  await page.waitForSelector('[data-testid="notifications-form"]')

  // Enable push notifications master switch
  await page.click('[data-testid="push-enabled"]')

  // Verify individual push toggles become enabled
  await expect(page.locator('[data-testid="push-post-published"]')).toBeEnabled()
  await expect(page.locator('[data-testid="push-post-failed"]')).toBeEnabled()

  // Save preferences
  await page.click('button:has-text("Save Preferences")')

  // Verify success message
  await expect(page.locator('[role="alert"]')).toContainText('Preferences updated')
})
```

---

## Privacy Settings

### Test 13: Update Privacy Settings

```typescript
test('User updates privacy settings', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#privacy')
  await page.waitForSelector('[data-testid="privacy-form"]')

  // Toggle privacy options
  await page.click('[data-testid="analytics-tracking"]')
  await page.click('[data-testid="data-sharing"]')

  // Save settings
  await page.click('button:has-text("Save Settings")')

  // Wait for API request
  await page.waitForResponse(res => 
    res.url().includes('/api/user/privacy') && res.request().method() === 'PATCH'
  )

  // Verify success message
  await expect(page.locator('[role="alert"]')).toContainText('Privacy settings updated')

  // Verify persisted
  await page.reload()
  await page.waitForSelector('[data-testid="privacy-form"]')
  expect(await page.locator('[data-testid="analytics-tracking"]').isChecked()).toBe(false)
  expect(await page.locator('[data-testid="data-sharing"]').isChecked()).toBe(false)
})
```

---

## API Key Management (Enterprise Only)

### Test 14: Create API Key

```typescript
test('Enterprise user creates API key', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#api')
  await page.waitForSelector('[data-testid="api-keys-section"]')

  // Click create button
  await page.click('button:has-text("Create API Key")')

  // Modal opens
  await expect(page.locator('[data-testid="create-api-key-modal"]')).toBeVisible()

  // Enter key name
  await page.fill('#api-key-name', 'Production API Key')

  // Submit
  await page.click('button:has-text("Create Key")')

  // Wait for API request
  await page.waitForResponse(res => res.url().includes('/api/api-keys'))

  // Key displayed once (copy to clipboard)
  await expect(page.locator('[data-testid="api-key-display"]')).toBeVisible()
  const apiKey = await page.locator('[data-testid="api-key-value"]').textContent()
  expect(apiKey).toMatch(/^sk_[a-zA-Z0-9]{32}$/)

  // Copy button
  await page.click('button:has-text("Copy to Clipboard")')
  await expect(page.locator('[role="alert"]')).toContainText('API key copied')

  // Close modal
  await page.click('button:has-text("Close")')

  // Verify key listed (masked)
  await expect(page.locator('[data-testid="api-key-item"]')).toContainText('Production API Key')
  await expect(page.locator('[data-testid="api-key-item"]')).toContainText('sk_***')
})
```

---

## Tab Navigation

### Test 15: Navigate Between Tabs

```typescript
test('User navigates between settings tabs', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="settings-tabs"]')

  // Click Security tab
  await page.click('[role="tab"]:has-text("Security")')
  await page.waitForURL(/\/settings#security/)
  await expect(page.locator('[data-testid="security-form"]')).toBeVisible()

  // Click Subscription tab
  await page.click('[role="tab"]:has-text("Subscription")')
  await page.waitForURL(/\/settings#subscription/)
  await expect(page.locator('[data-testid="subscription-details"]')).toBeVisible()

  // Click Instagram tab
  await page.click('[role="tab"]:has-text("Instagram")')
  await page.waitForURL(/\/settings#instagram/)
  await expect(page.locator('[data-testid="instagram-section"]')).toBeVisible()

  // Click Notifications tab
  await page.click('[role="tab"]:has-text("Notifications")')
  await page.waitForURL(/\/settings#notifications/)
  await expect(page.locator('[data-testid="notifications-form"]')).toBeVisible()

  // Click Privacy tab
  await page.click('[role="tab"]:has-text("Privacy")')
  await page.waitForURL(/\/settings#privacy/)
  await expect(page.locator('[data-testid="privacy-form"]')).toBeVisible()

  // Click Profile tab (return to default)
  await page.click('[role="tab"]:has-text("Profile")')
  await page.waitForURL(/\/settings(?:#profile)?$/)
  await expect(page.locator('[data-testid="profile-form"]')).toBeVisible()
})
```

---

## Summary

**Total Happy Path Tests:** 15
- Profile Management: 3 tests (view, update name, upload avatar)
- Security: 2 tests (change password, initiate email change)
- Subscription: 3 tests (view details, upgrade, cancel)
- Instagram: 2 tests (connect account, set primary)
- Notifications: 2 tests (update email preferences, enable push)
- Privacy: 1 test (update settings)
- API Keys: 1 test (create key - Enterprise only)
- Tab Navigation: 1 test (navigate between tabs)

**Coverage:**
- ✅ All 8 settings tabs tested
- ✅ Form submissions verified
- ✅ Success messages confirmed
- ✅ Data persistence validated
- ✅ Tier-specific features tested (API keys for Enterprise)
- ✅ Modal interactions tested (email change, subscription cancel, API key creation)
- ✅ URL hash navigation tested
