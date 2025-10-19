# Reset Password Page - Role-Based Access Control (RBAC) Test Cases

**Test Suite:** Reset Password RBAC
**Page:** `/auth/reset-password`
**Purpose:** Validate role-based access control and authorization

## Access Rules Summary

| Role | Page Access | Password Reset | Auto Sign-In | Redirect |
|------|-------------|----------------|--------------|----------|
| Unauthenticated (valid token) | ✅ Allowed | ✅ Allowed | ✅ Yes | Dashboard |
| Free (authenticated) | ❌ Denied | ❌ N/A | ❌ N/A | Dashboard |
| Professional (authenticated) | ❌ Denied | ❌ N/A | ❌ N/A | Dashboard |
| Enterprise (authenticated) | ❌ Denied | ❌ N/A | ❌ N/A | Dashboard |
| Admin (authenticated) | ❌ Denied | ❌ N/A | ❌ N/A | Dashboard |

---

## Authentication State Tests

### Test 1: Unauthenticated User with Valid Token Can Access

```typescript
test('Unauthenticated user with valid token can reset password', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  // Ensure no session exists
  await page.context().clearCookies()

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Page should load successfully
  await expect(page.locator('[data-testid="new-password-input"]')).toBeVisible()
  await expect(page.locator('[data-testid="confirm-password-input"]')).toBeVisible()
  await expect(page.locator('[data-testid="submit-button"]')).toBeVisible()

  // Form should be functional
  await page.fill('[data-testid="new-password-input"]', 'NewPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'NewPassword123!')
  await page.click('[data-testid="submit-button"]')

  await page.waitForURL('http://localhost:3060/dashboard')
  expect(page.url()).toBe('http://localhost:3060/dashboard')
})
```

### Test 2: Free User (Authenticated) Redirected to Dashboard

```typescript
test('Free user redirected to dashboard', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  const token = await generateValidResetToken('free-user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Should redirect to dashboard
  await page.waitForURL('http://localhost:3060/dashboard')
  expect(page.url()).toBe('http://localhost:3060/dashboard')

  // No form should be visible
  expect(await page.locator('[data-testid="new-password-input"]').count()).toBe(0)
})
```

### Test 3: Professional User (Authenticated) Redirected to Dashboard

```typescript
test('Professional user redirected to dashboard', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  const token = await generateValidResetToken('professional-user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Should redirect to dashboard
  await page.waitForURL('http://localhost:3060/dashboard')
  expect(page.url()).toBe('http://localhost:3060/dashboard')
})
```

### Test 4: Enterprise User (Authenticated) Redirected to Dashboard

```typescript
test('Enterprise user redirected to dashboard', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')

  const token = await generateValidResetToken('enterprise-user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Should redirect to dashboard
  await page.waitForURL('http://localhost:3060/dashboard')
  expect(page.url()).toBe('http://localhost:3060/dashboard')
})
```

### Test 5: Admin User (Authenticated) Redirected to Dashboard

```typescript
test('Admin user redirected to dashboard', async ({ page }) => {
  await signInAs(page, 'admin@bloomly.io')

  const token = await generateValidResetToken('admin@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Should redirect to dashboard
  await page.waitForURL('http://localhost:3060/dashboard')
  expect(page.url()).toBe('http://localhost:3060/dashboard')
})
```

---

## Account Status Tests

### Test 6: Active Account Password Reset Successful

```typescript
test('Active account can reset password', async ({ page }) => {
  const token = await generateValidResetToken('active-user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'NewPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'NewPassword123!')
  await page.click('[data-testid="submit-button"]')

  await page.waitForURL('http://localhost:3060/dashboard')
  await expect(page.locator('[role="alert"]')).toContainText('Password reset successfully')
})
```

### Test 7: Suspended Account Can Reset Password

```typescript
test('Suspended account can still reset password', async ({ page }) => {
  const token = await generateValidResetToken('suspended-user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Form should be accessible (to regain access)
  await expect(page.locator('[data-testid="new-password-input"]')).toBeVisible()

  await page.fill('[data-testid="new-password-input"]', 'NewPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'NewPassword123!')
  await page.click('[data-testid="submit-button"]')

  // Password reset successful, but redirected to account-suspended page
  await page.waitForURL(/\/(account-suspended|dashboard)/)
  
  // Verify password was actually changed
  const { data, error } = await supabase.auth.signInWithPassword({
    email: 'suspended-user@bloomly.io',
    password: 'NewPassword123!'
  })

  expect(error).toBeNull()
  expect(data.user).toBeDefined()
})
```

### Test 8: Deleted Account Token Invalid

```typescript
test('Deleted account token is invalid', async ({ page }) => {
  const token = await generateValidResetToken('deleted-user@bloomly.io')

  // Simulate account deletion
  await supabase.auth.admin.deleteUser('deleted-user-id')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Should show invalid token error
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Invalid or expired reset token')

  // Form should be hidden
  expect(await page.locator('[data-testid="new-password-input"]').count()).toBe(0)
})
```

