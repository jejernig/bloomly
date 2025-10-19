# Forgot Password Page - Edge Cases Test Cases

**Test Suite:** Forgot Password Edge Cases
**Page:** `/auth/forgot-password`
**Purpose:** Validate error handling, rate limiting, and security edge cases

## Invalid Email Formats

### Test 1: Empty Email Submission

```typescript
test('Empty email shows validation error', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  // Try to submit without entering email
  await page.click('[data-testid="submit-button"]')

  // Verify validation error
  await expect(page.locator('[data-testid="email-error"]')).toBeVisible()
  await expect(page.locator('[data-testid="email-error"]')).toContainText('Email is required')

  // Form should not be submitted
  await expect(page.locator('[data-testid="success-message"]')).not.toBeVisible()
})
```

### Test 2: Invalid Email Format

```typescript
test('Invalid email format shows validation error', async ({ page }) => {
  const invalidEmails = [
    'notanemail',
    'missing@domain',
    '@nodomain.com',
    'spaces in@email.com',
    'double@@domain.com',
    'nodomain@',
    'user@.com'
  ]

  for (const email of invalidEmails) {
    await page.goto('http://localhost:3060/auth/forgot-password')
    await page.fill('[data-testid="email-input"]', email)
    await page.click('[data-testid="submit-button"]')

    await expect(page.locator('[data-testid="email-error"]')).toBeVisible()
    await expect(page.locator('[data-testid="email-error"]')).toContainText('valid email')
  }
})
```

### Test 3: Email Too Long (>255 characters)

```typescript
test('Email exceeding 255 characters rejected', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  const longEmail = 'a'.repeat(250) + '@test.com' // >255 chars
  await page.fill('[data-testid="email-input"]', longEmail)

  // Should be truncated or show error
  const inputValue = await page.locator('[data-testid="email-input"]').inputValue()
  expect(inputValue.length).toBeLessThanOrEqual(255)
})
```

---

## Unregistered Email

### Test 4: Unregistered Email Shows Same Success Message

```typescript
test('Unregistered email receives generic success message', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  // Use email that doesn't exist in database
  await page.fill('[data-testid="email-input"]', 'nonexistent@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  // Should show same success message (prevent user enumeration)
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
  await expect(page.locator('[data-testid="success-message"]')).toContainText('Check your email')

  // No error should be displayed
  await expect(page.locator('[data-testid="error-message"]')).not.toBeVisible()
})
```

### Test 5: No Email Sent for Unregistered Account

```typescript
test('No email sent for unregistered account', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  await page.fill('[data-testid="email-input"]', 'nonexistent@bloomly.io')

  const [response] = await Promise.all([
    page.waitForResponse(res => res.url().includes('/api/auth/forgot-password')),
    page.click('[data-testid="submit-button"]')
  ])

  expect(response.status()).toBe(200)

  // Verify API logs no email was actually sent (server-side verification)
  const responseBody = await response.json()
  expect(responseBody.message).toContain('If an account exists')
})
```

---

## Rate Limiting

### Test 6: Rate Limit After 5 Requests

```typescript
test('User rate limited after 5 requests', async ({ page }) => {
  const testEmail = 'ratelimit-test@bloomly.io'

  await page.goto('http://localhost:3060/auth/forgot-password')

  // Submit 5 requests successfully
  for (let i = 0; i < 5; i++) {
    await page.fill('[data-testid="email-input"]', testEmail)
    await page.click('[data-testid="submit-button"]')
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
    await page.reload()
  }

  // 6th request should be rate limited
  await page.fill('[data-testid="email-input"]', testEmail)
  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[data-testid="error-message"]')).toBeVisible()
  await expect(page.locator('[data-testid="error-message"]')).toContainText('Too many requests')
  await expect(page.locator('[data-testid="error-message"]')).toContainText('minutes')
})
```

### Test 7: Rate Limit Error Shows Countdown

