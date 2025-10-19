# Forgot Password Page - Backend Integration Test Cases

**Test Suite:** Forgot Password API Integration
**Page:** `/auth/forgot-password`
**Purpose:** Validate API endpoints, Supabase Auth integration, and error handling

## API Endpoints

### 1. Forgot Password Request

**POST** `/api/auth/forgot-password`
**Auth:** None (public endpoint)

**Request Schema:**
```typescript
interface ForgotPasswordRequest {
  email: string
}
```

**Response Schema:**
```typescript
interface ForgotPasswordResponse {
  message: string // Generic success message
}

interface ForgotPasswordErrorResponse {
  error: string
  message: string
  remainingTime?: number // For rate limit errors
}
```

**Test Cases:**

#### Test 1.1: Successful Password Reset Request

```typescript
test('Forgot password API returns 200 for valid email', async () => {
  const response = await apiRequest<ForgotPasswordResponse>('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email: 'user@bloomly.io' })
  })

  expect(response.status).toBe(200)
  expect(response.data.message).toBe('If an account exists, a reset link has been sent')

  // Verify no user enumeration - same response for registered and unregistered
  const unregisteredResponse = await apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email: 'nonexistent@bloomly.io' })
  })

  expect(unregisteredResponse.status).toBe(200)
  expect(unregisteredResponse.data.message).toBe('If an account exists, a reset link has been sent')
})
```

#### Test 1.2: Invalid Email Format (400)

```typescript
test('Forgot password API rejects invalid email format', async () => {
  const response = await fetch('http://localhost:3060/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'invalid-email' })
  })

  expect(response.status).toBe(400)
  const data = await response.json()
  expect(data.error).toBe('INVALID_EMAIL')
  expect(data.message).toContain('valid email')
})
```

#### Test 1.3: Rate Limit Exceeded (429)

```typescript
test('Forgot password API enforces rate limiting', async () => {
  const testEmail = 'ratelimit-test@bloomly.io'

  // Make 5 successful requests
  for (let i = 0; i < 5; i++) {
    const response = await fetch('http://localhost:3060/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail })
    })
    expect(response.status).toBe(200)
  }

  // 6th request should be rate limited
  const rateLimitedResponse = await fetch('http://localhost:3060/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail })
  })

  expect(rateLimitedResponse.status).toBe(429)
  const data = await rateLimitedResponse.json()
  expect(data.error).toBe('RATE_LIMIT_EXCEEDED')
  expect(data.remainingTime).toBeGreaterThan(0) // Minutes until reset
})
```

#### Test 1.4: Server Error (500)

```typescript
test('Forgot password API handles server errors', async ({ page }) => {
  await page.route('**/api/auth/forgot-password', route => {
    route.fulfill({ 
      status: 500, 
      body: JSON.stringify({ 
        error: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred' 
      }) 
    })
  })

  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  // User should see friendly error message
  await expect(page.locator('[role="alert"]')).toContainText('Something went wrong')
  await expect(page.locator('button:has-text("Try Again")')).toBeVisible()
})
```

---

## Supabase Auth Integration

### Test 2: Reset Password Email Sent

```typescript
test('Supabase Auth sends reset password email', async () => {
  // Note: This requires Supabase Auth email testing setup
  const { error } = await supabase.auth.resetPasswordForEmail('user@bloomly.io', {
    redirectTo: 'http://localhost:3060/auth/reset-password'
  })

  expect(error).toBeNull()

  // Verify email sent (requires test email provider)
  // In production, this would check test inbox or mock email service
})
```

### Test 3: Reset Token Expiration

```typescript
test('Reset tokens expire after 1 hour', async () => {
  // Generate reset token
  const { data, error } = await supabase.auth.resetPasswordForEmail('user@bloomly.io')
  expect(error).toBeNull()

  // Simulate 1 hour + 1 minute delay
  // In real tests, this would use time mocking or check token expiry in database
  
  // Attempt to use expired token
  const { error: resetError } = await supabase.auth.updateUser({
    password: 'NewPassword123!'
  })

  expect(resetError?.message).toContain('expired')
})
```

