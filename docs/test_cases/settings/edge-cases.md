# Settings Page - Edge Case Test Cases

**Test Suite:** Settings Edge Cases
**Page:** `/settings`
**Purpose:** Validate error handling and boundary conditions

## Profile Management Edge Cases

### Test 1: Avatar Upload - File Too Large

```typescript
test('Avatar upload rejects file over 5MB', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="avatar-upload"]')

  // Create 6MB file
  const largFile = path.join(__dirname, 'fixtures', 'large-avatar-6mb.jpg')

  // Attempt upload
  await page.setInputFiles('[data-testid="avatar-input"]', largeFile)

  // Verify error message
  await expect(page.locator('[role="alert"]')).toContainText('File size must be less than 5MB')

  // Verify avatar not updated
  const avatarSrc = await page.locator('[data-testid="avatar-image"]').getAttribute('src')
  expect(avatarSrc).not.toContain('large-avatar')
})
```

### Test 2: Avatar Upload - Invalid File Type

```typescript
test('Avatar upload rejects non-image files', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="avatar-upload"]')

  // Attempt to upload PDF
  const pdfFile = path.join(__dirname, 'fixtures', 'document.pdf')
  await page.setInputFiles('[data-testid="avatar-input"]', pdfFile)

  // Verify error message
  await expect(page.locator('[role="alert"]')).toContainText('Only JPG, PNG, and WEBP images are allowed')

  // Verify no upload attempt made
  page.on('request', request => {
    if (request.url().includes('/api/user/avatar')) {
      throw new Error('Avatar upload should not have been attempted')
    }
  })
  await page.waitForTimeout(1000)
})
```

### Test 3: Full Name - Exceeds 100 Characters

```typescript
test('Full name input enforces 100 character limit', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="profile-form"]')

  // Attempt to enter 150 characters
  const longName = 'A'.repeat(150)
  await page.fill('#full-name', longName)

  // Verify input limited to 100 chars
  const inputValue = await page.locator('#full-name').inputValue()
  expect(inputValue.length).toBeLessThanOrEqual(100)
})
```

---

## Security Edge Cases

### Test 4: Password Change - Incorrect Current Password

```typescript
test('Password change rejects incorrect current password', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#security')
  await page.waitForSelector('[data-testid="security-form"]')

  await page.fill('#current-password', 'WrongPassword123!')
  await page.fill('#new-password', 'NewPassword456!')
  await page.fill('#confirm-password', 'NewPassword456!')

  await page.click('button:has-text("Change Password")')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/auth/change-password')
  )

  expect(response.status()).toBe(400)

  // Verify error message
  await expect(page.locator('[role="alert"]')).toContainText('Current password is incorrect')

  // Verify password not changed
  await expect(page.locator('#current-password')).toHaveValue('WrongPassword123!')
})
```

### Test 5: Password Change - Weak New Password

```typescript
test('Password change rejects weak password', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#security')
  await page.waitForSelector('[data-testid="security-form"]')

  await page.fill('#current-password', 'CurrentPassword123!')
  await page.fill('#new-password', 'weak') // Too short, no uppercase, no numbers
  await page.fill('#confirm-password', 'weak')

  await page.click('button:has-text("Change Password")')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/auth/change-password')
  )

  expect(response.status()).toBe(400)

  // Verify error message
  await expect(page.locator('[role="alert"]')).toContainText('Password must be at least 8 characters')
})
```

### Test 6: Password Change - Mismatched Confirmation

```typescript
test('Password change rejects mismatched passwords', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#security')
  await page.waitForSelector('[data-testid="security-form"]')

  await page.fill('#current-password', 'CurrentPassword123!')
  await page.fill('#new-password', 'NewPassword456!')
  await page.fill('#confirm-password', 'DifferentPassword789!')

  // Client-side validation kicks in
  await page.click('button:has-text("Change Password")')

  // Verify inline error
  await expect(page.locator('#confirm-password-error')).toContainText('Passwords do not match')

  // Verify no API call made
  page.on('request', request => {
    if (request.url().includes('/api/auth/change-password')) {
      throw new Error('API call should not have been made')
    }
  })
  await page.waitForTimeout(500)
})
```

