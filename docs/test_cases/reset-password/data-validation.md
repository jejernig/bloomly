# Reset Password Page - Data Validation Test Cases

**Test Suite:** Reset Password Data Validation
**Page:** `/auth/reset-password`
**Purpose:** Validate data integrity, formatting, and transformation

## Password Validation

### Test 1: Password Length Validation

```typescript
test('Password length validated correctly', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Too short (<8 characters)
  await page.fill('[data-testid="new-password-input"]', 'Pass1!')
  await page.fill('[data-testid="confirm-password-input"]', 'Pass1!')
  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[data-testid="password-error"]')).toBeVisible()
  await expect(page.locator('[data-testid="password-error"]')).toContainText('at least 8 characters')

  // Too long (>72 characters)
  const longPassword = 'A'.repeat(73) + '1!'
  await page.fill('[data-testid="new-password-input"]', longPassword)
  await page.fill('[data-testid="confirm-password-input"]', longPassword)
  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[data-testid="password-error"]')).toContainText('maximum 72 characters')

  // Valid length (8-72 characters)
  await page.fill('[data-testid="new-password-input"]', 'ValidPassword1!')
  await page.fill('[data-testid="confirm-password-input"]', 'ValidPassword1!')
  await page.click('[data-testid="submit-button"]')

  await page.waitForURL('http://localhost:3060/dashboard')
})
```

### Test 2: Password Uppercase Requirement

```typescript
test('Password requires at least one uppercase letter', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // No uppercase
  await page.fill('[data-testid="new-password-input"]', 'password123!')
  await page.fill('[data-testid="confirm-password-input"]', 'password123!')
  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[data-testid="password-error"]')).toBeVisible()
  await expect(page.locator('[data-testid="password-error"]')).toContainText('uppercase letter')
})
```

### Test 3: Password Lowercase Requirement

```typescript
test('Password requires at least one lowercase letter', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // No lowercase
  await page.fill('[data-testid="new-password-input"]', 'PASSWORD123!')
  await page.fill('[data-testid="confirm-password-input"]', 'PASSWORD123!')
  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[data-testid="password-error"]')).toBeVisible()
  await expect(page.locator('[data-testid="password-error"]')).toContainText('lowercase letter')
})
```

### Test 4: Password Number Requirement

```typescript
test('Password requires at least one number', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // No number
  await page.fill('[data-testid="new-password-input"]', 'PasswordOnly!')
  await page.fill('[data-testid="confirm-password-input"]', 'PasswordOnly!')
  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[data-testid="password-error"]')).toBeVisible()
  await expect(page.locator('[data-testid="password-error"]')).toContainText('number')
})
```

### Test 5: Password Special Character Requirement

```typescript
test('Password requires at least one special character', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // No special character
  await page.fill('[data-testid="new-password-input"]', 'Password123')
  await page.fill('[data-testid="confirm-password-input"]', 'Password123')
  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[data-testid="password-error"]')).toBeVisible()
  await expect(page.locator('[data-testid="password-error"]')).toContainText('special character')
})
```

### Test 6: Valid Password Accepted

```typescript
test('Valid passwords accepted', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  const validPasswords = [
    'Password123!',
    'MyP@ssw0rd',
    'C0mplex!Pass',
    'Str0ng#Password',
    'Valid1$Password'
  ]

  for (const password of validPasswords) {
    await page.fill('[data-testid="new-password-input"]', password)
    await page.fill('[data-testid="confirm-password-input"]', password)
    
    // Should not show error
    const errorCount = await page.locator('[data-testid="password-error"]').count()
    expect(errorCount).toBe(0)

    await page.reload()
    await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)
  }
})
```

---

## Password Confirmation Validation

### Test 7: Password Confirmation Must Match

```typescript
test('Password confirmation must match exactly', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'Password123!')
  await page.fill('[data-testid="confirm-password-input"]', 'Password456!')

  await page.locator('[data-testid="confirm-password-input"]').blur()

  await expect(page.locator('[data-testid="confirm-error"]')).toBeVisible()
  await expect(page.locator('[data-testid="confirm-error"]')).toContainText('do not match')
})
```

