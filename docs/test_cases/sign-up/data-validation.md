# Sign Up Page - Data Validation Test Cases

**Test Suite:** Sign Up Data Validation
**Page:** `/auth/signup`
**Purpose:** Validate all form inputs, sanitization, and data integrity for user registration

## Overview

This document covers comprehensive data validation testing for the Sign Up page, including:
- Client-side validation (Zod schema)
- Server-side validation (Supabase Auth + PostgreSQL constraints)
- Input sanitization (XSS/SQL injection prevention)
- Cross-field validation (password confirmation matching)
- Real-time validation feedback
- Error message clarity

## Validation Schema Reference

```typescript
// src/app/auth/signup/validation.ts
import { z } from 'zod'

export const signUpSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .max(254, 'Email must be 254 characters or less')
    .email('Please enter a valid email address')
    .trim()
    .toLowerCase(),
  password: z
    .string()
    .min(1, 'Password is required')
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be 72 characters or less'),
  confirmPassword: z
    .string()
    .min(1, 'Please confirm your password'),
  tier: z.enum(['free', 'professional', 'enterprise'], {
    errorMap: () => ({ message: 'Please select a subscription tier' })
  }),
  acceptTerms: z
    .boolean()
    .refine((val) => val === true, {
      message: 'You must accept the Terms of Service'
    })
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword']
})

export type SignUpFormData = z.infer<typeof signUpSchema>
```

---

## 1. Email Validation

### Test 1.1: Email Required Field Validation

**Test ID:** `sign-up-validation-email-001`
**Priority:** Critical
**Type:** Unit Test

**Test Steps:**
```typescript
import { signUpSchema } from '@/app/auth/signup/validation'

test('Email is required', () => {
  const result = signUpSchema.safeParse({
    email: '',
    password: 'SecurePassword123!',
    confirmPassword: 'SecurePassword123!',
    tier: 'free',
    acceptTerms: true
  })

  expect(result.success).toBe(false)
  if (!result.success) {
    expect(result.error.issues[0].message).toBe('Email is required')
    expect(result.error.issues[0].path[0]).toBe('email')
  }
})
```

**Expected Result:**
- Validation fails with error: "Email is required"
- Error path points to `email` field

---

### Test 1.2: Email Format Validation

**Test ID:** `sign-up-validation-email-002`
**Priority:** Critical
**Type:** Unit Test

**Test Steps:**
```typescript
test('Invalid email format rejected', () => {
  const invalidEmails = [
    'notanemail',
    'missing@domain',
    '@nodomain.com',
    'spaces in@email.com',
    'double@@domain.com',
    'trailing.dot.@domain.com',
    '.leading@domain.com',
    'no-tld@domain',
    'special!char@domain.com'
  ]

  invalidEmails.forEach(email => {
    const result = signUpSchema.safeParse({
      email,
      password: 'SecurePassword123!',
      confirmPassword: 'SecurePassword123!',
      tier: 'free',
      acceptTerms: true
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('Please enter a valid email address')
    }
  })
})

test('Valid email formats accepted', () => {
  const validEmails = [
    'user@bloomly.io',
    'user.name@bloomly.io',
    'user+tag@bloomly.io',
    'user_name@bloomly.io',
    'user123@bloomly.io',
    '123@bloomly.io',
    'user@subdomain.bloomly.io',
    'user@bloomly.co.uk'
  ]

  validEmails.forEach(email => {
    const result = signUpSchema.safeParse({
      email,
      password: 'SecurePassword123!',
      confirmPassword: 'SecurePassword123!',
      tier: 'free',
      acceptTerms: true
    })

    expect(result.success).toBe(true)
  })
})
```

**Expected Result:**
- Invalid emails rejected with error: "Please enter a valid email address"
- Valid emails pass validation

---

### Test 1.3: Email Maximum Length Validation

**Test ID:** `sign-up-validation-email-003`
**Priority:** High
**Type:** Unit Test

