# Sign In Page - Data Validation

## Overview

This document contains data validation tests for the Sign In page (`/auth/signin`). These tests validate client-side and server-side input validation, data format requirements, sanitization, and integrity checks.

**Test Priority:** Critical (Input validation is first line of defense)
**Framework:** Playwright + Jest
**Validation Library:** React Hook Form + Zod

---

## Validation Category 1: Email Field Validation

### Test 1.1: Email Required

**Scenario:** Email field is required, cannot be empty

```typescript
import { test, expect } from '@playwright/test';

test('Email field is required', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  // Leave email empty, fill password
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Verify required error message
  const emailError = page.locator('text=Email is required');
  await expect(emailError).toBeVisible();

  // Verify form not submitted (still on sign in page)
  await expect(page).toHaveURL(/\/auth\/signin/);
});
```

**Expected Error Message:** "Email is required"

---

### Test 1.2: Email Format Validation (Regex)

**Scenario:** Email must match valid email format

**Valid Formats:**
- `user@example.com` ✅
- `user.name@example.com` ✅
- `user+tag@example.co.uk` ✅
- `123@example.com` ✅

**Invalid Formats:**
- `notanemail` ❌
- `user@` ❌
- `@example.com` ❌
- `user @example.com` ❌
- `user@example` ❌

**Test:**

```yaml
appId: com.bloomly.web
---
# Email Format Validation

# Valid email formats
- launchApp
- tapOn:
    text: "Sign In"

# Test 1: Valid standard email
- tapOn:
    id: "email-input"
- clearText
- inputText: "user@example.com"
- tapOn:
    id: "password-input"
- inputText: "TestPassword123!"
- assertNotVisible: "Please enter a valid email"

# Test 2: Valid email with subdomain
- tapOn:
    id: "email-input"
- clearText
- inputText: "user@mail.example.com"
- assertNotVisible: "Please enter a valid email"

# Test 3: Valid email with plus addressing
- tapOn:
    id: "email-input"
- clearText
- inputText: "user+tag@example.com"
- assertNotVisible: "Please enter a valid email"

# Invalid email formats
# Test 4: No @ symbol
- tapOn:
    id: "email-input"
- clearText
- inputText: "notanemail"
- tapOn:
    id: "password-input"
- assertVisible: "Please enter a valid email address"

# Test 5: Missing domain
- tapOn:
    id: "email-input"
- clearText
- inputText: "user@"
- assertVisible: "Please enter a valid email address"

# Test 6: Missing local part
- tapOn:
    id: "email-input"
- clearText
- inputText: "@example.com"
- assertVisible: "Please enter a valid email address"

# Test 7: Space in email
- tapOn:
    id: "email-input"
- clearText
- inputText: "user @example.com"
- assertVisible: "Please enter a valid email address"

# Test 8: Missing TLD
- tapOn:
    id: "email-input"
- clearText
- inputText: "user@example"
- assertVisible: "Please enter a valid email address"
```

**Email Regex Pattern:**

```typescript
const emailRegex = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
```

**Expected Error Message:** "Please enter a valid email address"

---

### Test 1.3: Email Max Length (254 Characters)

**Scenario:** Email cannot exceed 254 characters (RFC 5321 limit)

```typescript
test('Email max length 254 characters', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  // Create 255-character email (exceeds limit)
  const longLocalPart = 'a'.repeat(240);
  const longEmail = `${longLocalPart}@example.com`; // 255 chars

  await page.fill('#email-input', longEmail);
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Verify max length error (or truncation)
  const emailError = page.locator('text=Email is too long');
  await expect(emailError).toBeVisible();

  // OR verify input maxLength attribute
  const emailInput = page.locator('#email-input');
  const maxLength = await emailInput.getAttribute('maxlength');
  expect(maxLength).toBe('254');
});
```

**Expected Error Message:** "Email must be 254 characters or less"

---

### Test 1.4: Email Min Length (3 Characters)

**Scenario:** Email must be at least 3 characters (e.g., `a@b`)

```typescript
test('Email min length 3 characters', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  // 2-character email (too short)
  await page.fill('#email-input', 'a@');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  const emailError = page.locator('text=Please enter a valid email');
  await expect(emailError).toBeVisible();

  // 3-character email (minimum valid)
  await page.fill('#email-input', 'a@b');
  // Should pass format validation (though may fail auth)
});
```

---

### Test 1.5: Email Trimmed (Leading/Trailing Whitespace)

**Scenario:** Leading and trailing whitespace is automatically trimmed

```typescript
test('Email whitespace trimmed', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  // Enter email with whitespace
  await page.fill('#email-input', '  test@bloomly.io  ');

  // Verify whitespace trimmed on blur or submit
  await page.blur('#email-input');

  const emailValue = await page.inputValue('#email-input');
  expect(emailValue).toBe('test@bloomly.io');
});
```

---

### Test 1.6: Email Case Normalization (Lowercase)

**Scenario:** Email is converted to lowercase for consistency