### Test 8: Password Confirmation Case-Sensitive

```typescript
test('Password confirmation is case-sensitive', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'Password123!')
  await page.fill('[data-testid="confirm-password-input"]', 'password123!') // Lowercase 'p'

  await page.locator('[data-testid="confirm-password-input"]').blur()

  await expect(page.locator('[data-testid="confirm-error"]')).toBeVisible()
  await expect(page.locator('[data-testid="confirm-error"]')).toContainText('do not match')
})
```

### Test 9: Password Confirmation Whitespace Matters

```typescript
test('Password confirmation whitespace must match', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'Password123!')
  await page.fill('[data-testid="confirm-password-input"]', 'Password123! ') // Extra space

  await page.locator('[data-testid="confirm-password-input"]').blur()

  await expect(page.locator('[data-testid="confirm-error"]')).toBeVisible()
})
```

---

## Token Format Validation

### Test 10: Token Must Be Valid JWT Format

```typescript
test('Invalid token format rejected', async ({ page }) => {
  const invalidTokens = [
    'not-a-jwt',
    'invalid.token',
    'eyJhbGc', // Incomplete JWT
    '', // Empty
    'null'
  ]

  for (const token of invalidTokens) {
    await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

    await expect(page.locator('[role="alert"]')).toBeVisible()
    await expect(page.locator('[role="alert"]')).toContainText('Invalid')

    // Form should be hidden
    expect(await page.locator('[data-testid="new-password-input"]').count()).toBe(0)
  }
})
```

### Test 11: Token Type Parameter Validation

```typescript
test('Type parameter must be "recovery"', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  // Invalid type
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=invalid`)

  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Invalid')

  // Missing type
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}`)

  await expect(page.locator('[role="alert"]')).toBeVisible()
})
```

---

## API Request Schema Validation

### Test 12: Request Missing Required Fields

```typescript
test('API validates required fields', async () => {
  const token = await generateValidResetToken('user@bloomly.io')

  // Missing password
  let response = await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token,
      confirmPassword: 'Password123!'
    })
  })

  expect(response.status).toBe(400)
  let data = await response.json()
  expect(data.error).toBe('VALIDATION_ERROR')
  expect(data.message).toContain('password')

  // Missing confirmPassword
  response = await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token,
      password: 'Password123!'
    })
  })

  expect(response.status).toBe(400)
  data = await response.json()
  expect(data.message).toContain('confirmPassword')

  // Missing token
  response = await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      password: 'Password123!',
      confirmPassword: 'Password123!'
    })
  })

  expect(response.status).toBe(400)
  data = await response.json()
  expect(data.message).toContain('token')
})
```

### Test 13: Request Field Data Types

```typescript
test('API validates field data types', async () => {
  const token = await generateValidResetToken('user@bloomly.io')

  // Password as number
  let response = await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token,
      password: 12345,
      confirmPassword: 12345
    })
  })

  expect(response.status).toBe(400)
  let data = await response.json()
  expect(data.error).toBe('VALIDATION_ERROR')
  expect(data.message).toContain('string')

  // Token as object
  response = await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: { value: token },
      password: 'Password123!',
      confirmPassword: 'Password123!'
    })
  })

  expect(response.status).toBe(400)
})
```

---

## API Response Schema Validation

### Test 14: Success Response Structure

```typescript
test('Success response has correct structure', async () => {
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

  // Validate schema
  expect(data).toHaveProperty('message')
  expect(data).toHaveProperty('redirectUrl')

  expect(typeof data.message).toBe('string')
  expect(typeof data.redirectUrl).toBe('string')

  expect(data.message).toBe('Password reset successfully')
  expect(data.redirectUrl).toBe('/dashboard')
})
```

### Test 15: Error Response Structure