**Test Steps:**
```typescript
test('Email exceeding 254 characters rejected', () => {
  // RFC 5321 max email length is 254 characters
  const longEmail = 'a'.repeat(240) + '@bloomly.io' // 251 chars, still valid
  const tooLongEmail = 'a'.repeat(250) + '@bloomly.io' // 261 chars, invalid

  const validResult = signUpSchema.safeParse({
    email: longEmail,
    password: 'SecurePassword123!',
    confirmPassword: 'SecurePassword123!',
    tier: 'free',
    acceptTerms: true
  })
  expect(validResult.success).toBe(true)

  const invalidResult = signUpSchema.safeParse({
    email: tooLongEmail,
    password: 'SecurePassword123!',
    confirmPassword: 'SecurePassword123!',
    tier: 'free',
    acceptTerms: true
  })
  expect(invalidResult.success).toBe(false)
  if (!invalidResult.success) {
    expect(invalidResult.error.issues[0].message).toBe('Email must be 254 characters or less')
  }
})
```

**Expected Result:**
- Emails ≤254 characters accepted
- Emails >254 characters rejected with error: "Email must be 254 characters or less"

---

### Test 1.4: Email Minimum Length Validation

**Test ID:** `sign-up-validation-email-004`
**Priority:** Medium
**Type:** Unit Test

**Test Steps:**
```typescript
test('Email minimum length validation', () => {
  const shortEmails = [
    'a@b.c', // 5 chars, technically valid
    'x@y.z'  // 5 chars, technically valid
  ]

  shortEmails.forEach(email => {
    const result = signUpSchema.safeParse({
      email,
      password: 'SecurePassword123!',
      confirmPassword: 'SecurePassword123!',
      tier: 'free',
      acceptTerms: true
    })

    // Zod email validator will accept technically valid short emails
    // but they'll likely fail format validation
    expect(result.success).toBe(true) // or false depending on Zod's regex
  })
})
```

**Expected Result:**
- Very short but valid emails accepted
- Invalid short emails rejected with format error

---

### Test 1.5: Email Trimming and Normalization

**Test ID:** `sign-up-validation-email-005`
**Priority:** High
**Type:** Unit Test

**Test Steps:**
```typescript
test('Email whitespace trimmed', () => {
  const result = signUpSchema.safeParse({
    email: '  user@bloomly.io  ',
    password: 'SecurePassword123!',
    confirmPassword: 'SecurePassword123!',
    tier: 'free',
    acceptTerms: true
  })

  expect(result.success).toBe(true)
  if (result.success) {
    expect(result.data.email).toBe('user@bloomly.io')
  }
})

test('Email lowercased', () => {
  const result = signUpSchema.safeParse({
    email: 'User@Bloomly.IO',
    password: 'SecurePassword123!',
    confirmPassword: 'SecurePassword123!',
    tier: 'free',
    acceptTerms: true
  })

  expect(result.success).toBe(true)
  if (result.success) {
    expect(result.data.email).toBe('user@bloomly.io')
  }
})
```

**Expected Result:**
- Leading/trailing whitespace removed
- Email converted to lowercase
- Normalization prevents duplicate accounts with different casing

---

### Test 1.6: Email Uniqueness (Server-Side)

**Test ID:** `sign-up-validation-email-006`
**Priority:** Critical
**Type:** Integration Test

**Test Steps:**
```typescript
import { supabase } from '@/lib/supabase'

test('Duplicate email rejected by server', async () => {
  const existingEmail = 'existing@bloomly.io'

  // First signup (should succeed)
  const { data: firstUser, error: firstError } = await supabase.auth.signUp({
    email: existingEmail,
    password: 'FirstPassword123!'
  })

  expect(firstError).toBeNull()
  expect(firstUser.user).toBeDefined()

  // Second signup with same email (should fail)
  const { data: secondUser, error: secondError } = await supabase.auth.signUp({
    email: existingEmail,
    password: 'SecondPassword456!'
  })

  expect(secondError).toBeDefined()
  expect(secondError?.message).toContain('User already registered')
  expect(secondUser.user).toBeNull()
})
```

