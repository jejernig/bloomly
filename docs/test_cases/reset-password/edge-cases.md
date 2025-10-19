# Reset Password Page - Edge Cases Test Cases

**Test Suite:** Reset Password Edge Cases
**Page:** `/auth/reset-password`
**Purpose:** Validate error handling, security, and boundary conditions

## Token Validation Errors

### Test 1: Expired Token

```typescript
test('User sees error for expired reset token', async ({ page }) => {
  // Generate token that expired 2 hours ago
  const expiredToken = await generateExpiredToken('user@bloomly.io', -2 * 60 * 60 * 1000)

  await page.goto(`http://localhost:3060/auth/reset-password?token=${expiredToken}&type=recovery`)

  // Error message should appear
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Reset link expired')

  // Form should be hidden
  expect(await page.locator('[data-testid="new-password-input"]').count()).toBe(0)

  // "Request New Reset Link" button should be visible
  await expect(page.locator('a:has-text("Request New Reset Link")')).toBeVisible()
  await expect(page.locator('a:has-text("Request New Reset Link")')).toHaveAttribute('href', '/auth/forgot-password')
})
```

### Test 2: Invalid Token Format

```typescript
test('User sees error for invalid token format', async ({ page }) => {
  const invalidTokens = [
    'invalid-token',
    'not.a.jwt',
    '12345',
    'eyJhbGc.corrupted',
    ''
  ]

  for (const token of invalidTokens) {
    await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

    await expect(page.locator('[role="alert"]')).toBeVisible()
    await expect(page.locator('[role="alert"]')).toContainText(/Invalid|missing/i)
    
    // Form should not be visible
    expect(await page.locator('[data-testid="new-password-input"]').count()).toBe(0)
  }
})
```

### Test 3: Missing Token Parameter

```typescript
test('User sees error when token parameter missing', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/reset-password')

  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Invalid or missing reset token')

  // "Request New Reset Link" button visible
  await expect(page.locator('a:has-text("Request New Reset Link")')).toBeVisible()
})
```

### Test 4: Missing Type Parameter

```typescript
test('User sees error when type parameter missing', async ({ page }) => {
  const validToken = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${validToken}`)

  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Invalid reset link')
})
```

### Test 5: Token Already Used

```typescript
test('User sees error when token already used', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  // Use token once
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)
  await page.fill('[data-testid="new-password-input"]', 'FirstPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'FirstPassword123!')
  await page.click('[data-testid="submit-button"]')
  await page.waitForURL('http://localhost:3060/dashboard')

  // Sign out
  await page.click('[data-testid="user-menu"]')
  await page.click('text=Sign Out')

  // Try to use same token again
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Reset link already used')

  // "Sign In" link should be visible
  await expect(page.locator('a:has-text("Sign In")')).toBeVisible()
})
```

---

## Password Validation Errors

### Test 6: Password Too Short

```typescript
test('Error shown for password less than 8 characters', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'Pass1!')
  await page.blur('[data-testid="new-password-input"]')

  await expect(page.locator('[data-testid="password-error"]')).toBeVisible()
  await expect(page.locator('[data-testid="password-error"]')).toContainText('at least 8 characters')

  // Submit button should be disabled
  expect(await page.locator('[data-testid="submit-button"]').isDisabled()).toBe(true)
})
```

### Test 7: Password Too Long

```typescript
test('Error shown for password exceeding 72 characters', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  const tooLongPassword = 'A'.repeat(73) + '1!'
  await page.fill('[data-testid="new-password-input"]', tooLongPassword)
  await page.blur('[data-testid="new-password-input"]')

  await expect(page.locator('[data-testid="password-error"]')).toContainText('too long')
})
```

### Test 8: Missing Uppercase Letter

```typescript
test('Error shown for password without uppercase', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'lowercase123!')
  await page.blur('[data-testid="new-password-input"]')

  await expect(page.locator('[data-testid="requirement-uppercase"]')).toHaveClass(/text-red/)
})
```

### Test 9: Missing Lowercase Letter

```typescript
test('Error shown for password without lowercase', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'UPPERCASE123!')
  await page.blur('[data-testid="new-password-input"]')

  await expect(page.locator('[data-testid="requirement-lowercase"]')).toHaveClass(/text-red/)
})
```

### Test 10: Missing Number

```typescript
test('Error shown for password without number', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'NoNumbers!')
  await page.blur('[data-testid="new-password-input"]')

  await expect(page.locator('[data-testid="requirement-number"]')).toHaveClass(/text-red/)
})
```

### Test 11: Missing Special Character

```typescript
test('Error shown for password without special character', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'NoSpecial123')
  await page.blur('[data-testid="new-password-input"]')

  await expect(page.locator('[data-testid="requirement-special"]')).toHaveClass(/text-red/)
})
```

### Test 12: Common/Weak Password Rejected

```typescript
test('Common weak passwords rejected', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  const weakPasswords = [
    'Password123!',
    'Qwerty123!',
    'Admin123!',
    'Welcome123!'
  ]

  for (const password of weakPasswords) {
    await page.fill('[data-testid="new-password-input"]', password)
    await page.fill('[data-testid="confirm-password-input"]', password)
    await page.click('[data-testid="submit-button"]')

    // Server should reject
    await expect(page.locator('[role="alert"]')).toContainText(/weak|common/i)
    await page.reload()
  }
})
```

---

## Password Confirmation Errors

### Test 13: Passwords Don't Match

```typescript
test('Error shown when passwords do not match', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'SecurePassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'DifferentPassword123!')
  await page.blur('[data-testid="confirm-password-input"]')

  await expect(page.locator('[data-testid="confirm-password-error"]')).toBeVisible()
  await expect(page.locator('[data-testid="confirm-password-error"]')).toContainText('do not match')

  // Submit button should be disabled
  expect(await page.locator('[data-testid="submit-button"]').isDisabled()).toBe(true)
})
```

### Test 14: Case-Sensitive Password Matching

```typescript
test('Password matching is case-sensitive', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'SecurePassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'securepassword123!')
  await page.blur('[data-testid="confirm-password-input"]')

  await expect(page.locator('[data-testid="confirm-password-error"]')).toContainText('do not match')
})
```

---

## Network Errors

### Test 15: API Timeout Handling

```typescript
test('Timeout error handled gracefully', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.route('**/api/auth/reset-password', route => {
    // Never resolve (simulates timeout)
  })

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'SecurePassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'SecurePassword123!')
  await page.click('[data-testid="submit-button"]')

  // Wait for timeout (10s)
  await page.waitForTimeout(11000)

  await expect(page.locator('[role="alert"]')).toContainText(/timeout|try again/i)
  await expect(page.locator('button:has-text("Try Again")')).toBeVisible()
})
```

### Test 16: Server Error (500)

```typescript
test('Server error handled with retry option', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.route('**/api/auth/reset-password', route => {
    route.fulfill({
      status: 500,
      body: JSON.stringify({ error: 'INTERNAL_SERVER_ERROR', message: 'Server error' })
    })
  })

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'SecurePassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'SecurePassword123!')
  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[role="alert"]')).toContainText(/error occurred/i)
  await expect(page.locator('button:has-text("Try Again")')).toBeVisible()
})
```

### Test 17: Offline Mode

```typescript
test('Offline state detected immediately', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'SecurePassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'SecurePassword123!')

  // Go offline
  await page.context().setOffline(true)

  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[role="alert"]')).toContainText(/offline|network/i)
})
```

---

## Security Edge Cases

### Test 18: XSS Prevention in Password Field

```typescript
test('Password field prevents XSS attacks', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  const xssPayload = '<script>alert("xss")</script>SecurePassword123!'
  await page.fill('[data-testid="new-password-input"]', xssPayload)
  await page.fill('[data-testid="confirm-password-input"]', xssPayload)

  // Verify script not executed
  page.on('dialog', () => {
    throw new Error('XSS alert should not fire')
  })

  await page.click('[data-testid="submit-button"]')
  await page.waitForTimeout(2000)

  // Password should be treated as plain text
  const passwordValue = await page.locator('[data-testid="new-password-input"]').inputValue()
  expect(passwordValue).toBe(xssPayload)
})
```

### Test 19: SQL Injection Prevention

```typescript
test('SQL injection attempts handled safely', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  const sqlPayload = "'; DROP TABLE users; --SecurePassword123!"
  await page.fill('[data-testid="new-password-input"]', sqlPayload)
  await page.fill('[data-testid="confirm-password-input"]', sqlPayload)
  await page.click('[data-testid="submit-button"]')

  // Should either reject or handle safely, but no server crash
  const hasError = await page.locator('[role="alert"]').count() > 0
  if (hasError) {
    // If rejected, error message should be visible
    await expect(page.locator('[role="alert"]')).toBeVisible()
  } else {
    // If accepted, should process safely
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
  }

  // Most importantly, no 500 error
  expect(await page.locator('text=500').count()).toBe(0)
})
```

### Test 20: Token Tampering Detection

```typescript
test('Tampered token detected and rejected', async ({ page }) => {
  const validToken = await generateValidResetToken('user@bloomly.io')
  
  // Tamper with token (change a character)
  const tamperedToken = validToken.slice(0, -1) + (validToken.slice(-1) === 'a' ? 'b' : 'a')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${tamperedToken}&type=recovery`)

  await expect(page.locator('[role="alert"]')).toContainText(/Invalid|expired/i)
  expect(await page.locator('[data-testid="new-password-input"]').count()).toBe(0)
})
```

---

## Browser Edge Cases

### Test 21: Browser Back Button After Submission

```typescript
test('Browser back button after submission shows error', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'SecurePassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'SecurePassword123!')
  await page.click('[data-testid="submit-button"]')

  await page.waitForURL('http://localhost:3060/dashboard')

  // Go back
  await page.goBack()

  // Should show "token already used" error
  await expect(page.locator('[role="alert"]')).toContainText(/already used|expired/i)
})
```

### Test 22: Page Refresh During Submission

```typescript
test('Page refresh during submission cancels request', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'SecurePassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'SecurePassword123!')

  // Start submission
  await page.click('[data-testid="submit-button"]')

  // Immediately refresh
  await page.reload()

  // Form should be reset, token still valid
  await expect(page.locator('[data-testid="new-password-input"]')).toBeVisible()
  expect(await page.locator('[data-testid="new-password-input"]').inputValue()).toBe('')
})
```

### Test 23: Multiple Browser Tabs with Same Token

```typescript
test('Token used in one tab invalidates others', async ({ context }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  // Open two tabs with same token
  const page1 = await context.newPage()
  const page2 = await context.newPage()

  await page1.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)
  await page2.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Use token in first tab
  await page1.fill('[data-testid="new-password-input"]', 'SecurePassword123!')
  await page1.fill('[data-testid="confirm-password-input"]', 'SecurePassword123!')
  await page1.click('[data-testid="submit-button"]')
  await page1.waitForURL('http://localhost:3060/dashboard')

  // Try to use in second tab
  await page2.fill('[data-testid="new-password-input"]', 'DifferentPassword123!')
  await page2.fill('[data-testid="confirm-password-input"]', 'DifferentPassword123!')
  await page2.click('[data-testid="submit-button"]')

  // Should fail with "token already used"
  await expect(page2.locator('[role="alert"]')).toContainText(/already used/i)
})
```

---

## Rate Limiting

### Test 24: Rate Limit on Failed Attempts

```typescript
test('Rate limit enforced after repeated failures', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Make 5 failed attempts with weak passwords
  for (let i = 0; i < 5; i++) {
    await page.fill('[data-testid="new-password-input"]', 'weak')
    await page.fill('[data-testid="confirm-password-input"]', 'weak')
    await page.click('[data-testid="submit-button"]')
    await page.waitForTimeout(500)
    await page.reload()
  }

  // 6th attempt should be rate limited
  await page.fill('[data-testid="new-password-input"]', 'SecurePassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'SecurePassword123!')
  await page.click('[data-testid="submit-button"]')

  await expect(page.locator('[role="alert"]')).toContainText(/too many attempts/i)
})
```

---

## Summary

**Total Edge Case Tests:** 24
- Token Validation: 5 tests
- Password Validation: 7 tests
- Password Confirmation: 2 tests
- Network Errors: 3 tests
- Security: 3 tests
- Browser Edge Cases: 3 tests
- Rate Limiting: 1 test

**Error Scenarios Covered:**
- ✅ Expired token (>1 hour old)
- ✅ Invalid token format
- ✅ Missing token/type parameters
- ✅ Token already used
- ✅ Password too short (<8 chars)
- ✅ Password too long (>72 chars)
- ✅ Missing uppercase/lowercase/number/special char
- ✅ Common weak passwords
- ✅ Passwords don't match
- ✅ Case-sensitive matching
- ✅ API timeout
- ✅ Server errors (500)
- ✅ Offline mode
- ✅ XSS prevention
- ✅ SQL injection prevention
- ✅ Token tampering
- ✅ Browser back button
- ✅ Page refresh during submission
- ✅ Multiple tabs with same token
- ✅ Rate limiting (5 attempts per IP per hour)

**User Experience:**
- Clear error messages for all scenarios
- "Request New Reset Link" button for token errors
- "Try Again" button for network errors
- "Sign In" link for token already used
- Inline validation for password requirements
- Real-time password matching feedback