```typescript
test('Error response has correct structure', async () => {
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

  // Validate schema
  expect(data).toHaveProperty('error')
  expect(data).toHaveProperty('message')

  expect(typeof data.error).toBe('string')
  expect(typeof data.message).toBe('string')

  expect(data.error).toBe('WEAK_PASSWORD')
  expect(data.message).toContain('does not meet requirements')

  // Optional requirements array
  if (data.requirements) {
    expect(Array.isArray(data.requirements)).toBe(true)
  }
})
```

---

## Password Strength Indicator Validation

### Test 16: Password Strength Levels

```typescript
test('Password strength levels calculated correctly', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  const passwordInput = page.locator('[data-testid="new-password-input"]')
  const strengthIndicator = page.locator('[data-testid="password-strength"]')

  // Weak: <8 chars or missing requirements
  await passwordInput.fill('Pass1!')
  await expect(strengthIndicator).toContainText('Weak')

  // Fair: 8+ chars, meets basic requirements
  await passwordInput.fill('Password1!')
  await expect(strengthIndicator).toContainText('Fair')

  // Good: 12+ chars, meets all requirements
  await passwordInput.fill('GoodPassword1!')
  await expect(strengthIndicator).toContainText('Good')

  // Strong: 16+ chars, meets all requirements, diverse characters
  await passwordInput.fill('VeryStrongPassword123!@#')
  await expect(strengthIndicator).toContainText('Strong')
})
```

---

## Common Password Blocking

### Test 17: Common Passwords Rejected

```typescript
test('Common passwords rejected', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  const commonPasswords = [
    'Password123!',
    'Qwerty123!',
    'Admin123!',
    'Welcome123!',
    'Letmein123!'
  ]

  for (const password of commonPasswords) {
    await page.fill('[data-testid="new-password-input"]', password)
    await page.fill('[data-testid="confirm-password-input"]', password)
    await page.click('[data-testid="submit-button"]')

    await expect(page.locator('[data-testid="password-error"]')).toBeVisible()
    await expect(page.locator('[data-testid="password-error"]')).toContainText('too common')

    await page.reload()
    await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)
  }
})
```

---

## Rate Limit Counter Validation

### Test 18: Rate Limit Counter Accuracy

```typescript
test('Rate limit counter accurate', async () => {
  const responses = []

  // Make 5 requests
  for (let i = 0; i < 5; i++) {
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

  // All 5 should get 401 (invalid token, not rate limited)
  expect(responses.every(r => r.status === 401)).toBe(true)

  // 6th request should be rate limited
  const limitedResponse = await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: 'invalid-token',
      password: 'Password123!',
      confirmPassword: 'Password123!'
    })
  })

  expect(limitedResponse.status).toBe(429)

  const data = await limitedResponse.json()
  expect(data.retryAfter).toBeGreaterThan(0)
  expect(data.retryAfter).toBeLessThanOrEqual(3600) // Max 1 hour
})
```

---

## Error Message Formatting

### Test 19: Error Messages User-Friendly

```typescript
test('Error messages are user-friendly', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Test various error scenarios
  const testCases = [
    {
      password: 'short',
      confirmPassword: 'short',
      expectedError: 'at least 8 characters'
    },
    {
      password: 'Password123!',
      confirmPassword: 'Different123!',
      expectedError: 'do not match'
    },
    {
      password: 'nouppercaseornumber!',
      confirmPassword: 'nouppercaseornumber!',
      expectedError: 'uppercase letter'
    }
  ]

  for (const testCase of testCases) {
    await page.fill('[data-testid="new-password-input"]', testCase.password)
    await page.fill('[data-testid="confirm-password-input"]', testCase.confirmPassword)
    await page.click('[data-testid="submit-button"]')

    const errorMessage = page.locator('[data-testid="password-error"]')
    await expect(errorMessage).toBeVisible()

    const errorText = await errorMessage.textContent()
    expect(errorText.toLowerCase()).toContain(testCase.expectedError.toLowerCase())

    // Error message should be clear and actionable
    expect(errorText.length).toBeGreaterThan(10)
    expect(errorText.length).toBeLessThan(200)

    await page.reload()
    await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)
  }
})
```