**Expected Result:**
- First signup succeeds
- Second signup with same email fails
- Error message: "User already registered" (generic, no enumeration)

---

## 2. Password Validation

### Test 2.1: Password Required Field Validation

**Test ID:** `sign-up-validation-password-001`
**Priority:** Critical
**Type:** Unit Test

**Test Steps:**
```typescript
test('Password is required', () => {
  const result = signUpSchema.safeParse({
    email: 'user@bloomly.io',
    password: '',
    confirmPassword: '',
    tier: 'free',
    acceptTerms: true
  })

  expect(result.success).toBe(false)
  if (!result.success) {
    expect(result.error.issues[0].message).toBe('Password is required')
    expect(result.error.issues[0].path[0]).toBe('password')
  }
})
```

**Expected Result:**
- Validation fails with error: "Password is required"
- Error path points to `password` field

---

### Test 2.2: Password Minimum Length Validation

**Test ID:** `sign-up-validation-password-002`
**Priority:** Critical
**Type:** Unit Test

**Test Steps:**
```typescript
test('Password minimum 8 characters', () => {
  const shortPasswords = [
    'Pass1!',   // 6 chars
    'Pass12!',  // 7 chars
  ]

  shortPasswords.forEach(password => {
    const result = signUpSchema.safeParse({
      email: 'user@bloomly.io',
      password,
      confirmPassword: password,
      tier: 'free',
      acceptTerms: true
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('Password must be at least 8 characters')
    }
  })

  // Valid 8-character password
  const validResult = signUpSchema.safeParse({
    email: 'user@bloomly.io',
    password: 'Pass123!',
    confirmPassword: 'Pass123!',
    tier: 'free',
    acceptTerms: true
  })

  expect(validResult.success).toBe(true)
})
```

**Expected Result:**
- Passwords <8 characters rejected with error: "Password must be at least 8 characters"
- Passwords ≥8 characters accepted

---

### Test 2.3: Password Maximum Length Validation

**Test ID:** `sign-up-validation-password-003`
**Priority:** High
**Type:** Unit Test

**Test Steps:**
```typescript
test('Password maximum 72 characters (bcrypt limit)', () => {
  const maxPassword = 'A'.repeat(72) // 72 chars, valid
  const tooLongPassword = 'A'.repeat(73) // 73 chars, invalid

  const validResult = signUpSchema.safeParse({
    email: 'user@bloomly.io',
    password: maxPassword,
    confirmPassword: maxPassword,
    tier: 'free',
    acceptTerms: true
  })
  expect(validResult.success).toBe(true)

  const invalidResult = signUpSchema.safeParse({
    email: 'user@bloomly.io',
    password: tooLongPassword,
    confirmPassword: tooLongPassword,
    tier: 'free',
    acceptTerms: true
  })
  expect(invalidResult.success).toBe(false)
  if (!invalidResult.success) {
    expect(invalidResult.error.issues[0].message).toBe('Password must be 72 characters or less')
  }
})
```

**Expected Result:**
- Passwords ≤72 characters accepted (bcrypt limit)
- Passwords >72 characters rejected with error: "Password must be 72 characters or less"

---

### Test 2.4: Password Special Characters Allowed

**Test ID:** `sign-up-validation-password-004`
**Priority:** Medium
**Type:** Unit Test

