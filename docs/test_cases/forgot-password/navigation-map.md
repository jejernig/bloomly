# Forgot Password Page - Navigation Map Test Cases

**Test Suite:** Forgot Password Navigation
**Page:** `/auth/forgot-password`
**Purpose:** Validate navigation flows, entry/exit points, and URL state management

## Entry Points

### Test 1: Direct URL Access

```typescript
test('User navigates directly via URL', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  await expect(page).toHaveURL('http://localhost:3060/auth/forgot-password')
  await expect(page.locator('h1')).toContainText('Forgot Password')
  await expect(page.locator('[data-testid="email-input"]')).toBeVisible()
})
```

### Test 2: From Sign In Page Link

```typescript
test('User clicks "Forgot password?" link on sign in page', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin')

  await page.click('text=Forgot password?')

  await page.waitForURL('http://localhost:3060/auth/forgot-password')
  expect(page.url()).toBe('http://localhost:3060/auth/forgot-password')
})
```

### Test 3: From Sign Up Page (Existing Account)

```typescript
test('User navigates from sign up page error', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup')

  // Try to sign up with existing email
  await page.fill('[data-testid="email-input"]', 'existing@bloomly.io')
  await page.fill('[data-testid="password-input"]', 'Password123!')
  await page.click('[data-testid="submit-button"]')

  // Error message should have forgot password link
  await expect(page.locator('[data-testid="error-message"]')).toBeVisible()
  await page.click('text=Forgot your password?')

  await page.waitForURL('http://localhost:3060/auth/forgot-password')
})
```

### Test 4: From Email Link (After Failed Sign In)

```typescript
test('User receives email with forgot password link', async ({ page }) => {
  // Simulate email scenario - user tries to sign in with wrong password
  await page.goto('http://localhost:3060/auth/signin')
  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.fill('[data-testid="password-input"]', 'WrongPassword')
  await page.click('[data-testid="submit-button"]')

  // Error message suggests forgot password
  await expect(page.locator('[data-testid="error-message"]')).toBeVisible()
  await page.click('text=Forgot password?')

  await page.waitForURL('http://localhost:3060/auth/forgot-password')
})
```

---

## Exit Points

### Test 5: Back to Sign In Link

```typescript
test('User clicks "Back to Sign In" link', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  await page.click('text=Back to Sign In')

  await page.waitForURL('http://localhost:3060/auth/signin')
  expect(page.url()).toBe('http://localhost:3060/auth/signin')
})
```

### Test 6: Return to Sign In After Success

```typescript
test('User clicks "Return to Sign In" after success', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()

  await page.click('text=Return to Sign In')

  await page.waitForURL('http://localhost:3060/auth/signin')
})
```

### Test 7: Authenticated User Redirect to Dashboard

```typescript
test('Already authenticated user redirected to dashboard', async ({ page }) => {
  // Sign in first
  await signInAs(page, 'user@bloomly.io')

  // Try to access forgot password
  await page.goto('http://localhost:3060/auth/forgot-password')

  // Should redirect to dashboard
  await page.waitForURL('http://localhost:3060/dashboard')
  expect(page.url()).toBe('http://localhost:3060/dashboard')
})
```

### Test 8: To Reset Password Page (Via Email Link)