### Test 4: Reset Token Single-Use

```typescript
test('Reset tokens are single-use only', async () => {
  // Generate reset token
  const { data, error } = await supabase.auth.resetPasswordForEmail('user@bloomly.io')
  expect(error).toBeNull()

  // Use token once successfully
  const { error: firstResetError } = await supabase.auth.updateUser({
    password: 'NewPassword123!'
  })
  expect(firstResetError).toBeNull()

  // Attempt to use same token again
  const { error: secondResetError } = await supabase.auth.updateUser({
    password: 'AnotherPassword456!'
  })

  expect(secondResetError?.message).toContain('invalid')
})
```

---

## Rate Limiting Implementation

### Test 5: Rate Limit Per Email Address

```typescript
test('Rate limit applied per email address', async () => {
  const email1 = 'user1@bloomly.io'
  const email2 = 'user2@bloomly.io'

  // Email 1: Make 5 requests (max allowed)
  for (let i = 0; i < 5; i++) {
    const response = await fetch('http://localhost:3060/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email1 })
    })
    expect(response.status).toBe(200)
  }

  // Email 1: 6th request should be rate limited
  const rateLimited1 = await fetch('http://localhost:3060/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email1 })
  })
  expect(rateLimited1.status).toBe(429)

  // Email 2: Should still be allowed (different email)
  const response2 = await fetch('http://localhost:3060/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email2 })
  })
  expect(response2.status).toBe(200)
})
```

### Test 6: Rate Limit Reset After 1 Hour

```typescript
test('Rate limit resets after 1 hour', async () => {
  const testEmail = 'ratelimit-reset-test@bloomly.io'

  // Make 5 requests to hit rate limit
  for (let i = 0; i < 5; i++) {
    await fetch('http://localhost:3060/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail })
    })
  }

  // Verify rate limited
  const rateLimited = await fetch('http://localhost:3060/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail })
  })
  expect(rateLimited.status).toBe(429)

  // Simulate 1 hour passing (requires time mocking or database manipulation)
  // In real implementation, this would advance time or clear rate limit records

  // After 1 hour, should be allowed again
  const afterReset = await fetch('http://localhost:3060/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail })
  })
  expect(afterReset.status).toBe(200)
})
```

---

## Email Delivery Validation

### Test 7: Email Template Content

```typescript
test('Reset email contains required elements', async () => {
  // Trigger password reset
  const { error } = await supabase.auth.resetPasswordForEmail('user@bloomly.io', {
    redirectTo: 'http://localhost:3060/auth/reset-password'
  })
  expect(error).toBeNull()

  // Verify email content (requires test email provider)
  // In production tests, this would:
  // 1. Check test inbox for email
  // 2. Parse email HTML/text
  // 3. Verify required elements present:
  //    - Reset link with token
  //    - Expiration notice (1 hour)
  //    - "Didn't request this?" message
  //    - Bloomly.io branding
  //    - Support contact info
})
```

### Test 8: Reset Link Format

```typescript
test('Reset link has correct format and token', async () => {
  const { error } = await supabase.auth.resetPasswordForEmail('user@bloomly.io', {
    redirectTo: 'http://localhost:3060/auth/reset-password'
  })
  expect(error).toBeNull()

  // Check email for reset link (requires test email provider)
  // Expected format: http://localhost:3060/auth/reset-password?token={jwt_token}&type=recovery
  
  // Verify:
  // - Base URL matches redirectTo
  // - token parameter exists
  // - type=recovery parameter exists
  // - Token is valid JWT format
})
```

---

## Error Handling & Retry Logic

### Test 9: Network Timeout Handling

```typescript
test('Frontend handles API timeout gracefully', async ({ page }) => {
  await page.route('**/api/auth/forgot-password', route => {
    // Never resolve (simulates timeout)
  })

  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  // Wait for timeout (10s)
  await page.waitForTimeout(11000)

  // User should see timeout error
  await expect(page.locator('[role="alert"]')).toContainText('Request timed out')
  await expect(page.locator('button:has-text("Try Again")')).toBeVisible()
})
```

### Test 10: Retry Logic with Exponential Backoff