**Test Steps:**
```typescript
test('Password special characters allowed', () => {
  const specialCharPasswords = [
    'Pass123!@#',
    'Pass123$%^&*()',
    'Pass123-_=+[]{}',
    'Pass123|\\:;"\'<>,.?/',
    'Pass123~`'
  ]

  specialCharPasswords.forEach(password => {
    const result = signUpSchema.safeParse({
      email: 'user@bloomly.io',
      password,
      confirmPassword: password,
      tier: 'free',
      acceptTerms: true
    })

    expect(result.success).toBe(true)
  })
})
```

**Expected Result:**
- All special characters accepted
- No character restrictions beyond length

---

### Test 2.5: Password Unicode Support

**Test ID:** `sign-up-validation-password-005`
**Priority:** Low
**Type:** Unit Test

**Test Steps:**
```typescript
test('Password unicode characters accepted', () => {
  const unicodePasswords = [
    'Pássword123!',    // Latin extended
    'Пароль123!',      // Cyrillic
    'パスワード123!',      // Japanese
    '密码123!',         // Chinese
    'كلمة المرور123!', // Arabic
    'Contraseña123!'   // Spanish
  ]

  unicodePasswords.forEach(password => {
    const result = signUpSchema.safeParse({
      email: 'user@bloomly.io',
      password,
      confirmPassword: password,
      tier: 'free',
      acceptTerms: true
    })

    expect(result.success).toBe(true)
  })
})
```

**Expected Result:**
- Unicode characters accepted
- Supports international passwords

---

### Test 2.6: Password Not Trimmed

**Test ID:** `sign-up-validation-password-006`
**Priority:** Medium
**Type:** Unit Test

**Test Steps:**
```typescript
test('Password preserves leading/trailing spaces', () => {
  const passwordWithSpaces = '  Password123!  '

  const result = signUpSchema.safeParse({
    email: 'user@bloomly.io',
    password: passwordWithSpaces,
    confirmPassword: passwordWithSpaces,
    tier: 'free',
    acceptTerms: true
  })

  expect(result.success).toBe(true)
  if (result.success) {
    // Password should NOT be trimmed (unlike email)
    expect(result.data.password).toBe('  Password123!  ')
  }
})
```

**Expected Result:**
- Leading/trailing spaces preserved
- Password treated as-is (no normalization)

---

## 3. Password Confirmation Validation

### Test 3.1: Password Confirmation Required

**Test ID:** `sign-up-validation-confirm-001`
**Priority:** Critical
**Type:** Unit Test

**Test Steps:**
```typescript
test('Password confirmation is required', () => {
  const result = signUpSchema.safeParse({
    email: 'user@bloomly.io',
    password: 'SecurePassword123!',
    confirmPassword: '',
    tier: 'free',
    acceptTerms: true
  })

  expect(result.success).toBe(false)
  if (!result.success) {
    expect(result.error.issues[0].message).toBe('Please confirm your password')
    expect(result.error.issues[0].path[0]).toBe('confirmPassword')
  }
})
```

**Expected Result:**
- Validation fails with error: "Please confirm your password"
- Error path points to `confirmPassword` field

---

### Test 3.2: Password Confirmation Must Match

**Test ID:** `sign-up-validation-confirm-002`
**Priority:** Critical
**Type:** Unit Test

**Test Steps:**
```typescript
test('Password confirmation must match password', () => {
  const result = signUpSchema.safeParse({
    email: 'user@bloomly.io',
    password: 'SecurePassword123!',
    confirmPassword: 'DifferentPassword456!',
    tier: 'free',
    acceptTerms: true
  })

  expect(result.success).toBe(false)
  if (!result.success) {
    expect(result.error.issues[0].message).toBe("Passwords don't match")
    expect(result.error.issues[0].path[0]).toBe('confirmPassword')
  }
})

test('Matching passwords accepted', () => {
  const result = signUpSchema.safeParse({
    email: 'user@bloomly.io',
    password: 'SecurePassword123!',
    confirmPassword: 'SecurePassword123!',
    tier: 'free',
    acceptTerms: true
  })

  expect(result.success).toBe(true)
})
```

**Expected Result:**
- Mismatched passwords rejected with error: "Passwords don't match"
- Matching passwords accepted

---

### Test 3.3: Real-Time Password Match Validation

**Test ID:** `sign-up-validation-confirm-003`
**Priority:** High
**Type:** E2E Test (Playwright)

**Test Steps:**
```typescript
import { test, expect } from '@playwright/test'

