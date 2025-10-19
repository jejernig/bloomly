# Reset Password Page - Backend Integration Test Cases

**Test Suite:** Reset Password API Integration
**Page:** `/auth/reset-password`
**Purpose:** Validate API endpoints, Supabase Auth integration, and data flow

## API Endpoints

### 1. Reset Password API

**POST** `/api/auth/reset-password`
**Auth:** Required (valid reset token)

**Request Schema:**
```typescript
interface ResetPasswordRequest {
  token: string      // JWT reset token from email
  password: string   // New password (8-72 chars)
  confirmPassword: string // Must match password
}
```

**Response Schema:**
```typescript
// Success (200)
interface ResetPasswordSuccess {
  message: "Password reset successfully"
  redirectUrl: "/dashboard"
}

// Error (400)
interface ResetPasswordError {
  error: "WEAK_PASSWORD" | "PASSWORD_MISMATCH" | "INVALID_TOKEN"
  message: string
  requirements?: string[]
}

// Error (401)
interface TokenError {
  error: "INVALID_TOKEN" | "TOKEN_EXPIRED" | "TOKEN_USED"
  message: string
}

// Error (429)
interface RateLimitError {
  error: "RATE_LIMIT_EXCEEDED"
  message: string
  retryAfter: number // Seconds until retry allowed
}
```

---

## Test Cases

### Test 1: Successful Password Reset

```typescript
test('API successfully resets password', async () => {
  const token = await generateValidResetToken('user@bloomly.io')

  const response = await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token,
      password: 'NewPassword123!',
      confirmPassword: 'NewPassword123!'
    })
  })

  expect(response.status).toBe(200)

  const data = await response.json()
  expect(data.message).toBe('Password reset successfully')
  expect(data.redirectUrl).toBe('/dashboard')

  // Verify password was actually changed
  const { data: signInData, error } = await supabase.auth.signInWithPassword({
    email: 'user@bloomly.io',
    password: 'NewPassword123!'
  })

  expect(error).toBeNull()
  expect(signInData.user).toBeDefined()
})
```

### Test 2: Invalid Token Rejected

```typescript
test('API rejects invalid token', async () => {
  const response = await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: 'invalid-token-12345',
      password: 'NewPassword123!',
      confirmPassword: 'NewPassword123!'
    })
  })

  expect(response.status).toBe(401)

  const data = await response.json()
  expect(data.error).toBe('INVALID_TOKEN')
  expect(data.message).toContain('Invalid or expired reset token')
})
```

### Test 3: Expired Token Rejected

```typescript
test('API rejects expired token', async () => {
  const expiredToken = await generateExpiredToken('user@bloomly.io', -2 * 60 * 60 * 1000)

  const response = await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: expiredToken,
      password: 'NewPassword123!',
      confirmPassword: 'NewPassword123!'
    })
  })

  expect(response.status).toBe(401)

  const data = await response.json()
  expect(data.error).toBe('TOKEN_EXPIRED')
  expect(data.message).toContain('expired')
})
```

### Test 4: Already Used Token Rejected

```typescript
test('API rejects already used token', async () => {
  const token = await generateValidResetToken('user@bloomly.io')

  // Use token once
  await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token,
      password: 'NewPassword123!',
      confirmPassword: 'NewPassword123!'
    })
  })

  // Try to use same token again
  const response = await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token,
      password: 'AnotherPassword123!',
      confirmPassword: 'AnotherPassword123!'
    })
  })

  expect(response.status).toBe(401)

  const data = await response.json()
  expect(data.error).toBe('TOKEN_USED')
  expect(data.message).toContain('already been used')
})
```

---

## Supabase Auth Integration

### Test 5: Supabase updateUser Called

```typescript
test('API calls Supabase updateUser', async () => {
  const token = await generateValidResetToken('user@bloomly.io')

  // Spy on Supabase Auth
  const updateUserSpy = jest.spyOn(supabase.auth, 'updateUser')

  await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token,
      password: 'NewPassword123!',
      confirmPassword: 'NewPassword123!'
    })
  })

  expect(updateUserSpy).toHaveBeenCalledWith({
    password: 'NewPassword123!'
  })

  updateUserSpy.mockRestore()
})
```

### Test 6: Supabase Error Handling