### Test 9: Unverified Email Can Reset Password

```typescript
test('Unverified email can still reset password', async ({ page }) => {
  const token = await generateValidResetToken('unverified@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Form should be accessible
  await expect(page.locator('[data-testid="new-password-input"]')).toBeVisible()

  await page.fill('[data-testid="new-password-input"]', 'NewPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'NewPassword123!')
  await page.click('[data-testid="submit-button"]')

  await page.waitForURL('http://localhost:3060/dashboard')
  await expect(page.locator('[role="alert"]')).toContainText('Password reset successfully')
})
```

---

## Subscription Tier Tests

### Test 10: All Tiers Have Equal Password Reset Capabilities

```typescript
test('Password reset available to all subscription tiers', async ({ page }) => {
  const tiers = [
    { email: 'free-user@bloomly.io', tier: 'Free' },
    { email: 'professional-user@bloomly.io', tier: 'Professional' },
    { email: 'enterprise-user@bloomly.io', tier: 'Enterprise' }
  ]

  for (const { email, tier } of tiers) {
    const token = await generateValidResetToken(email)

    await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

    // All tiers should see the same form
    await expect(page.locator('[data-testid="new-password-input"]')).toBeVisible()
    await expect(page.locator('[data-testid="confirm-password-input"]')).toBeVisible()
    await expect(page.locator('[data-testid="submit-button"]')).toBeVisible()

    // No tier-based restrictions or warnings
    expect(await page.locator('text=/upgrade|tier|limit/i').count()).toBe(0)
  }
})
```

### Test 11: No Tier-Based Restrictions on Password Requirements

```typescript
test('Password requirements same across all tiers', async ({ page }) => {
  const tiers = ['free-user@bloomly.io', 'professional-user@bloomly.io', 'enterprise-user@bloomly.io']

  for (const email of tiers) {
    const token = await generateValidResetToken(email)

    await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

    // Try weak password
    await page.fill('[data-testid="new-password-input"]', 'weak')
    await page.fill('[data-testid="confirm-password-input"]', 'weak')
    await page.click('[data-testid="submit-button"]')

    // Should show same validation error for all tiers
    await expect(page.locator('[data-testid="password-error"]')).toBeVisible()
    await expect(page.locator('[data-testid="password-error"]')).toContainText('at least 8 characters')
  }
})
```

### Test 12: Token Validation Same Across All Tiers