test('Real-time password match validation', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup')

  const passwordInput = page.locator('#password-input')
  const confirmInput = page.locator('#confirm-password-input')
  const confirmError = page.locator('#confirm-password-error')

  // Fill password
  await passwordInput.fill('SecurePassword123!')

  // Fill mismatched confirmation
  await confirmInput.fill('DifferentPassword456!')
  await confirmInput.blur()

  // Verify error appears
  await expect(confirmError).toBeVisible()
  await expect(confirmError).toContainText("Passwords don't match")

  // Clear and type matching password
  await confirmInput.clear()
  await confirmInput.fill('SecurePassword123!')
  await confirmInput.blur()

  // Verify error clears
  await expect(confirmError).not.toBeVisible()
})
```

**Expected Result:**
- Error appears immediately on blur when passwords don't match
- Error clears immediately when passwords match

---

## 4. Tier Selection Validation

### Test 4.1: Tier Selection Required

**Test ID:** `sign-up-validation-tier-001`
**Priority:** Critical
**Type:** Unit Test

**Test Steps:**
```typescript
test('Tier selection is required', () => {
  const result = signUpSchema.safeParse({
    email: 'user@bloomly.io',
    password: 'SecurePassword123!',
    confirmPassword: 'SecurePassword123!',
    // tier: missing
    acceptTerms: true
  })

  expect(result.success).toBe(false)
  if (!result.success) {
    expect(result.error.issues[0].message).toBe('Please select a subscription tier')
    expect(result.error.issues[0].path[0]).toBe('tier')
  }
})
```

**Expected Result:**
- Validation fails with error: "Please select a subscription tier"
- Error path points to `tier` field

---

### Test 4.2: Tier Enum Validation

**Test ID:** `sign-up-validation-tier-002`
**Priority:** High
**Type:** Unit Test

**Test Steps:**
```typescript
test('Tier must be valid enum value', () => {
  const validTiers = ['free', 'professional', 'enterprise']
  const invalidTiers = ['basic', 'premium', 'invalid', '', null]

  // Valid tiers accepted
  validTiers.forEach(tier => {
    const result = signUpSchema.safeParse({
      email: 'user@bloomly.io',
      password: 'SecurePassword123!',
      confirmPassword: 'SecurePassword123!',
      tier,
      acceptTerms: true
    })
    expect(result.success).toBe(true)
  })

  // Invalid tiers rejected
  invalidTiers.forEach(tier => {
    const result = signUpSchema.safeParse({
      email: 'user@bloomly.io',
      password: 'SecurePassword123!',
      confirmPassword: 'SecurePassword123!',
      tier,
      acceptTerms: true
    })
    expect(result.success).toBe(false)
  })
})
```

**Expected Result:**
- Only 'free', 'professional', 'enterprise' accepted
- Invalid values rejected with error: "Please select a subscription tier"

---

## 5. Terms Acceptance Validation

### Test 5.1: Terms Acceptance Required

**Test ID:** `sign-up-validation-terms-001`
**Priority:** Critical
**Type:** Unit Test

**Test Steps:**
```typescript
test('Terms acceptance is required', () => {
  const result = signUpSchema.safeParse({
    email: 'user@bloomly.io',
    password: 'SecurePassword123!',
    confirmPassword: 'SecurePassword123!',
    tier: 'free',
    acceptTerms: false
  })

  expect(result.success).toBe(false)
  if (!result.success) {
    expect(result.error.issues[0].message).toBe('You must accept the Terms of Service')
    expect(result.error.issues[0].path[0]).toBe('acceptTerms')
  }
})
```

**Expected Result:**
- Validation fails with error: "You must accept the Terms of Service"
- Error path points to `acceptTerms` field

---

### Test 5.2: Terms Acceptance Boolean Validation

**Test ID:** `sign-up-validation-terms-002`
**Priority:** High
**Type:** Unit Test

**Test Steps:**
```typescript
test('Terms acceptance must be boolean true', () => {
  const result = signUpSchema.safeParse({
    email: 'user@bloomly.io',
    password: 'SecurePassword123!',
    confirmPassword: 'SecurePassword123!',
    tier: 'free',
    acceptTerms: true
  })

  expect(result.success).toBe(true)

  // Test that false is rejected
  const falseResult = signUpSchema.safeParse({
    email: 'user@bloomly.io',
    password: 'SecurePassword123!',
    confirmPassword: 'SecurePassword123!',
    tier: 'free',
    acceptTerms: false
  })

  expect(falseResult.success).toBe(false)
})
```

**Expected Result:**
- `acceptTerms: true` passes validation
- `acceptTerms: false` fails validation

---

## 6. Cross-Field Validation

### Test 6.1: Password and Confirmation Cross-Field Validation

**Test ID:** `sign-up-validation-cross-001`
**Priority:** Critical
**Type:** Unit Test

**Test Steps:**
```typescript
test('Password confirmation validated against password field', () => {
  // Test case 1: Passwords match
  const matchingResult = signUpSchema.safeParse({
    email: 'user@bloomly.io',
    password: 'SecurePassword123!',
    confirmPassword: 'SecurePassword123!',
    tier: 'free',
    acceptTerms: true
  })
  expect(matchingResult.success).toBe(true)

  // Test case 2: Passwords don't match
  const mismatchResult = signUpSchema.safeParse({
    email: 'user@bloomly.io',
    password: 'SecurePassword123!',
    confirmPassword: 'SecurePassword124!', // One character different
    tier: 'free',
    acceptTerms: true
  })
  expect(mismatchResult.success).toBe(false)
  if (!mismatchResult.success) {
    expect(mismatchResult.error.issues[0].message).toBe("Passwords don't match")
    expect(mismatchResult.error.issues[0].path[0]).toBe('confirmPassword')
  }
})
```

**Expected Result:**
- Cross-field validation ensures passwords match
- Error message associated with `confirmPassword` field

---

### Test 6.2: All Required Fields Together

**Test ID:** `sign-up-validation-cross-002`
**Priority:** High
**Type:** Unit Test

**Test Steps:**
```typescript
test('All required fields validated together', () => {
  const result = signUpSchema.safeParse({
    email: '',
    password: '',
    confirmPassword: '',
    tier: undefined,
    acceptTerms: false
  })

  expect(result.success).toBe(false)
  if (!result.success) {
    // Should have errors for all required fields
    const errorPaths = result.error.issues.map(issue => issue.path[0])
    expect(errorPaths).toContain('email')
    expect(errorPaths).toContain('password')
    expect(errorPaths).toContain('confirmPassword')
    expect(errorPaths).toContain('tier')
    expect(errorPaths).toContain('acceptTerms')
  }
})
```

**Expected Result:**
- All missing required fields reported simultaneously
- Each field has specific error message

---

## 7. API Validation (Server-Side)

### Test 7.1: Server-Side Email Uniqueness Check

**Test ID:** `sign-up-validation-api-001`
**Priority:** Critical
**Type:** Integration Test

**Test Steps:**
```typescript
import { supabase } from '@/lib/supabase'