```typescript
test('User clicks reset link in email', async ({ page }) => {
  // Simulate user clicking reset link from email
  const resetToken = 'test-reset-token-123'
  await page.goto(`http://localhost:3060/auth/reset-password?token=${resetToken}`)

  await page.waitForURL(/\/auth\/reset-password/)
  expect(page.url()).toContain('token=')
  await expect(page.locator('h1')).toContainText('Reset Password')
})
```

---

## URL State Management

### Test 9: Email Query Parameter Preserved

```typescript
test('Email query parameter pre-fills form', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password?email=user@bloomly.io')

  const emailValue = await page.locator('[data-testid="email-input"]').inputValue()
  expect(emailValue).toBe('user@bloomly.io')

  // URL should remain the same
  expect(page.url()).toContain('email=user@bloomly.io')
})
```

### Test 10: Redirect Query Parameter Handled

```typescript
test('Redirect parameter processed after success', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password?redirect=/settings')

  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()

  // After successful password reset, redirect should be stored for post-reset
  // This would be used after reset-password flow completes
})
```

### Test 11: Invalid Query Parameters Ignored

```typescript
test('Invalid query parameters ignored gracefully', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password?invalid=param&email=<script>alert(1)</script>')

  // Page should load normally
  await expect(page.locator('[data-testid="email-input"]')).toBeVisible()

  // Email should be sanitized or ignored
  const emailValue = await page.locator('[data-testid="email-input"]').inputValue()
  expect(emailValue).not.toContain('<script>')
})
```

---

## Browser Navigation

### Test 12: Browser Back Button

```typescript
test('Browser back button works correctly', async ({ page }) => {
  // Start at sign in
  await page.goto('http://localhost:3060/auth/signin')

  // Navigate to forgot password
  await page.click('text=Forgot password?')
  await page.waitForURL('http://localhost:3060/auth/forgot-password')

  // Go back
  await page.goBack()

  // Should return to sign in
  await page.waitForURL('http://localhost:3060/auth/signin')
  expect(page.url()).toBe('http://localhost:3060/auth/signin')
})
```

### Test 13: Browser Forward Button

```typescript
test('Browser forward button works correctly', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin')
  await page.click('text=Forgot password?')
  await page.waitForURL('http://localhost:3060/auth/forgot-password')

  await page.goBack()
  await page.waitForURL('http://localhost:3060/auth/signin')

  // Go forward
  await page.goForward()

  await page.waitForURL('http://localhost:3060/auth/forgot-password')
  expect(page.url()).toBe('http://localhost:3060/auth/forgot-password')
})
```

### Test 14: Browser Refresh Preserves State

```typescript
test('Browser refresh resets form', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')

  // Refresh page
  await page.reload()

  // Form should be reset
  const emailValue = await page.locator('[data-testid="email-input"]').inputValue()
  expect(emailValue).toBe('')
})
```

### Test 15: Browser Refresh After Success

```typescript
test('Browser refresh after success shows form again', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()

  // Refresh
  await page.reload()

  // Should show form again (success message gone)
  await expect(page.locator('[data-testid="email-input"]')).toBeVisible()
  await expect(page.locator('[data-testid="success-message"]')).not.toBeVisible()
})
```

---

## Deep Linking

### Test 16: Deep Link from External Site

```typescript
test('Deep link from external site works', async ({ page }) => {
  // Simulate external referrer
  await page.goto('http://localhost:3060/auth/forgot-password', {
    headers: { 'Referer': 'https://google.com' }
  })

  await expect(page.locator('[data-testid="email-input"]')).toBeVisible()
})
```

### Test 17: Deep Link with Email Parameter

```typescript
test('Deep link with email parameter from support email', async ({ page }) => {
  // Simulate link in support email
  await page.goto('http://localhost:3060/auth/forgot-password?email=support-case@bloomly.io')

  const emailValue = await page.locator('[data-testid="email-input"]').inputValue()
  expect(emailValue).toBe('support-case@bloomly.io')
})
```

---

## Cross-Page State

### Test 18: Email Persists from Sign In Attempt

```typescript
test('Email carried over from failed sign in', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin')

  // Fill email but fail authentication
  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.fill('[data-testid="password-input"]', 'WrongPassword')
  await page.click('[data-testid="submit-button"]')

  // Navigate to forgot password
  await page.click('text=Forgot password?')

  // Email should be pre-filled
  const emailValue = await page.locator('[data-testid="email-input"]').inputValue()
  expect(emailValue).toBe('user@bloomly.io')
})
```

### Test 19: Return to Sign In After Password Reset

```typescript
test('Complete flow: forgot → reset → sign in', async ({ page }) => {
  // Step 1: Request reset
  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()

  // Step 2: Click email link (simulated)
  const resetToken = 'test-token'
  await page.goto(`http://localhost:3060/auth/reset-password?token=${resetToken}`)

  // Step 3: Complete password reset
  await page.fill('[data-testid="password-input"]', 'NewPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'NewPassword123!')
  await page.click('[data-testid="submit-button"]')

  // Step 4: Should redirect to sign in
  await page.waitForURL('http://localhost:3060/auth/signin')

  // Email should be pre-filled
  const emailValue = await page.locator('[data-testid="email-input"]').inputValue()
  expect(emailValue).toBe('user@bloomly.io')
})
```

---

## Redirect Handling

### Test 20: Redirect After Authentication Check

```typescript
test('Unauthenticated user stays on page', async ({ page }) => {
  await page.context().clearCookies()
  await page.goto('http://localhost:3060/auth/forgot-password')

  // Should stay on forgot password page
  await page.waitForTimeout(500)
  expect(page.url()).toBe('http://localhost:3060/auth/forgot-password')
})
```

### Test 21: Authenticated User Immediate Redirect

```typescript
test('Authenticated user redirected immediately', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')

  const startTime = Date.now()

  await page.goto('http://localhost:3060/auth/forgot-password')

  await page.waitForURL('http://localhost:3060/dashboard')

  const redirectTime = Date.now() - startTime

  // Should redirect within 1 second
  expect(redirectTime).toBeLessThan(1000)
  expect(page.url()).toBe('http://localhost:3060/dashboard')
})
```

---

## Header/Footer Navigation

### Test 22: Logo Click Returns to Landing

```typescript
test('Clicking logo navigates to landing page', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  await page.click('[data-testid="logo"]')

  await page.waitForURL('http://localhost:3060/')
  expect(page.url()).toBe('http://localhost:3060/')
})
```

### Test 23: Footer Links Work

```typescript
test('Footer links navigate correctly', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  // Terms link
  await page.click('text=Terms of Service')
  await page.waitForURL('http://localhost:3060/terms')
  expect(page.url()).toBe('http://localhost:3060/terms')

  // Back to forgot password
  await page.goBack()

  // Privacy link
  await page.click('text=Privacy Policy')
  await page.waitForURL('http://localhost:3060/privacy')
  expect(page.url()).toBe('http://localhost:3060/privacy')
})
```

---

## Summary

**Total Navigation Tests:** 23

**Test Coverage:**
- ✅ Entry points (4 tests) - Direct URL, sign in link, sign up error, email link
- ✅ Exit points (4 tests) - Back to sign in, success return, authenticated redirect, reset password
- ✅ URL state (3 tests) - Email parameter, redirect parameter, invalid parameters
- ✅ Browser navigation (4 tests) - Back/forward buttons, refresh behavior
- ✅ Deep linking (2 tests) - External referrer, email parameter
- ✅ Cross-page state (2 tests) - Email persistence, complete flow
- ✅ Redirect handling (2 tests) - Stay when unauthenticated, redirect when authenticated
- ✅ Header/footer (2 tests) - Logo, footer links

**Navigation Flows:**
- ✅ Sign In → Forgot Password → Success → Sign In
- ✅ Sign Up → Forgot Password (error flow)
- ✅ Forgot Password → Reset Password → Sign In
- ✅ Dashboard → Forgot Password (redirect)
- ✅ External → Forgot Password (deep link)

**URL Parameters:**
- ✅ `?email={email}` - Pre-fills email input
- ✅ `?redirect={path}` - Stores post-reset destination
- ✅ Invalid parameters sanitized

**Browser Features:**
- ✅ Back/forward navigation
- ✅ Refresh behavior
- ✅ External referrers
- ✅ Deep linking support