### Test 20: Error Messages Not Too Technical

```typescript
test('Error messages avoid technical jargon', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'weak')
  await page.fill('[data-testid="confirm-password-input"]', 'weak')
  await page.click('[data-testid="submit-button"]')

  const errorMessage = page.locator('[data-testid="password-error"]')
  await expect(errorMessage).toBeVisible()

  const errorText = await errorMessage.textContent()

  // Should not contain technical terms
  const technicalTerms = ['NullPointerException', 'ECONNREFUSED', 'stack trace', 'undefined', 'null']
  technicalTerms.forEach(term => {
    expect(errorText).not.toContain(term)
  })

  // Should use plain language
  expect(errorText).toMatch(/password|character|letter|number|special/i)
})
```

---

## Data Transformation Validation

### Test 21: Password Not Trimmed

```typescript
test('Password whitespace not trimmed', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Password with leading/trailing spaces
  await page.fill('[data-testid="new-password-input"]', ' Password123! ')
  await page.fill('[data-testid="confirm-password-input"]', ' Password123! ')
  await page.click('[data-testid="submit-button"]')

  await page.waitForURL('http://localhost:3060/dashboard')

  // Verify password with spaces was set
  const { data, error } = await supabase.auth.signInWithPassword({
    email: 'user@bloomly.io',
    password: ' Password123! '
  })

  expect(error).toBeNull()
  expect(data.user).toBeDefined()
})
```

---

## Summary

**Total Data Validation Tests:** 21

**Test Categories:**
- ✅ Password Validation: 6 tests (length, uppercase, lowercase, number, special character, valid passwords)
- ✅ Password Confirmation: 3 tests (exact match, case-sensitive, whitespace)
- ✅ Token Format: 2 tests (JWT format, type parameter)
- ✅ API Request Schema: 2 tests (required fields, data types)
- ✅ API Response Schema: 2 tests (success structure, error structure)
- ✅ Password Strength: 1 test (4 levels: Weak/Fair/Good/Strong)
- ✅ Common Passwords: 1 test (blocking common passwords)
- ✅ Rate Limit Counter: 1 test (accuracy)
- ✅ Error Messages: 2 tests (user-friendly, non-technical)
- ✅ Data Transformation: 1 test (password whitespace preserved)

**Validation Rules:**
- Password length: 8-72 characters
- Password requirements: Uppercase, lowercase, number, special character
- Password confirmation: Exact match, case-sensitive
- Token format: Valid JWT (header.payload.signature)
- Token type: Must be "recovery"
- Rate limiting: 5 attempts per hour
- Password strength: 4 levels (Weak, Fair, Good, Strong)
- Common passwords: Blocked list of common passwords
- Error messages: User-friendly, non-technical, actionable
- Whitespace: Preserved in passwords (not trimmed)

**Password Requirements:**
```typescript
{
  minLength: 8,
  maxLength: 72,
  uppercase: 1,
  lowercase: 1,
  number: 1,
  specialChar: 1,
  confirmation: true, // Must match password
  commonPasswordsBlocked: true
}
```

**Password Strength Calculation:**
- **Weak**: <8 chars or missing requirements
- **Fair**: 8+ chars, meets basic requirements
- **Good**: 12+ chars, meets all requirements
- **Strong**: 16+ chars, meets all requirements, diverse characters

**API Request Schema:**
```typescript
{
  token: string (JWT format),
  password: string (8-72 chars),
  confirmPassword: string (must match password)
}
```

**API Success Response Schema:**
```typescript
{
  message: string,
  redirectUrl: string
}
```

**API Error Response Schema:**
```typescript
{
  error: string,
  message: string,
  requirements?: string[] // Optional for weak password errors
}
```