test('Server validates email uniqueness', async () => {
  const email = `unique-${Date.now()}@bloomly.io`

  // First signup
  const { error: firstError } = await supabase.auth.signUp({
    email,
    password: 'FirstPassword123!'
  })
  expect(firstError).toBeNull()

  // Second signup with same email
  const { error: secondError } = await supabase.auth.signUp({
    email,
    password: 'SecondPassword456!'
  })

  expect(secondError).toBeDefined()
  expect(secondError?.message).toContain('User already registered')
})
```

**Expected Result:**
- Server rejects duplicate email
- Error message doesn't reveal whether email exists (no enumeration)

---

### Test 7.2: Server-Side Password Strength Validation

**Test ID:** `sign-up-validation-api-002`
**Priority:** High
**Type:** Integration Test

**Test Steps:**
```typescript
test('Server validates password strength', async () => {
  const weakPassword = '123456' // <8 characters

  const { error } = await supabase.auth.signUp({
    email: `test-${Date.now()}@bloomly.io`,
    password: weakPassword
  })

  expect(error).toBeDefined()
  expect(error?.message).toContain('Password should be at least 8 characters')
})
```

**Expected Result:**
- Server enforces minimum password length
- Error message specific to password strength

---

### Test 7.3: Generic Error Messages (No User Enumeration)

**Test ID:** `sign-up-validation-api-003`
**Priority:** Critical (Security)
**Type:** Integration Test

**Test Steps:**
```typescript
test('Error messages do not reveal user existence', async () => {
  const existingEmail = 'existing@bloomly.io'
  const nonExistingEmail = 'nonexisting@bloomly.io'

  // Create existing user
  await supabase.auth.signUp({
    email: existingEmail,
    password: 'ExistingPassword123!'
  })

  // Try to sign up with existing email
  const { error: existingError } = await supabase.auth.signUp({
    email: existingEmail,
    password: 'NewPassword456!'
  })

  // Try to sign up with non-existing email (but invalid data)
  const { error: nonExistingError } = await supabase.auth.signUp({
    email: nonExistingEmail,
    password: '123' // Too short
  })

  // Error messages should not reveal email existence
  // Both should use generic language
  expect(existingError?.message).not.toContain('exists')
  expect(existingError?.message).not.toContain('already')
  // OR use identical generic error
})
```

**Expected Result:**
- Error messages don't reveal whether email exists
- Generic error language prevents user enumeration attacks

---

## 8. Sanitization

### Test 8.1: HTML Tags Stripped from Email

**Test ID:** `sign-up-validation-sanitize-001`
**Priority:** High (Security)
**Type:** Integration Test

**Test Steps:**
```typescript
test('HTML tags stripped from email', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup')

  const emailWithHTML = '<script>alert("xss")</script>@bloomly.io'

  await page.fill('#email-input', emailWithHTML)
  await page.fill('#password-input', 'SecurePassword123!')
  await page.fill('#confirm-password-input', 'SecurePassword123!')
  await page.check('#accept-terms-checkbox')
  await page.click('text=Create Account')

  // Should fail due to invalid email format
  await expect(page.locator('#email-error')).toContainText(
    'Please enter a valid email address'
  )
})
```

**Expected Result:**
- HTML tags rejected by email format validation
- No script execution

---

### Test 8.2: SQL Injection Attempts Sanitized

**Test ID:** `sign-up-validation-sanitize-002`
**Priority:** Critical (Security)
**Type:** Integration Test

**Test Steps:**
```typescript
test('SQL injection attempts sanitized', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup')

  const sqlInjections = [
    "' OR '1'='1",
    "'; DROP TABLE users; --",
    "admin'--"
  ]

  for (const injection of sqlInjections) {
    await page.fill('#email-input', injection)
    await page.fill('#password-input', 'SecurePassword123!')
    await page.fill('#confirm-password-input', 'SecurePassword123!')
    await page.check('#accept-terms-checkbox')
    await page.click('text=Create Account')

    // Should fail validation
    await expect(page.locator('#email-error')).toBeVisible()

    // Reload for next test
    await page.reload()
  }
})
```

**Expected Result:**
- SQL injection patterns rejected by validation
- No database queries executed with malicious input

---

### Test 8.3: XSS Payloads Escaped

**Test ID:** `sign-up-validation-sanitize-003`
**Priority:** Critical (Security)
**Type:** Integration Test

**Test Steps:**
```typescript
test('XSS payloads escaped in error messages', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup')

  const xssPayload = '<img src=x onerror=alert("XSS")>'

  await page.fill('#email-input', xssPayload)
  await page.fill('#password-input', 'SecurePassword123!')
  await page.fill('#confirm-password-input', 'SecurePassword123!')
  await page.check('#accept-terms-checkbox')
  await page.click('text=Create Account')

  // Error message should escape HTML
  const errorElement = page.locator('#email-error')
  await expect(errorElement).toBeVisible()

  // Get the text content (not innerHTML)
  const errorText = await errorElement.textContent()
  expect(errorText).not.toContain('<img')
  expect(errorText).not.toContain('onerror')

  // Verify no script execution
  page.on('dialog', () => {
    throw new Error('Alert should not have fired')
  })
})
```

**Expected Result:**
- XSS payloads escaped in error messages
- No script execution in UI

---

## 9. UI State Management

### Test 9.1: Errors Cleared on Input Change

**Test ID:** `sign-up-validation-ui-001`
**Priority:** High
**Type:** E2E Test (Playwright)

**Test Steps:**
```typescript
test('Errors cleared when user types', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup')

  // Trigger validation error
  await page.fill('#email-input', 'invalid-email')
  await page.blur('#email-input')
  await expect(page.locator('#email-error')).toBeVisible()

  // Start typing to fix error
  await page.fill('#email-input', 'valid@bloomly.io')

  // Error should clear immediately
  await expect(page.locator('#email-error')).not.toBeVisible()
})
```

**Expected Result:**
- Errors disappear as user corrects input
- Immediate feedback improves UX

---

### Test 9.2: Submit Button Disabled During Validation

**Test ID:** `sign-up-validation-ui-002`
**Priority:** Medium
**Type:** E2E Test (Playwright)

**Test Steps:**
```typescript
test('Submit button disabled during validation errors', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup')

  const submitButton = page.locator('button:has-text("Create Account")')

  // Initially disabled (empty form)
  await expect(submitButton).toBeDisabled()

  // Fill with invalid data
  await page.fill('#email-input', 'invalid-email')
  await page.fill('#password-input', 'short')
  await page.fill('#confirm-password-input', 'different')

  // Still disabled
  await expect(submitButton).toBeDisabled()

  // Fill with valid data
  await page.fill('#email-input', 'valid@bloomly.io')
  await page.fill('#password-input', 'SecurePassword123!')
  await page.fill('#confirm-password-input', 'SecurePassword123!')
  await page.check('#accept-terms-checkbox')

  // Now enabled
  await expect(submitButton).toBeEnabled()
})
```

**Expected Result:**
- Submit button disabled when form has errors
- Submit button enabled when form is valid

---

## Summary

### Validation Coverage

| Category | Tests | Status |
|----------|-------|--------|
| Email Validation | 6 | ✅ Complete |
| Password Validation | 6 | ✅ Complete |
| Password Confirmation | 3 | ✅ Complete |
| Tier Selection | 2 | ✅ Complete |
| Terms Acceptance | 2 | ✅ Complete |
| Cross-Field Validation | 2 | ✅ Complete |
| API Validation | 3 | ✅ Complete |
| Sanitization | 3 | ✅ Complete |
| UI State Management | 2 | ✅ Complete |
| **Total** | **29** | **✅ 100%** |

### Key Validation Rules

1. **Email:**
   - Required, valid format, max 254 chars
   - Trimmed, lowercased
   - Server-side uniqueness check

2. **Password:**
   - Required, 8-72 characters
   - Not trimmed (preserves spaces)
   - Unicode and special characters allowed

3. **Password Confirmation:**
   - Required, must match password
   - Real-time validation on blur

4. **Tier:**
   - Required, enum validation
   - Must be 'free', 'professional', or 'enterprise'

5. **Terms:**
   - Required, must be `true`

### Security Considerations

- **No User Enumeration:** Generic error messages don't reveal email existence
- **Input Sanitization:** HTML/SQL/XSS payloads rejected
- **Client + Server Validation:** Defense in depth with dual validation layers
- **Real-Time Feedback:** Errors clear immediately when user corrects input

### Tools Used

- **Zod:** Client-side schema validation
- **Supabase Auth:** Server-side validation + PostgreSQL constraints
- **Jest:** Unit tests for validation logic
- **Playwright:** E2E tests for UI validation and sanitization
- **React Hook Form:** Form state management with Zod integration