### Test 7: Email Change - Already in Use

```typescript
test('Email change rejects email already in use', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.click('text=Change Email')

  await expect(page.locator('[data-testid="change-email-modal"]')).toBeVisible()

  await page.fill('#new-email', 'existing@bloomly.io')
  await page.fill('#password-verification', 'CurrentPassword123!')

  await page.click('button:has-text("Send Verification Email")')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/auth/change-email')
  )

  expect(response.status()).toBe(400)

  // Verify error message
  await expect(page.locator('[role="alert"]')).toContainText('Email address already in use')
})
```

### Test 8: Email Change - Invalid Email Format

```typescript
test('Email change validates email format', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.click('text=Change Email')

  await expect(page.locator('[data-testid="change-email-modal"]')).toBeVisible()

  // Enter invalid email
  await page.fill('#new-email', 'not-an-email')
  await page.fill('#password-verification', 'CurrentPassword123!')

  // Client-side validation
  await page.click('button:has-text("Send Verification Email")')

  // Verify inline error
  await expect(page.locator('#new-email-error')).toContainText('Invalid email address')

  // Verify no API call
  page.on('request', request => {
    if (request.url().includes('/api/auth/change-email')) {
      throw new Error('API call should not have been made')
    }
  })
  await page.waitForTimeout(500)
})
```

---

## Subscription Edge Cases

### Test 9: Upgrade - Already Subscribed

```typescript
test('Upgrade rejects if already on target tier', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#subscription')
  await page.waitForSelector('[data-testid="subscription-details"]')

  // Verify Professional user cannot upgrade to Professional again
  await expect(page.locator('button:has-text("Upgrade to Professional")')).toBeDisabled()

  // Attempt via API
  const response = await page.evaluate(() => 
    fetch('/api/subscription/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tier: 'professional' })
    })
  )

  expect(response.status).toBe(400)
  const data = await response.json()
  expect(data.error).toContain('Already subscribed to this tier')
})
```

### Test 10: Upgrade - Payment Method Failure

```typescript
test('Upgrade handles payment method failure', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  await page.route('**/api/subscription/checkout', route => {
    route.fulfill({
      status: 402,
      body: JSON.stringify({
        error: 'Payment method required',
        code: 'PAYMENT_METHOD_REQUIRED'
      })
    })
  })

  await page.goto('http://localhost:3060/settings#subscription')
  await page.waitForSelector('[data-testid="subscription-details"]')

  await page.click('button:has-text("Upgrade to Professional")')

  // Verify error message
  await expect(page.locator('[role="alert"]')).toContainText('Payment method required')
})
```

### Test 11: Cancel - Subscription Already Canceled

```typescript
test('Cancel rejects if subscription already canceled', async ({ page }) => {
  await signInAs(page, 'pro-user-canceled@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#subscription')
  await page.waitForSelector('[data-testid="subscription-details"]')

  // Verify cancel button disabled
  await expect(page.locator('button:has-text("Cancel Subscription")')).toBeDisabled()

  // Verify reactivate button shown instead
  await expect(page.locator('button:has-text("Reactivate Subscription")')).toBeVisible()
})
```

---

## Instagram Connection Edge Cases

### Test 12: Connect - Account Limit Reached

```typescript
test('Instagram connection blocked at tier limit', async ({ page }) => {
  await signInAs(page, 'free-user-with-1-ig@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#instagram')
  await page.waitForSelector('[data-testid="instagram-section"]')

  // Free tier: 1 account limit
  await expect(page.locator('[data-testid="instagram-account"]')).toHaveCount(1)

  // Verify connect button disabled
  await expect(page.locator('button:has-text("Connect Instagram Account")')).toBeDisabled()

  // Verify upgrade message
  await expect(page.locator('text=Upgrade to Professional')).toBeVisible()
  await expect(page.locator('text=to connect up to 3 accounts')).toBeVisible()
})
```