```typescript
test('Token validation consistent across all tiers', async ({ page }) => {
  const tiers = ['free-user@bloomly.io', 'professional-user@bloomly.io', 'enterprise-user@bloomly.io']

  for (const email of tiers) {
    // Use expired token
    const expiredToken = await generateExpiredToken(email, -2 * 60 * 60 * 1000)

    await page.goto(`http://localhost:3060/auth/reset-password?token=${expiredToken}&type=recovery`)

    // All tiers should see same error
    await expect(page.locator('[role="alert"]')).toBeVisible()
    await expect(page.locator('[role="alert"]')).toContainText('Reset link expired')
  }
})
```

---

## Token Access Control Tests

### Test 13: User Can Only Use Token for Their Own Account

```typescript
test('User cannot use token for different account', async ({ page }) => {
  const tokenForUserA = await generateValidResetToken('user-a@bloomly.io')

  // Try to use tokenForUserA while signed in as user-b
  await signInAs(page, 'user-b@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${tokenForUserA}&type=recovery`)

  // Should redirect to dashboard (authenticated users can't access reset page)
  await page.waitForURL('http://localhost:3060/dashboard')
  expect(page.url()).toBe('http://localhost:3060/dashboard')
})
```

### Test 14: Token Email Must Match Account Email

```typescript
test('Token email must match account email', async () => {
  const tokenForUserA = await generateValidResetToken('user-a@bloomly.io')

  // Try to reset password for user-b using tokenForUserA
  const response = await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: tokenForUserA,
      password: 'NewPassword123!',
      confirmPassword: 'NewPassword123!',
      email: 'user-b@bloomly.io' // Mismatch
    })
  })

  expect(response.status).toBe(401)
  const data = await response.json()
  expect(data.error).toContain('Invalid token')
})
```

### Test 15: Cross-Account Token Usage Blocked

```typescript
test('Cross-account token usage prevented', async ({ page }) => {
  const tokenForUserA = await generateValidResetToken('user-a@bloomly.io')

  // Sign out any existing session
  await page.context().clearCookies()

  await page.goto(`http://localhost:3060/auth/reset-password?token=${tokenForUserA}&type=recovery`)

  // Try to manipulate token in browser console
  await page.evaluate(() => {
    // Attempt to modify token data
    localStorage.setItem('reset-email', 'malicious@bloomly.io')
  })

  await page.fill('[data-testid="new-password-input"]', 'NewPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'NewPassword123!')
  await page.click('[data-testid="submit-button"]')

  // Should fail with invalid token error
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Invalid token')
})
```

---

## API Authorization Tests

### Test 16: Reset Password API Requires Valid Token

```typescript
test('Reset password API requires valid token', async () => {
  const response = await fetch('http://localhost:3060/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: 'invalid-token',
      password: 'NewPassword123!',
      confirmPassword: 'NewPassword123!'
    })
  })

  expect(response.status).toBe(401)
  const data = await response.json()
  expect(data.error).toContain('Invalid or expired reset token')
})
```

### Test 17: Token Authorization Independent of Session Status

```typescript
test('Valid token works even without active session', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  // Clear all cookies to ensure no session
  await page.context().clearCookies()

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'NewPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'NewPassword123!')
  await page.click('[data-testid="submit-button"]')

  // Should succeed and auto sign-in
  await page.waitForURL('http://localhost:3060/dashboard')
  await expect(page.locator('[role="alert"]')).toContainText('Password reset successfully')

  // Verify session was created
  const cookies = await page.context().cookies()
  const sessionCookie = cookies.find(c => c.name.includes('auth-token'))
  expect(sessionCookie).toBeDefined()
})
```

### Test 18: Expired Session but Valid Token Allows Reset

```typescript
test('Valid token works with expired session', async ({ page }) => {
  // Sign in and let session expire
  await signInAs(page, 'user@bloomly.io')
  
  // Manually expire session cookie
  await page.context().clearCookies()

  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Form should be accessible
  await expect(page.locator('[data-testid="new-password-input"]')).toBeVisible()

  await page.fill('[data-testid="new-password-input"]', 'NewPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'NewPassword123!')
  await page.click('[data-testid="submit-button"]')

  // Should succeed
  await page.waitForURL('http://localhost:3060/dashboard')
  await expect(page.locator('[role="alert"]')).toContainText('Password reset successfully')
})
```

---

## Session Management Tests

### Test 19: Password Reset Invalidates All Existing Sessions

```typescript
test('Password reset logs out all other sessions', async ({ page, browser }) => {
  // Create two browser contexts (two sessions)
  const context1 = await browser.newContext()
  const page1 = await context1.newPage()
  
  const context2 = await browser.newContext()
  const page2 = await context2.newPage()

  // Sign in on both sessions
  await signInAs(page1, 'user@bloomly.io')
  await signInAs(page2, 'user@bloomly.io')

  // Both should be on dashboard
  await page1.goto('http://localhost:3060/dashboard')
  await page2.goto('http://localhost:3060/dashboard')

  // Reset password in first session
  await page1.goto('http://localhost:3060/auth/forgot-password')
  await page1.fill('[data-testid="email-input"]', 'user@bloomly.io')
  await page1.click('[data-testid="submit-button"]')

  const token = await getResetTokenFromEmail('user@bloomly.io')

  // Sign out first session
  await context1.clearCookies()
  
  await page1.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)
  await page1.fill('[data-testid="new-password-input"]', 'NewPassword123!')
  await page1.fill('[data-testid="confirm-password-input"]', 'NewPassword123!')
  await page1.click('[data-testid="submit-button"]')

  await page1.waitForURL('http://localhost:3060/dashboard')

  // Second session should be logged out
  await page2.reload()
  await page2.waitForURL(/\/auth\/signin/)
  expect(page2.url()).toContain('/auth/signin')
})
```

### Test 20: Auto Sign-In After Reset Creates New Session

```typescript
test('Auto sign-in after reset creates new session', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'NewPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'NewPassword123!')
  await page.click('[data-testid="submit-button"]')

  await page.waitForURL('http://localhost:3060/dashboard')

  // Verify new session created
  const cookies = await page.context().cookies()
  const sessionCookie = cookies.find(c => c.name.includes('auth-token'))

  expect(sessionCookie).toBeDefined()
  expect(sessionCookie.httpOnly).toBe(true)
  expect(sessionCookie.secure).toBe(true)
  expect(sessionCookie.sameSite).toBe('Lax')

  // Verify user is authenticated
  await page.goto('http://localhost:3060/settings')
  await expect(page.locator('[data-testid="user-email"]')).toContainText('user@bloomly.io')
})
```

---

## Summary

**Total RBAC Tests:** 20

**Test Categories:**
- ✅ Authentication State: 5 tests
- ✅ Account Status: 4 tests
- ✅ Subscription Tier: 3 tests
- ✅ Token Access Control: 3 tests
- ✅ API Authorization: 3 tests
- ✅ Session Management: 2 tests

**Access Control Rules:**
- Unauthenticated users with valid tokens: Full access
- All authenticated users: Redirected to dashboard
- All subscription tiers: Equal password reset capabilities
- Account status: Suspended accounts can reset (to regain access)
- Token security: Cross-account usage prevented
- Session management: All sessions invalidated after reset

**Key RBAC Findings:**
- Password reset is intentionally available to unauthenticated users only
- Authenticated users are redirected (must sign out to reset password)
- No tier-based restrictions or premium features
- Token authorization is independent of session status
- Account suspension does not block password reset (recovery mechanism)