```typescript
test('API handles Supabase errors gracefully', async ({ page }) => {
  await page.route('**/auth/v1/user**', route => {
    route.fulfill({
      status: 500,
      body: JSON.stringify({
        error: 'Internal Server Error',
        message: 'Database connection failed'
      })
    })
  })

  const token = await generateValidResetToken('user@bloomly.io')

  const response = await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token,
      password: 'NewPassword123!',
      confirmPassword: 'NewPassword123!'
    })
  })

  expect(response.status).toBe(500)

  const data = await response.json()
  expect(data.error).toBe('SERVER_ERROR')
  expect(data.message).toContain('try again')
})
```

---

## Password Hashing

### Test 7: Password Hashed with Bcrypt

```typescript
test('New password stored as bcrypt hash', async () => {
  const token = await generateValidResetToken('user@bloomly.io')

  await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token,
      password: 'NewPassword123!',
      confirmPassword: 'NewPassword123!'
    })
  })

  // Query Supabase directly to check hash
  const { data } = await supabase
    .from('auth.users')
    .select('encrypted_password')
    .eq('email', 'user@bloomly.io')
    .single()

  // Bcrypt hash starts with $2a$ or $2b$
  expect(data.encrypted_password).toMatch(/^\$2[ab]\$/)
  
  // Bcrypt hash is 60 characters
  expect(data.encrypted_password.length).toBe(60)

  // Password not stored in plain text
  expect(data.encrypted_password).not.toBe('NewPassword123!')
})
```

### Test 8: Bcrypt Cost Factor

```typescript
test('Bcrypt uses cost factor 10', async () => {
  const token = await generateValidResetToken('user@bloomly.io')

  await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token,
      password: 'NewPassword123!',
      confirmPassword: 'NewPassword123!'
    })
  })

  const { data } = await supabase
    .from('auth.users')
    .select('encrypted_password')
    .eq('email', 'user@bloomly.io')
    .single()

  // Extract cost factor from bcrypt hash
  // Format: $2a$10$... (10 is the cost factor)
  const costFactor = parseInt(data.encrypted_password.split('$')[2])

  expect(costFactor).toBe(10)
})
```

---

## Password Validation

### Test 9: Weak Password Rejected

```typescript
test('API rejects weak password', async () => {
  const token = await generateValidResetToken('user@bloomly.io')

  const response = await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token,
      password: 'weak',
      confirmPassword: 'weak'
    })
  })

  expect(response.status).toBe(400)

  const data = await response.json()
  expect(data.error).toBe('WEAK_PASSWORD')
  expect(data.message).toContain('does not meet requirements')
  expect(data.requirements).toBeDefined()
})
```

### Test 10: Password Mismatch Rejected

```typescript
test('API rejects password mismatch', async () => {
  const token = await generateValidResetToken('user@bloomly.io')

  const response = await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token,
      password: 'Password123!',
      confirmPassword: 'Different123!'
    })
  })

  expect(response.status).toBe(400)

  const data = await response.json()
  expect(data.error).toBe('PASSWORD_MISMATCH')
  expect(data.message).toContain('do not match')
})
```

---

## Rate Limiting

### Test 11: Rate Limiting Enforced

```typescript
test('API rate limited to 5 attempts per hour', async () => {
  const token = await generateValidResetToken('user@bloomly.io')
  const responses = []

  // Make 6 requests
  for (let i = 0; i < 6; i++) {
    const response = await fetch('http://localhost:3060/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: 'invalid-token',
        password: 'Password123!',
        confirmPassword: 'Password123!'
      })
    })
    responses.push(response)
  }

  // First 5 should get 401 (invalid token)
  expect(responses.slice(0, 5).every(r => r.status === 401)).toBe(true)

  // 6th should get 429 (rate limited)
  expect(responses[5].status).toBe(429)

  const data = await responses[5].json()
  expect(data.error).toBe('RATE_LIMIT_EXCEEDED')
  expect(data.retryAfter).toBeDefined()
})
```

---

## Session Creation

### Test 12: Session Created After Reset

```typescript
test('API creates session after password reset', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'NewPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'NewPassword123!')
  await page.click('[data-testid="submit-button"]')

  await page.waitForURL('http://localhost:3060/dashboard')

  // Verify session cookie created
  const cookies = await page.context().cookies()
  const sessionCookie = cookies.find(c => c.name.includes('auth-token'))

  expect(sessionCookie).toBeDefined()
  expect(sessionCookie.httpOnly).toBe(true)
  expect(sessionCookie.secure).toBe(true)
})
```