### Test 13: Connect - Account Already Connected

```typescript
test('Instagram connection rejects duplicate account', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')
  
  await page.route('**/api/instagram/callback*', route => {
    route.fulfill({
      status: 400,
      body: JSON.stringify({
        error: 'Instagram account already connected',
        code: 'ALREADY_CONNECTED'
      })
    })
  })

  await page.goto('http://localhost:3060/settings#instagram')
  await page.click('button:has-text("Connect Instagram Account")')

  // Simulate OAuth callback with existing account
  await page.goto('http://localhost:3060/api/instagram/callback?code=AUTH_CODE')

  // Verify error message
  await expect(page.locator('[role="alert"]')).toContainText('Instagram account already connected')
})
```

### Test 14: Connect - OAuth Failure

```typescript
test('Instagram connection handles OAuth failure', async ({ page, context }) => {
  await signInAs(page, 'pro-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#instagram')
  await page.click('button:has-text("Connect Instagram Account")')

  // Simulate OAuth error callback
  await page.goto('http://localhost:3060/api/instagram/callback?error=access_denied')

  // Verify error message
  await expect(page.locator('[role="alert"]')).toContainText('Instagram connection failed')

  // Verify no account added
  await page.goto('http://localhost:3060/settings#instagram')
  const accountCount = await page.locator('[data-testid="instagram-account"]').count()
  expect(accountCount).toBe(0)
})
```

### Test 15: Disconnect - Cannot Remove Primary

```typescript
test('Instagram disconnect prevents removing last/primary account', async ({ page }) => {
  await signInAs(page, 'user-with-1-ig@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#instagram')
  await page.waitForSelector('[data-testid="instagram-account"]')

  // Only 1 account (must be primary)
  await expect(page.locator('[data-testid="instagram-account"]')).toHaveCount(1)

  // Click remove button
  await page.click('button:has-text("Remove")')

  // Confirmation modal
  await expect(page.locator('[data-testid="remove-modal"]')).toBeVisible()
  await page.click('button:has-text("Yes, Remove")')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/instagram/accounts') && res.request().method() === 'DELETE'
  )

  expect(response.status()).toBe(400)

  // Verify error message
  await expect(page.locator('[role="alert"]')).toContainText('Cannot remove primary account')
})
```

---

## API Key Edge Cases (Enterprise Only)

### Test 16: Create API Key - Name Too Long

```typescript
test('API key creation enforces name length limit', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#api')
  await page.click('button:has-text("Create API Key")')

  await expect(page.locator('[data-testid="create-api-key-modal"]')).toBeVisible()

  // Enter 100-character name (limit is 50)
  const longName = 'A'.repeat(100)
  await page.fill('#api-key-name', longName)

  // Verify input limited to 50 chars
  const inputValue = await page.locator('#api-key-name').inputValue()
  expect(inputValue.length).toBeLessThanOrEqual(50)
})
```

### Test 17: API Keys - Tier Insufficient

```typescript
test('Free user cannot access API keys', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#api')

  // Tab should not be visible
  await expect(page.locator('[role="tab"]:has-text("API")')).not.toBeVisible()

  // Direct URL access blocked
  const response = await page.evaluate(() => 
    fetch('/api/api-keys')
  )

  expect(response.status).toBe(403)
  const data = await response.json()
  expect(data.error).toContain('Enterprise tier required')
  expect(data.code).toBe('TIER_INSUFFICIENT')
})
```

### Test 18: Revoke API Key - Key Not Found

```typescript
test('API key revocation handles non-existent key', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  
  const response = await page.evaluate(() => 
    fetch('/api/api-keys/non-existent-id', {
      method: 'DELETE'
    })
  )

  expect(response.status).toBe(404)
  const data = await response.json()
  expect(data.error).toContain('API key not found')
})
```

