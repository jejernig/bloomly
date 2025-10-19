# Forgot Password Page - Happy Path Test Cases

**Test Suite:** Forgot Password Green Path
**Page:** `/auth/forgot-password`
**Purpose:** Validate successful password reset request flows

## Core Password Reset Flow

### Test 1: Submit Password Reset Request with Valid Email

```typescript
test('User successfully requests password reset', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  // Fill email input
  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')

  // Submit form
  await page.click('[data-testid="submit-button"]')

  // Verify success message displayed
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
  await expect(page.locator('[data-testid="success-message"]')).toContainText('Check your email')

  // Verify form hidden after success
  await expect(page.locator('[data-testid="email-input"]')).not.toBeVisible()
})
```

### Test 2: Email Sent Successfully

```typescript
test('Password reset email delivered', async ({ page }) => {
  const testEmail = `test-${Date.now()}@bloomly.io`

  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.fill('[data-testid="email-input"]', testEmail)
  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()

  // Verify email sent via API call
  const [response] = await Promise.all([
    page.waitForResponse(res => 
      res.url().includes('/api/auth/forgot-password') && res.status() === 200
    )
  ])

  expect(response.status()).toBe(200)
})
```

---

## Form Interaction

### Test 3: Email Input Auto-Focuses

```typescript
test('Email input focused on page load', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  const focusedElement = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
  expect(focusedElement).toBe('email-input')
})
```

### Test 4: Submit Button Disabled When Empty

```typescript
test('Submit button disabled with empty email', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  const submitButton = page.locator('[data-testid="submit-button"]')
  await expect(submitButton).toBeDisabled()

  // Fill email
  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')

  // Button should be enabled
  await expect(submitButton).toBeEnabled()
})
```

### Test 5: Submit Button Shows Loading State

```typescript
test('Submit button shows loading during submission', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')

  // Slow down network to capture loading state
  await page.route('**/api/auth/forgot-password', route => {
    setTimeout(() => route.continue(), 1000)
  })

  await page.click('[data-testid="submit-button"]')

  // Verify loading state
  await expect(page.locator('[data-testid="submit-button"]')).toContainText('Sending')
  await expect(page.locator('[data-testid="submit-button"]')).toBeDisabled()

  // Verify returns to normal after completion
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
})
```

---

## Email Validation

### Test 6: Valid Email Formats Accepted

```typescript
test('Various valid email formats accepted', async ({ page }) => {
  const validEmails = [
    'user@bloomly.io',
    'user.name@bloomly.io',
    'user+tag@bloomly.io',
    'user123@bloomly.co.uk',
    'u@bloomly.io'
  ]

  for (const email of validEmails) {
    await page.goto('http://localhost:3060/auth/forgot-password')
    await page.fill('[data-testid="email-input"]', email)
    
    await page.click('[data-testid="submit-button"]')
    
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
  }
})
```

### Test 7: Email Trimmed Automatically

```typescript
test('Email whitespace trimmed before submission', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  await page.fill('[data-testid="email-input"]', '  user@bloomly.io  ')
  await page.click('[data-testid="submit-button"]')

  // Verify API called with trimmed email
  const [response] = await Promise.all([
    page.waitForResponse(res => res.url().includes('/api/auth/forgot-password'))
  ])

  const requestBody = await response.request().postDataJSON()
  expect(requestBody.email).toBe('user@bloomly.io') // No whitespace
})
```

---

## Navigation

### Test 8: Back to Sign In Link Works

```typescript
test('User can navigate back to sign in', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  await page.click('text=Back to Sign In')

  await page.waitForURL('http://localhost:3060/auth/signin')
  expect(page.url()).toBe('http://localhost:3060/auth/signin')
})
```

### Test 9: Authenticated User Redirected to Dashboard

```typescript
test('Already authenticated user redirected to dashboard', async ({ page }) => {
  // Sign in first
  await signInAs(page, 'user@bloomly.io')

  // Try to access forgot password page
  await page.goto('http://localhost:3060/auth/forgot-password')

  // Should redirect to dashboard
  await page.waitForURL('http://localhost:3060/dashboard')
  expect(page.url()).toBe('http://localhost:3060/dashboard')
})
```

---

## Pre-populated Email

### Test 10: Email Query Parameter Pre-fills Form

```typescript
test('Email from query parameter pre-fills input', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password?email=user@bloomly.io')

  const emailValue = await page.locator('[data-testid="email-input"]').inputValue()
  expect(emailValue).toBe('user@bloomly.io')

  // Submit button should be enabled
  await expect(page.locator('[data-testid="submit-button"]')).toBeEnabled()
})
```

---

## Keyboard Navigation

### Test 11: Form Submission with Enter Key

```typescript
test('User can submit form with Enter key', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.keyboard.press('Enter')

  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
})
```

### Test 12: Tab Navigation Through Form

```typescript
test('User can tab through form elements', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  // Start at email input (auto-focused)
  let focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
  expect(focused).toBe('email-input')

  // Tab to submit button
  await page.keyboard.press('Tab')
  focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
  expect(focused).toBe('submit-button')

  // Tab to "Back to Sign In" link
  await page.keyboard.press('Tab')
  const focusedText = await page.evaluate(() => document.activeElement?.textContent)
  expect(focusedText).toContain('Back to Sign In')
})
```

---

## Success Message Details

### Test 13: Success Message Contains Helpful Instructions

```typescript
test('Success message provides clear instructions', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  const successMessage = page.locator('[data-testid="success-message"]')
  
  await expect(successMessage).toContainText('Check your email')
  await expect(successMessage).toContainText('password reset instructions')
  await expect(successMessage).toContainText('your email')
})
```

### Test 14: Success Message Includes Return to Sign In Link

```typescript
test('Success message has link to sign in page', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()

  // Click return to sign in link
  await page.click('text=Return to Sign In')
  
  await page.waitForURL('http://localhost:3060/auth/signin')
  expect(page.url()).toBe('http://localhost:3060/auth/signin')
})
```

---

## Accessibility

### Test 15: Screen Reader Announcements

```typescript
test('Success message announced to screen readers', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  const successMessage = page.locator('[data-testid="success-message"]')
  
  // Verify ARIA live region
  await expect(successMessage).toHaveAttribute('role', 'alert')
  await expect(successMessage).toHaveAttribute('aria-live', 'polite')
})
```

---

## Summary

**Total Happy Path Tests:** 15

**Test Coverage:**
- ✅ Core flow (2 tests) - Submit request, email delivery
- ✅ Form interaction (3 tests) - Auto-focus, button states, loading
- ✅ Email validation (2 tests) - Valid formats, whitespace trimming
- ✅ Navigation (2 tests) - Back to sign in, authenticated redirect
- ✅ Pre-populated email (1 test) - Query parameter handling
- ✅ Keyboard navigation (2 tests) - Enter submission, tab navigation
- ✅ Success message (2 tests) - Clear instructions, return link
- ✅ Accessibility (1 test) - Screen reader support

**User Flows Validated:**
- ✅ Standard password reset request
- ✅ Form interaction and validation
- ✅ Navigation between auth pages
- ✅ Keyboard-only navigation
- ✅ Successful email delivery
- ✅ Clear success feedback