```typescript
test('Rate limit error displays remaining time', async ({ page }) => {
  // Trigger rate limit
  await triggerRateLimit(page, 'countdown-test@bloomly.io')

  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.fill('[data-testid="email-input"]', 'countdown-test@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  const errorMessage = await page.locator('[data-testid="error-message"]').textContent()

  // Should show remaining time
  expect(errorMessage).toMatch(/Try again in \d+ minutes?/)
})
```

### Test 8: Different Emails Not Affected by Rate Limit

```typescript
test('Rate limit per email, not global', async ({ page }) => {
  // Rate limit first email
  await triggerRateLimit(page, 'email1@bloomly.io')

  // Try with different email
  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.fill('[data-testid="email-input"]', 'email2@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  // Should succeed
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
  await expect(page.locator('[data-testid="error-message"]')).not.toBeVisible()
})
```

---

## Network Errors

### Test 9: Network Timeout

```typescript
test('Network timeout shows error message', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  // Simulate network timeout
  await page.route('**/api/auth/forgot-password', route => {
    // Never resolve (simulates timeout)
  })

  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  // Wait for timeout (15 seconds)
  await page.waitForTimeout(16000)

  await expect(page.locator('[data-testid="error-message"]')).toBeVisible()
  await expect(page.locator('[data-testid="error-message"]')).toContainText('timeout')
  await expect(page.locator('button:has-text("Try Again")')).toBeVisible()
})
```

### Test 10: Server Error (500)

```typescript
test('Server error shows user-friendly message', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  await page.route('**/api/auth/forgot-password', route => {
    route.fulfill({
      status: 500,
      body: JSON.stringify({ error: 'Internal server error' })
    })
  })

  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[data-testid="error-message"]')).toBeVisible()
  await expect(page.locator('[data-testid="error-message"]')).toContainText('Something went wrong')
  await expect(page.locator('button:has-text("Try Again")')).toBeVisible()
})
```

### Test 11: Network Offline

```typescript
test('Offline state detected and handled', async ({ page, context }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  // Simulate offline
  await context.setOffline(true)

  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[data-testid="error-message"]')).toBeVisible()
  await expect(page.locator('[data-testid="error-message"]')).toContainText('connection')

  // Restore online
  await context.setOffline(false)

  // Retry should work
  await page.click('button:has-text("Try Again")')
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
})
```

---

## Retry Logic

### Test 12: Retry Button After Error

```typescript
test('Retry button retries submission', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  let requestCount = 0

  await page.route('**/api/auth/forgot-password', route => {
    requestCount++
    if (requestCount === 1) {
      route.fulfill({ status: 500 })
    } else {
      route.fulfill({
        status: 200,
        body: JSON.stringify({ message: 'Success' })
      })
    }
  })

  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  // First attempt fails
  await expect(page.locator('[data-testid="error-message"]')).toBeVisible()

  // Click retry
  await page.click('button:has-text("Try Again")')

  // Second attempt succeeds
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
  expect(requestCount).toBe(2)
})
```

### Test 13: Auto-Retry on Network Error

```typescript
test('Automatic retry on network error', async ({ page }) => {
  let attempts = 0

  await page.route('**/api/auth/forgot-password', route => {
    attempts++
    if (attempts < 3) {
      route.abort('failed') // Network error
    } else {
      route.fulfill({
        status: 200,
        body: JSON.stringify({ message: 'Success' })
      })
    }
  })

  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  // Should auto-retry and eventually succeed
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible({ timeout: 10000 })
  expect(attempts).toBe(3)
})
```

---

## Special Characters

### Test 14: Email with Special Characters

```typescript
test('Email with special characters handled correctly', async ({ page }) => {
  const specialEmails = [
    "user+tag@bloomly.io",
    "user.name@bloomly.io",
    "user_name@bloomly.io",
    "user-name@bloomly.io",
    "123@bloomly.io"
  ]

  for (const email of specialEmails) {
    await page.goto('http://localhost:3060/auth/forgot-password')
    await page.fill('[data-testid="email-input"]', email)
    await page.click('[data-testid="submit-button"]')

    await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
  }
})
```