### Test 13: Old Sessions Invalidated

```typescript
test('Password reset invalidates all existing sessions', async ({ page, browser }) => {
  // Create two sessions
  const context1 = await browser.newContext()
  const page1 = await context1.newPage()
  
  const context2 = await browser.newContext()
  const page2 = await context2.newPage()

  // Sign in both
  await signInAs(page1, 'user@bloomly.io')
  await signInAs(page2, 'user@bloomly.io')

  // Reset password in first session (signed out)
  await context1.clearCookies()
  const token = await generateValidResetToken('user@bloomly.io')

  await page1.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)
  await page1.fill('[data-testid="new-password-input"]', 'NewPassword123!')
  await page1.fill('[data-testid="confirm-password-input"]', 'NewPassword123!')
  await page1.click('[data-testid="submit-button"]')

  await page1.waitForURL('http://localhost:3060/dashboard')

  // Second session should be invalidated
  await page2.goto('http://localhost:3060/dashboard')
  await page2.waitForURL(/\/auth\/signin/)
  expect(page2.url()).toContain('/auth/signin')
})
```

---

## CSRF Protection

### Test 14: CSRF Token Required

```typescript
test('API requires CSRF token', async () => {
  const token = await generateValidResetToken('user@bloomly.io')

  const response = await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json'
      // Missing CSRF token
    },
    body: JSON.stringify({
      token,
      password: 'NewPassword123!',
      confirmPassword: 'NewPassword123!'
    })
  })

  expect(response.status).toBe(403) // Forbidden without CSRF token
})
```

---

## Request Validation

### Test 15: Request Schema Validation

```typescript
test('API validates request schema', async () => {
  const token = await generateValidResetToken('user@bloomly.io')

  // Missing confirmPassword
  const response = await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token,
      password: 'NewPassword123!'
      // Missing confirmPassword
    })
  })

  expect(response.status).toBe(400)

  const data = await response.json()
  expect(data.error).toBe('VALIDATION_ERROR')
  expect(data.message).toContain('confirmPassword')
})
```

---

## Data Flow

### Component → API → Database

```
┌─────────────────────────────────┐
│   ResetPasswordForm.tsx          │
│   (submit form)                  │
└───────────┬─────────────────────┘
            │ POST /api/auth/reset-password
            ▼
┌─────────────────────────────────┐
│   /api/auth/reset-password       │
│   - Validate token (JWT)         │
│   - Validate password strength   │
│   - Check rate limit             │
│   - Verify CSRF token            │
└───────────┬─────────────────────┘
            │ Supabase Auth updateUser()
            ▼
┌─────────────────────────────────┐
│   Supabase Auth                  │
│   - Verify token not expired     │
│   - Verify token not used        │
│   - Hash password (Bcrypt)       │
│   - Update user password         │
│   - Invalidate old sessions      │
│   - Create new session           │
└───────────┬─────────────────────┘
            │ Session token
            ▼
┌─────────────────────────────────┐
│   ResetPasswordForm.tsx          │
│   - Set session cookie           │
│   - Redirect to dashboard        │
└─────────────────────────────────┘
```

---

## Summary

**Total Backend Integration Tests:** 15

**Test Categories:**
- ✅ API Endpoint: 4 tests (success, invalid token, expired token, used token)
- ✅ Supabase Integration: 2 tests (updateUser call, error handling)
- ✅ Password Hashing: 2 tests (bcrypt format, cost factor)
- ✅ Password Validation: 2 tests (weak password, mismatch)
- ✅ Rate Limiting: 1 test (5 attempts per hour)
- ✅ Session Management: 2 tests (session creation, old sessions invalidated)
- ✅ CSRF Protection: 1 test (token required)
- ✅ Request Validation: 1 test (schema validation)

**API Response Times:**
- Success: <500ms
- Token validation: <200ms
- Password hashing: <300ms (Bcrypt cost 10)

**Security Features:**
- Bcrypt hashing (cost factor 10)
- JWT token validation (1-hour expiration, single-use)
- Rate limiting (5 attempts per hour per IP)
- CSRF token validation
- All sessions invalidated on password reset
- Request schema validation (Zod)

**Supabase Auth Integration:**
- `auth.updateUser({ password })` - Updates password
- Token validation via JWT verification
- Session management via `auth.getSession()`
- Automatic session creation after reset