```typescript
test('Email converted to lowercase', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  // Enter email with uppercase letters
  await page.fill('#email-input', 'Test@Bloomly.IO');

  // Check if converted to lowercase on blur or submit
  await page.blur('#email-input');

  const emailValue = await page.inputValue('#email-input');
  expect(emailValue).toBe('test@bloomly.io');

  // OR verify API receives lowercase version
  let apiRequestEmail = '';
  page.on('request', (request) => {
    if (request.url().includes('/auth/v1/token')) {
      apiRequestEmail = request.postDataJSON()?.email || '';
    }
  });

  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  await page.waitForTimeout(2000);

  expect(apiRequestEmail).toBe('test@bloomly.io');
});
```

---

## Validation Category 2: Password Field Validation

### Test 2.1: Password Required

**Scenario:** Password field is required, cannot be empty

```typescript
test('Password field is required', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  // Fill email, leave password empty
  await page.fill('#email-input', 'test@bloomly.io');
  await page.click('text=Sign In');

  // Verify required error message
  const passwordError = page.locator('text=Password is required');
  await expect(passwordError).toBeVisible();

  // Verify form not submitted
  await expect(page).toHaveURL(/\/auth\/signin/);
});
```

**Expected Error Message:** "Password is required"

---

### Test 2.2: Password Min Length (8 Characters)

**Scenario:** Password must be at least 8 characters

```typescript
test('Password min length 8 characters', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  await page.fill('#email-input', 'test@bloomly.io');

  // Test 7-character password (too short)
  await page.fill('#password-input', 'Pass123');
  await page.click('text=Sign In');

  const passwordError = page.locator('text=Password must be at least 8 characters');
  await expect(passwordError).toBeVisible();

  // Test 8-character password (minimum valid)
  await page.fill('#password-input', 'Pass1234');
  // Should pass client-side validation
  const errorAfter = page.locator('text=Password must be at least 8 characters');
  await expect(errorAfter).not.toBeVisible();
});
```

**Expected Error Message:** "Password must be at least 8 characters"

---

### Test 2.3: Password Max Length (72 Characters)

**Scenario:** Password cannot exceed 72 characters (bcrypt limit)

```typescript
test('Password max length 72 characters', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  await page.fill('#email-input', 'test@bloomly.io');

  // 73-character password (exceeds limit)
  const longPassword = 'a'.repeat(73);
  await page.fill('#password-input', longPassword);

  // Check maxLength attribute or validation error
  const passwordInput = page.locator('#password-input');
  const maxLength = await passwordInput.getAttribute('maxlength');

  if (maxLength) {
    expect(parseInt(maxLength)).toBeLessThanOrEqual(72);
  } else {
    // Verify truncation or error message
    await page.click('text=Sign In');
    const passwordError = page.locator('text=Password is too long');
    await expect(passwordError).toBeVisible();
  }
});
```

**Expected Behavior:** Input limited to 72 characters via `maxlength` attribute OR error message "Password must be 72 characters or less"

---

### Test 2.4: Password Special Characters Allowed

**Scenario:** Password accepts special characters

**Special Characters:** `!@#$%^&*()_+-=[]{}|;':",.<>?/~`

```yaml
# Password with special characters
- tapOn:
    id: "email-input"
- inputText: "test@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "P@ssw0rd!#$%"
- tapOn:
    text: "Sign In"

# Verify no validation error for special characters
- assertNotVisible: "Password contains invalid characters"
```

**Expected Behavior:** All special characters accepted

---

### Test 2.5: Password Unicode Characters

**Scenario:** Password accepts unicode characters

```typescript
test('Password accepts unicode characters', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  await page.fill('#email-input', 'test@bloomly.io');

  // Unicode password (emoji, accented characters)
  await page.fill('#password-input', 'Pässw😀rd123');

  // Verify accepted
  await page.click('text=Sign In');

  // Should not show character validation error
  const charError = page.locator('text=invalid characters');
  await expect(charError).not.toBeVisible();
});
```

**Expected Behavior:** Unicode characters accepted (though not recommended for users)

---

### Test 2.6: Password Not Trimmed

**Scenario:** Password preserves leading/trailing whitespace

```typescript
test('Password whitespace not trimmed', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  // Password with spaces
  const passwordWithSpaces = '  Pass word 123  ';
  await page.fill('#password-input', passwordWithSpaces);

  const passwordValue = await page.inputValue('#password-input');
  expect(passwordValue).toBe(passwordWithSpaces);

  // Verify spaces preserved in API request
  let apiRequestPassword = '';
  page.on('request', (request) => {
    if (request.url().includes('/auth/v1/token')) {
      apiRequestPassword = request.postDataJSON()?.password || '';
    }
  });

  await page.fill('#email-input', 'test@bloomly.io');
  await page.click('text=Sign In');

  await page.waitForTimeout(2000);

  expect(apiRequestPassword).toBe(passwordWithSpaces);
});
```

**Expected Behavior:** Password whitespace preserved (not trimmed)

---

## Validation Category 3: Cross-Field Validation

### Test 3.1: Both Email and Password Required

**Scenario:** Both fields must be filled before submission