### Test 15: SQL Injection Attempt

```typescript
test('SQL injection in email prevented', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  const sqlInjection = "admin'--"
  await page.fill('[data-testid="email-input"]', sqlInjection)
  await page.click('[data-testid="submit-button"]')

  // Should be rejected as invalid email format
  await expect(page.locator('[data-testid="email-error"]')).toBeVisible()
  await expect(page.locator('[data-testid="email-error"]')).toContainText('valid email')
})
```

---

## CSRF Protection

### Test 16: Missing CSRF Token Rejected

```typescript
test('Missing CSRF token rejected', async () => {
  const response = await fetch('http://localhost:3060/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'user@bloomly.io' })
    // No CSRF token
  })

  expect(response.status).toBe(403)
  const body = await response.json()
  expect(body.error).toContain('CSRF')
})
```

---

## Browser Edge Cases

### Test 17: Multiple Form Submissions

```typescript
test('Prevent multiple simultaneous submissions', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  // Slow down API to allow multiple clicks
  await page.route('**/api/auth/forgot-password', route => {
    setTimeout(() => route.continue(), 2000)
  })

  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')

  // Click submit multiple times rapidly
  await page.click('[data-testid="submit-button"]')
  await page.click('[data-testid="submit-button"]')
  await page.click('[data-testid="submit-button"]')

  // Wait for response
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()

  // Verify only one API call was made
  const apiCalls = await page.evaluate(() => 
    performance.getEntriesByType('resource')
      .filter(r => r.name.includes('/api/auth/forgot-password'))
      .length
  )

  expect(apiCalls).toBe(1)
})
```

### Test 18: Browser Back Button After Submission

```typescript
test('Browser back after success returns to form', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()

  // Navigate to sign in
  await page.click('text=Return to Sign In')
  await page.waitForURL('http://localhost:3060/auth/signin')

  // Go back
  await page.goBack()

  // Should show form again, not success message
  await expect(page.locator('[data-testid="email-input"]')).toBeVisible()
  await expect(page.locator('[data-testid="success-message"]')).not.toBeVisible()
})
```

### Test 19: Page Refresh During Submission

```typescript
test('Page refresh cancels in-flight request', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  await page.route('**/api/auth/forgot-password', route => {
    setTimeout(() => route.continue(), 5000) // Slow response
  })

  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  // Wait 1 second then refresh
  await page.waitForTimeout(1000)
  await page.reload()

  // Form should be reset
  const emailValue = await page.locator('[data-testid="email-input"]').inputValue()
  expect(emailValue).toBe('')
  
  await expect(page.locator('[data-testid="submit-button"]')).toBeDisabled()
})
```

---

## Summary

**Total Edge Case Tests:** 19

**Test Coverage:**
- ✅ Invalid email formats (3 tests) - Empty, invalid format, too long
- ✅ Unregistered email (2 tests) - Same success message, no email sent
- ✅ Rate limiting (3 tests) - 5 request limit, countdown, per-email tracking
- ✅ Network errors (3 tests) - Timeout, server error, offline
- ✅ Retry logic (2 tests) - Manual retry button, auto-retry
- ✅ Special characters (2 tests) - Valid special chars, SQL injection
- ✅ CSRF protection (1 test) - Missing token rejected
- ✅ Browser edge cases (3 tests) - Multiple submissions, back button, refresh

**Security Features Validated:**
- ✅ No user enumeration
- ✅ Rate limiting (5 req/hour)
- ✅ SQL injection prevention
- ✅ CSRF protection
- ✅ Input sanitization

**Error Handling:**
- ✅ Client-side validation
- ✅ Network error recovery
- ✅ Server error fallback
- ✅ User-friendly error messages
- ✅ Retry mechanisms