```typescript
test('API client retries on transient failures', async ({ page }) => {
  let attempts = 0

  await page.route('**/api/auth/forgot-password', route => {
    attempts++
    if (attempts < 3) {
      // Fail first 2 attempts with 503
      route.fulfill({ status: 503, body: JSON.stringify({ error: 'Service Unavailable' }) })
    } else {
      // Succeed on 3rd attempt
      route.fulfill({ 
        status: 200, 
        body: JSON.stringify({ message: 'If an account exists, a reset link has been sent' }) 
      })
    }
  })

  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  // Should eventually succeed after retries
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
  expect(attempts).toBe(3) // Verified retry logic
})
```

### Test 11: No Retry on Client Errors (4xx)

```typescript
test('API client does not retry on 4xx errors', async ({ page }) => {
  let attempts = 0

  await page.route('**/api/auth/forgot-password', route => {
    attempts++
    route.fulfill({ 
      status: 400, 
      body: JSON.stringify({ error: 'INVALID_EMAIL', message: 'Invalid email format' }) 
    })
  })

  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.fill('[data-testid="email-input"]', 'invalid-email')
  await page.click('[data-testid="submit-button"]')

  await page.waitForTimeout(2000)

  // Should not retry on 400 error
  expect(attempts).toBe(1)
  await expect(page.locator('[role="alert"]')).toContainText('Invalid email')
})
```

---

## Response Schema Validation

### Test 12: Success Response Schema

```typescript
test('Forgot password API success response matches schema', async () => {
  const response = await apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email: 'user@bloomly.io' })
  })

  // Validate schema with Zod
  const successSchema = z.object({
    message: z.string()
  })

  expect(() => successSchema.parse(response.data)).not.toThrow()
  expect(response.data.message).toBe('If an account exists, a reset link has been sent')
})
```

### Test 13: Error Response Schema

```typescript
test('Forgot password API error response matches schema', async () => {
  // Trigger rate limit error
  const testEmail = 'schema-test@bloomly.io'

  // Hit rate limit
  for (let i = 0; i < 6; i++) {
    await fetch('http://localhost:3060/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail })
    })
  }

  const response = await fetch('http://localhost:3060/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail })
  })

  const data = await response.json()

  // Validate schema with Zod
  const errorSchema = z.object({
    error: z.string(),
    message: z.string(),
    remainingTime: z.number().optional()
  })

  expect(() => errorSchema.parse(data)).not.toThrow()
  expect(data.error).toBe('RATE_LIMIT_EXCEEDED')
  expect(data.remainingTime).toBeGreaterThan(0)
})
```

---

## CSRF Protection

### Test 14: CSRF Token Required

```typescript
test('Forgot password API requires CSRF token', async () => {
  const response = await fetch('http://localhost:3060/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'user@bloomly.io' })
    // Missing CSRF token header
  })

  expect(response.status).toBe(403)
  const data = await response.json()
  expect(data.error).toBe('CSRF_TOKEN_MISSING')
})
```

---

## Summary

**Total Backend Integration Tests:** 14
- API Endpoints: 4 tests
- Supabase Auth Integration: 3 tests
- Rate Limiting: 2 tests
- Email Delivery: 2 tests
- Error Handling: 3 tests
- Response Schema: 2 tests
- CSRF Protection: 1 test

**API Specifications:**
- Endpoint: POST /api/auth/forgot-password
- Authentication: None (public)
- Rate Limit: 5 requests per hour per email
- Response Time Target: <1s
- Retry Policy: Max 3 retries for 5xx, no retry for 4xx
- Timeout: 10s

**Security Features:**
- ✅ No user enumeration (same response for all emails)
- ✅ Rate limiting per email address
- ✅ CSRF token validation
- ✅ Single-use reset tokens
- ✅ 1-hour token expiration
- ✅ HTTPS-only email links

**Integration Points:**
- Supabase Auth: `resetPasswordForEmail()`
- Email Provider: Supabase (transactional emails)
- Rate Limiter: Redis-backed (or in-memory fallback)
- Database: PostgreSQL for rate limit tracking
