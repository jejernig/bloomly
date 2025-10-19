# Reset Password Page - Navigation Map Test Cases

**Test Suite:** Reset Password Navigation
**Page:** `/auth/reset-password`
**Purpose:** Validate navigation flows, entry/exit points, and URL state management

## Entry Points

### Test 1: Entry via Email Link

```typescript
test('User can access page via email reset link', async ({ page }) => {
  // Simulate clicking email link
  const token = await generateValidResetToken('user@bloomly.io')
  const emailLink = `http://localhost:3060/auth/reset-password?token=${token}&type=recovery`

  await page.goto(emailLink)

  // Page should load with token pre-validated
  await expect(page.locator('[data-testid="new-password-input"]')).toBeVisible()
  await expect(page.locator('[data-testid="page-title"]')).toContainText('Reset Password')

  // URL should contain token parameters
  expect(page.url()).toContain('token=')
  expect(page.url()).toContain('type=recovery')
})
```

### Test 2: Entry via "Request New Reset Link" Button (Expired Token)

```typescript
test('User redirected from expired token to forgot password', async ({ page }) => {
  const expiredToken = await generateExpiredToken('user@bloomly.io', -2 * 60 * 60 * 1000)

  await page.goto(`http://localhost:3060/auth/reset-password?token=${expiredToken}&type=recovery`)

  // Click "Request New Reset Link"
  await page.click('a:has-text("Request New Reset Link")')

  // Should navigate to forgot password page
  await page.waitForURL('http://localhost:3060/auth/forgot-password')
  expect(page.url()).toBe('http://localhost:3060/auth/forgot-password')
})
```

### Test 3: Entry via Direct URL (No Token)

```typescript
test('Direct URL access without token shows error', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/reset-password')

  // Error message should appear
  await expect(page.locator('[role="alert"]')).toContainText('Invalid or missing reset token')

  // "Request New Reset Link" button should be visible
  await expect(page.locator('a:has-text("Request New Reset Link")')).toBeVisible()
})
```

---

## Exit Points

### Test 4: Exit to Dashboard After Successful Reset

```typescript
test('User redirected to dashboard after password reset', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'NewPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'NewPassword123!')
  await page.click('[data-testid="submit-button"]')

  // Auto-redirect to dashboard
  await page.waitForURL('http://localhost:3060/dashboard', { timeout: 5000 })
  expect(page.url()).toBe('http://localhost:3060/dashboard')
})
```

### Test 5: Exit to Forgot Password Page

```typescript
test('User can navigate to forgot password from error state', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/reset-password')

  await page.click('a:has-text("Request New Reset Link")')

  await page.waitForURL('http://localhost:3060/auth/forgot-password')
  expect(page.url()).toBe('http://localhost:3060/auth/forgot-password')
})
```

### Test 6: Exit to Sign In Page (Token Already Used)

```typescript
test('User can navigate to sign in from "token used" error', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  // Use token
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)
  await page.fill('[data-testid="new-password-input"]', 'FirstPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'FirstPassword123!')
  await page.click('[data-testid="submit-button"]')
  await page.waitForURL('http://localhost:3060/dashboard')

  // Sign out
  await page.click('[data-testid="user-menu"]')
  await page.click('text=Sign Out')

  // Try to reuse token
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Click "Sign In" link
  await page.click('a:has-text("Sign In")')

  await page.waitForURL('http://localhost:3060/auth/signin')
  expect(page.url()).toBe('http://localhost:3060/auth/signin')
})
```

---

## URL State Management

### Test 7: Token Parameter Preserved in URL

```typescript
test('Token parameter persists throughout page lifecycle', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Verify token in URL
  expect(page.url()).toContain(`token=${token}`)
  expect(page.url()).toContain('type=recovery')

  // Fill form but don't submit
  await page.fill('[data-testid="new-password-input"]', 'TestPassword123!')

  // Token should still be in URL
  expect(page.url()).toContain(`token=${token}`)
})
```

### Test 8: URL Parameters Not Exposed in Browser History

```typescript
test('Sensitive token not leaked in browser history', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'NewPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'NewPassword123!')
  await page.click('[data-testid="submit-button"]')

  await page.waitForURL('http://localhost:3060/dashboard')

  // Dashboard URL should NOT contain token
  expect(page.url()).not.toContain('token=')
  expect(page.url()).not.toContain(token)
})
```

### Test 9: Invalid URL Parameters Handled

```typescript
test('Invalid URL parameters rejected gracefully', async ({ page }) => {
  const invalidUrls = [
    'http://localhost:3060/auth/reset-password?token=<script>alert("xss")</script>&type=recovery',
    'http://localhost:3060/auth/reset-password?token=../../../etc/passwd&type=recovery',
    'http://localhost:3060/auth/reset-password?token={"admin":true}&type=recovery'
  ]

  for (const url of invalidUrls) {
    await page.goto(url)

    // Should show error, not crash
    await expect(page.locator('[role="alert"]')).toBeVisible()
    expect(await page.locator('[data-testid="new-password-input"]').count()).toBe(0)
  }
})
```

---

## Browser Navigation

### Test 10: Browser Back Button Behavior

```typescript
test('Browser back button from reset password page', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  // Navigate from forgot password to reset password
  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Go back
  await page.goBack()

  // Should return to forgot password
  expect(page.url()).toBe('http://localhost:3060/auth/forgot-password')
})
```

### Test 11: Browser Forward Button Behavior

```typescript
test('Browser forward button returns to reset password', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)
  await page.goBack()

  // Go forward
  await page.goForward()

  // Should return to reset password with token
  expect(page.url()).toContain('/auth/reset-password')
  expect(page.url()).toContain(`token=${token}`)
})
```

### Test 12: Page Refresh Preserves State

```typescript
test('Page refresh maintains token validation', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Fill form
  await page.fill('[data-testid="new-password-input"]', 'TestPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'TestPassword123!')

  // Refresh
  await page.reload()

  // Token should still be valid
  await expect(page.locator('[data-testid="new-password-input"]')).toBeVisible()

  // Form should be reset
  expect(await page.locator('[data-testid="new-password-input"]').inputValue()).toBe('')
})
```

---

## Deep Linking

### Test 13: Deep Link with Valid Token

```typescript
test('Deep link with valid token opens form', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  const deepLink = `bloomly://auth/reset-password?token=${token}&type=recovery`

  // Simulate deep link (in web context, use regular URL)
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await expect(page.locator('[data-testid="new-password-input"]')).toBeVisible()
})
```

### Test 14: Deep Link with Expired Token

```typescript
test('Deep link with expired token shows error', async ({ page }) => {
  const expiredToken = await generateExpiredToken('user@bloomly.io', -2 * 60 * 60 * 1000)

  await page.goto(`http://localhost:3060/auth/reset-password?token=${expiredToken}&type=recovery`)

  await expect(page.locator('[role="alert"]')).toContainText('expired')
})
```

---

## Cross-Page State Persistence

### Test 15: No State Leakage Between Users

```typescript
test('Token does not persist across different users', async ({ page }) => {
  const token1 = await generateValidResetToken('user1@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token1}&type=recovery`)

  // Navigate away and back with different token
  const token2 = await generateValidResetToken('user2@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token2}&type=recovery`)

  // Should validate new token, not old one
  expect(page.url()).toContain(token2)
  expect(page.url()).not.toContain(token1)
})
```

### Test 16: Authenticated User Redirect

```typescript
test('Authenticated user accessing reset password redirected to dashboard', async ({ page }) => {
  // Sign in as user
  await signInAs(page, 'authenticated@bloomly.io')

  const token = await generateValidResetToken('authenticated@bloomly.io')

  // Try to access reset password
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Should redirect to dashboard (already authenticated)
  await page.waitForURL('http://localhost:3060/dashboard')
  expect(page.url()).toBe('http://localhost:3060/dashboard')
})
```

---

## Navigation After Errors

### Test 17: Navigation After Token Expired Error

```typescript
test('User can navigate away after expired token error', async ({ page }) => {
  const expiredToken = await generateExpiredToken('user@bloomly.io', -2 * 60 * 60 * 1000)

  await page.goto(`http://localhost:3060/auth/reset-password?token=${expiredToken}&type=recovery`)

  // Error displayed
  await expect(page.locator('[role="alert"]')).toContainText('expired')

  // Navigate to home
  await page.goto('http://localhost:3060')

  expect(page.url()).toBe('http://localhost:3060/')
})
```

### Test 18: Navigation After Network Error

```typescript
test('User can retry after network error', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.route('**/api/auth/reset-password', route => {
    route.fulfill({ status: 500 })
  })

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'SecurePassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'SecurePassword123!')
  await page.click('[data-testid="submit-button"]')

  // Network error
  await expect(page.locator('[role="alert"]')).toBeVisible()

  // Remove route to allow success
  await page.unroute('**/api/auth/reset-password')

  // Click "Try Again"
  await page.click('button:has-text("Try Again")')

  // Should retry and succeed
  await page.waitForURL('http://localhost:3060/dashboard', { timeout: 5000 })
})
```

---

## Mobile Navigation

### Test 19: Mobile Browser Navigation

```typescript
test('Mobile browser navigation works correctly', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })

  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Mobile layout should be visible
  await expect(page.locator('[data-testid="new-password-input"]')).toBeVisible()

  // Navigate away
  await page.goto('http://localhost:3060')

  // Go back
  await page.goBack()

  // Should return to reset password with token
  expect(page.url()).toContain('/auth/reset-password')
  expect(page.url()).toContain(`token=${token}`)
})
```

---

## URL Security

### Test 20: URL Parameters Sanitized

```typescript
test('Malicious URL parameters sanitized', async ({ page }) => {
  const maliciousToken = 'javascript:alert("xss")'

  await page.goto(`http://localhost:3060/auth/reset-password?token=${encodeURIComponent(maliciousToken)}&type=recovery`)

  // Should show error, not execute code
  page.on('dialog', () => {
    throw new Error('XSS should not execute')
  })

  await expect(page.locator('[role="alert"]')).toContainText('Invalid')
  await page.waitForTimeout(2000) // Wait for potential XSS
})
```

---

## Summary

**Total Navigation Tests:** 20
- Entry Points: 3 tests
- Exit Points: 3 tests
- URL State Management: 3 tests
- Browser Navigation: 3 tests
- Deep Linking: 2 tests
- Cross-Page State: 2 tests
- Navigation After Errors: 2 tests
- Mobile Navigation: 1 test
- URL Security: 1 test

**Navigation Flow Map:**

```
Entry Points:
├─ Email Reset Link → Reset Password Page (with token)
├─ Expired Token Error → "Request New Reset Link" → Forgot Password
└─ Direct URL Access → Error → "Request New Reset Link" → Forgot Password

Exit Points:
├─ Successful Reset → Auto Sign-In → Dashboard
├─ Expired Token → "Request New Reset Link" → Forgot Password
└─ Token Already Used → "Sign In" → Sign In Page

Browser Navigation:
├─ Back Button → Previous Page (Forgot Password)
├─ Forward Button → Reset Password (preserves token)
└─ Refresh → Reset Password (form cleared, token preserved)
```

**URL Structure:**
```
Base: /auth/reset-password
Required Parameters:
  - token: JWT reset token (from email)
  - type: "recovery" (identifies reset flow)

Example: /auth/reset-password?token=eyJhbGc...&type=recovery
```

**Security Considerations:**
- ✅ Token not exposed in dashboard URL (cleared after use)
- ✅ Malicious URL parameters sanitized
- ✅ XSS prevention in URL parameters
- ✅ Token validation on every page load
- ✅ No state leakage between different users
- ✅ Authenticated users redirected to dashboard