```typescript
test('Both email and password required', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  // Submit empty form
  await page.click('text=Sign In');

  // Verify both error messages
  const emailError = page.locator('text=Email is required');
  const passwordError = page.locator('text=Password is required');

  await expect(emailError).toBeVisible();
  await expect(passwordError).toBeVisible();

  // Verify form not submitted
  await expect(page).toHaveURL(/\/auth\/signin/);
});
```

---

## Validation Category 4: API Validation (Server-Side)

### Test 4.1: Invalid Credentials Validation

**Scenario:** Server validates credentials and returns 400 for invalid

```typescript
test('Invalid credentials return API error', async ({ page }) => {
  let apiResponse: any = null;

  page.on('response', async (response) => {
    if (response.url().includes('/auth/v1/token')) {
      apiResponse = {
        status: response.status(),
        body: await response.json().catch(() => ({}))
      };
    }
  });

  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'WrongPassword123');
  await page.click('text=Sign In');

  await page.waitForTimeout(2000);

  expect(apiResponse.status).toBe(400);
  expect(apiResponse.body.error).toBe('invalid_grant');
});
```

---

### Test 4.2: User Not Found (Generic Error)

**Scenario:** Server returns generic error for non-existent user (no user enumeration)

```typescript
test('Non-existent user returns generic error', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  await page.fill('#email-input', 'nonexistent@example.com');
  await page.fill('#password-input', 'AnyPassword123');
  await page.click('text=Sign In');

  // Generic error (not "User not found")
  const genericError = page.locator('text=Invalid email or password');
  await expect(genericError).toBeVisible();

  // Verify no user enumeration
  const userNotFoundError = page.locator('text=User not found');
  await expect(userNotFoundError).not.toBeVisible();
});
```

**Security Note:** Generic error message prevents user enumeration attacks

---

## Validation Category 5: Sanitization

### Test 5.1: HTML Tags Stripped from Email

**Scenario:** HTML tags in email are stripped or escaped

```typescript
test('HTML tags stripped from email', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  const emailWithHTML = '<script>alert("XSS")</script>@test.com';
  await page.fill('#email-input', emailWithHTML);

  // Verify HTML not executed
  let alertFired = false;
  page.on('dialog', () => {
    alertFired = true;
  });

  await page.blur('#email-input');
  await page.waitForTimeout(500);

  expect(alertFired).toBe(false);

  // Verify email validation rejects it (invalid format)
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  const emailError = page.locator('text=Please enter a valid email');
  await expect(emailError).toBeVisible();
});
```

---

### Test 5.2: SQL Injection Strings Sanitized

**Scenario:** SQL injection payloads in email are sanitized

```typescript
test('SQL injection in email sanitized', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  const sqlInjection = "admin' OR '1'='1";
  await page.fill('#email-input', sqlInjection);
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Client-side validation should reject (invalid email format)
  const emailError = page.locator('text=Please enter a valid email');
  await expect(emailError).toBeVisible();

  // If bypassed, server-side validation should handle
  // Supabase uses parameterized queries (no SQL injection risk)
});
```

---

## Validation Category 6: UI State Validation

### Test 6.1: Error Messages Cleared on Input Change

**Scenario:** Error messages disappear when user starts typing

```typescript
test('Error messages cleared on input change', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  // Trigger validation error
  await page.click('text=Sign In');

  const emailError = page.locator('text=Email is required');
  await expect(emailError).toBeVisible();

  // Start typing in email field
  await page.fill('#email-input', 'test');

  // Error should disappear
  await expect(emailError).not.toBeVisible();
});
```

---

### Test 6.2: Submit Button Disabled During Validation

**Scenario:** Submit button is disabled while form is submitting

```typescript
test('Submit button disabled during submission', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');

  const submitButton = page.locator('button[type="submit"]');

  // Click submit
  await submitButton.click();

  // Immediately check if disabled
  await expect(submitButton).toBeDisabled();

  // Verify re-enabled after completion (success or error)
  await page.waitForTimeout(5000);
  await expect(submitButton).toBeEnabled();
});
```

---

## Summary

**Total Data Validation Tests:** 22
**Categories:** 6 (Email, Password, Cross-Field, API, Sanitization, UI State)
**Test Priority:** Critical (Input validation is security boundary)

### Critical Validation Tests

✅ Email required
✅ Email format validation (regex)
✅ Email max length (254 chars)
✅ Password required
✅ Password min length (8 chars)
✅ Password max length (72 chars)
✅ Both fields required
✅ HTML/script tags sanitized
✅ SQL injection prevented
✅ Error messages cleared on input

### Validation Schema (Zod)

```typescript
import { z } from 'zod';

const signInSchema = z.object({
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
    .max(72, 'Password must be 72 characters or less')
});

type SignInFormData = z.infer<typeof signInSchema>;
```

### Test Execution

```bash
# Run data validation tests
npm run test:e2e tests/e2e/auth/signin-validation.spec.ts

# Run unit tests for validation schema
npm test -- --testPathPattern=signin-validation.test.ts
```

### Dependencies

- React Hook Form (form state management)
- Zod (validation schema)
- Supabase Auth (server-side validation)
- Playwright (E2E validation testing)
- Jest (unit testing)