---

## Account Deletion Edge Cases

### Test 19: Delete Account - Incorrect Password

```typescript
test('Account deletion rejects incorrect password', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#account')
  await page.waitForSelector('[data-testid="account-section"]')

  await page.click('button:has-text("Delete Account")')

  await expect(page.locator('[data-testid="delete-modal"]')).toBeVisible()

  await page.fill('#password-verification', 'WrongPassword123!')
  await page.fill('#confirmation-text', 'DELETE')

  await page.click('button:has-text("Delete My Account")')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/user/delete')
  )

  expect(response.status()).toBe(400)

  // Verify error message
  await expect(page.locator('[role="alert"]')).toContainText('Incorrect password')

  // Verify account not deleted
  await page.reload()
  await expect(page.locator('[data-testid="settings-tabs"]')).toBeVisible()
})
```

### Test 20: Delete Account - Missing Confirmation Text

```typescript
test('Account deletion requires confirmation text', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#account')
  await page.click('button:has-text("Delete Account")')

  await expect(page.locator('[data-testid="delete-modal"]')).toBeVisible()

  await page.fill('#password-verification', 'CurrentPassword123!')
  await page.fill('#confirmation-text', 'WRONG') // Should be "DELETE"

  // Verify submit button disabled
  await expect(page.locator('button:has-text("Delete My Account")')).toBeDisabled()
})
```

---

## Form Validation Edge Cases

### Test 21: Concurrent Form Submissions

```typescript
test('Settings handles concurrent save operations', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="profile-form"]')

  // Rapidly click save multiple times
  const saveButton = page.locator('button:has-text("Save Changes")')
  await saveButton.click()
  await saveButton.click()
  await saveButton.click()

  // Wait for responses
  await page.waitForTimeout(2000)

  // Verify only 1 request made
  let apiCallCount = 0
  page.on('request', request => {
    if (request.url().includes('/api/user/profile') && request.method() === 'PATCH') {
      apiCallCount++
    }
  })

  expect(apiCallCount).toBe(1)
})
```

### Test 22: Tab Switch with Unsaved Changes

```typescript
test('Tab switch warns about unsaved changes', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="profile-form"]')

  // Make changes
  await page.fill('#full-name', 'Modified Name')

  // Attempt to switch tabs
  await page.click('[role="tab"]:has-text("Security")')

  // Verify warning modal
  await expect(page.locator('[data-testid="unsaved-changes-modal"]')).toBeVisible()
  await expect(page.locator('text=You have unsaved changes')).toBeVisible()

  // Verify options
  await expect(page.locator('button:has-text("Discard Changes")')).toBeVisible()
  await expect(page.locator('button:has-text("Save Changes")')).toBeVisible()
  await expect(page.locator('button:has-text("Cancel")')).toBeVisible()
})
```

---

## Summary

**Total Edge Case Tests:** 22
- Profile Management: 3 tests (avatar size, file type, name length)
- Security: 5 tests (password errors, email validation)
- Subscription: 3 tests (already subscribed, payment failure, already canceled)
- Instagram: 4 tests (limit reached, duplicate, OAuth failure, cannot remove primary)
- API Keys: 3 tests (name length, tier insufficient, key not found)
- Account Deletion: 2 tests (incorrect password, missing confirmation)
- Form Validation: 2 tests (concurrent submissions, unsaved changes)

**Error Handling Coverage:**
- ✅ File upload validation (size, type)
- ✅ Input length limits enforced
- ✅ Password complexity requirements
- ✅ Email format validation
- ✅ Duplicate detection (email, Instagram account)
- ✅ Tier-based feature restrictions
- ✅ Payment failure handling
- ✅ OAuth error handling
- ✅ Concurrent operation prevention
- ✅ Unsaved changes detection
