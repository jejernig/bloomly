# Reset Password Page - Green Path Test Cases

**Test Suite:** Reset Password Happy Path
**Page:** `/auth/reset-password`
**Purpose:** Validate successful password reset flows and core functionality

## Core Password Reset Flow

### Test 1: Successful Password Reset

```typescript
test('User can successfully reset password with valid token', async ({ page }) => {
  // Generate valid reset token
  const { data: { user } } = await supabase.auth.resetPasswordForEmail('user@bloomly.io')
  const resetToken = extractTokenFromEmail() // Helper to get token from test inbox

  // Navigate to reset password page
  await page.goto(`http://localhost:3060/auth/reset-password?token=${resetToken}&type=recovery`)

  // Fill in new password
  await page.fill('[data-testid="new-password-input"]', 'NewSecurePassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'NewSecurePassword123!')

  // Submit form
  await page.click('[data-testid="submit-button"]')

  // Verify success message
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
  await expect(page.locator('[data-testid="success-message"]')).toContainText('Password reset successfully')

  // Verify auto sign-in and redirect
  await page.waitForURL('http://localhost:3060/dashboard', { timeout: 5000 })
  expect(page.url()).toBe('http://localhost:3060/dashboard')
})
```

### Test 2: Token Auto-Validation on Page Load

```typescript
test('Token automatically validated on page load', async ({ page }) => {
  const resetToken = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${resetToken}&type=recovery`)

  // Page should load without error
  await expect(page.locator('[data-testid="new-password-input"]')).toBeVisible()
  await expect(page.locator('[data-testid="page-title"]')).toContainText('Reset Password')

  // No error messages should be visible
  expect(await page.locator('[role="alert"]').count()).toBe(0)
})
```

---

## Form Interaction

### Test 3: Password Input Auto-Focus

```typescript
test('New password input receives auto-focus on load', async ({ page }) => {
  const resetToken = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${resetToken}&type=recovery`)

  // Verify auto-focus
  const focusedElement = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
  expect(focusedElement).toBe('new-password-input')
})
```

### Test 4: Password Strength Indicator Updates

```typescript
test('Password strength indicator updates in real-time', async ({ page }) => {
  const resetToken = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${resetToken}&type=recovery`)

  const passwordInput = page.locator('[data-testid="new-password-input"]')
  const strengthIndicator = page.locator('[data-testid="password-strength"]')

  // Type weak password
  await passwordInput.fill('Pass1!')
  await expect(strengthIndicator).toContainText('Weak')
  await expect(strengthIndicator).toHaveCSS('color', /rgb\(220, 38, 38\)/) // Red

  // Type fair password
  await passwordInput.fill('Password1!')
  await expect(strengthIndicator).toContainText('Fair')
  await expect(strengthIndicator).toHaveCSS('color', /rgb\(249, 115, 22\)/) // Orange

  // Type good password
  await passwordInput.fill('GoodPassword1!')
  await expect(strengthIndicator).toContainText('Good')
  await expect(strengthIndicator).toHaveCSS('color', /rgb\(234, 179, 8\)/) // Yellow

  // Type strong password
  await passwordInput.fill('VeryStrongPassword123!')
  await expect(strengthIndicator).toContainText('Strong')
  await expect(strengthIndicator).toHaveCSS('color', /rgb\(22, 163, 74\)/) // Green
})
```

### Test 5: Password Visibility Toggle

```typescript
test('User can toggle password visibility', async ({ page }) => {
  const resetToken = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${resetToken}&type=recovery`)

  const passwordInput = page.locator('[data-testid="new-password-input"]')
  const toggleButton = page.locator('[data-testid="toggle-password-visibility"]')

  await passwordInput.fill('SecurePassword123!')

  // Initially password type
  expect(await passwordInput.getAttribute('type')).toBe('password')

  // Click toggle to show
  await toggleButton.click()
  expect(await passwordInput.getAttribute('type')).toBe('text')

  // Click toggle to hide
  await toggleButton.click()
  expect(await passwordInput.getAttribute('type')).toBe('password')
})
```

### Test 6: Submit Button State Management

```typescript
test('Submit button disabled until form valid', async ({ page }) => {
  const resetToken = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${resetToken}&type=recovery`)

  const submitButton = page.locator('[data-testid="submit-button"]')

  // Initially disabled
  expect(await submitButton.isDisabled()).toBe(true)

  // Fill only new password
  await page.fill('[data-testid="new-password-input"]', 'SecurePassword123!')
  expect(await submitButton.isDisabled()).toBe(true)

  // Fill matching confirmation
  await page.fill('[data-testid="confirm-password-input"]', 'SecurePassword123!')
  
  // Now enabled
  expect(await submitButton.isDisabled()).toBe(false)
})
```

---

## Password Requirements Validation

### Test 7: All Password Requirements Met

```typescript
test('Strong password meets all requirements', async ({ page }) => {
  const resetToken = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${resetToken}&type=recovery`)

  const strongPassword = 'MySecurePassword123!'

  await page.fill('[data-testid="new-password-input"]', strongPassword)
  await page.fill('[data-testid="confirm-password-input"]', strongPassword)

  // All requirement checkmarks should be visible
  await expect(page.locator('[data-testid="requirement-length"]')).toHaveClass(/text-green/)
  await expect(page.locator('[data-testid="requirement-uppercase"]')).toHaveClass(/text-green/)
  await expect(page.locator('[data-testid="requirement-lowercase"]')).toHaveClass(/text-green/)
  await expect(page.locator('[data-testid="requirement-number"]')).toHaveClass(/text-green/)
  await expect(page.locator('[data-testid="requirement-special"]')).toHaveClass(/text-green/)

  // Submit button enabled
  expect(await page.locator('[data-testid="submit-button"]').isDisabled()).toBe(false)
})
```

---

## Success Flow

### Test 8: Success Message Displayed

```typescript
test('Success message displayed after password reset', async ({ page }) => {
  const resetToken = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${resetToken}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'NewPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'NewPassword123!')
  await page.click('[data-testid="submit-button"]')

  const successMessage = page.locator('[data-testid="success-message"]')
  await expect(successMessage).toBeVisible()
  await expect(successMessage).toContainText('Password reset successfully')
  await expect(successMessage).toHaveAttribute('role', 'status')
})
```

### Test 9: Auto Sign-In After Reset

```typescript
test('User automatically signed in after password reset', async ({ page }) => {
  const testEmail = 'auto-signin-test@bloomly.io'
  const resetToken = await generateValidResetToken(testEmail)

  await page.goto(`http://localhost:3060/auth/reset-password?token=${resetToken}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'NewPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'NewPassword123!')
  await page.click('[data-testid="submit-button"]')

  // Wait for auto sign-in
  await page.waitForURL('http://localhost:3060/dashboard', { timeout: 5000 })

  // Verify user is authenticated
  const userEmail = await page.locator('[data-testid="user-email"]').textContent()
  expect(userEmail).toBe(testEmail)
})
```

### Test 10: Redirect to Dashboard

```typescript
test('User redirected to dashboard after successful reset', async ({ page }) => {
  const resetToken = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${resetToken}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'NewPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'NewPassword123!')
  await page.click('[data-testid="submit-button"]')

  // Verify redirect
  await page.waitForURL('http://localhost:3060/dashboard', { timeout: 5000 })
  expect(page.url()).toBe('http://localhost:3060/dashboard')

  // Verify dashboard elements visible
  await expect(page.locator('[data-testid="dashboard-overview"]')).toBeVisible()
})
```

---

## Keyboard Navigation

### Test 11: Tab Through Form Fields

```typescript
test('User can tab through form fields', async ({ page }) => {
  const resetToken = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${resetToken}&type=recovery`)

  // Tab to confirm password
  await page.keyboard.press('Tab')
  let focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
  expect(focused).toBe('confirm-password-input')

  // Tab to toggle visibility (new password)
  await page.keyboard.press('Tab')
  focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
  expect(focused).toContain('toggle-password')

  // Tab to submit button
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab') // Skip confirm toggle
  focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
  expect(focused).toBe('submit-button')
})
```

### Test 12: Enter Key Submits Form

```typescript
test('Enter key submits form when valid', async ({ page }) => {
  const resetToken = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${resetToken}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'SecurePassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'SecurePassword123!')

  // Press Enter
  await page.keyboard.press('Enter')

  // Should submit form
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
})
```

---

## Loading States

### Test 13: Submit Button Shows Loading State

```typescript
test('Submit button shows loading state during submission', async ({ page }) => {
  const resetToken = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${resetToken}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'SecurePassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'SecurePassword123!')

  const submitButton = page.locator('[data-testid="submit-button"]')

  // Initial state
  expect(await submitButton.textContent()).toBe('Reset Password')

  // Click and immediately check loading state
  await submitButton.click()
  
  // Should show loading text
  await expect(submitButton).toContainText('Resetting')
  
  // Should be disabled during submission
  expect(await submitButton.isDisabled()).toBe(true)
})
```

---

## Password Confirmation Matching

### Test 14: Matching Passwords Accepted

```typescript
test('Matching passwords pass validation', async ({ page }) => {
  const resetToken = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${resetToken}&type=recovery`)

  const matchingPassword = 'MatchingPassword123!'

  await page.fill('[data-testid="new-password-input"]', matchingPassword)
  await page.fill('[data-testid="confirm-password-input"]', matchingPassword)
  await page.blur('[data-testid="confirm-password-input"]')

  // No error message
  expect(await page.locator('[data-testid="confirm-password-error"]').count()).toBe(0)

  // Submit button enabled
  expect(await page.locator('[data-testid="submit-button"]').isDisabled()).toBe(false)
})
```

---

## API Integration

### Test 15: Password Reset API Called

```typescript
test('Password reset API called with correct payload', async ({ page }) => {
  const resetToken = await generateValidResetToken('user@bloomly.io')

  await page.goto(`http://localhost:3060/auth/reset-password?token=${resetToken}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'NewPassword123!')
  await page.fill('[data-testid="confirm-password-input"]', 'NewPassword123!')

  const [response] = await Promise.all([
    page.waitForResponse(res => res.url().includes('/api/auth/reset-password')),
    page.click('[data-testid="submit-button"]')
  ])

  expect(response.status()).toBe(200)

  const requestBody = await response.request().postDataJSON()
  expect(requestBody.token).toBe(resetToken)
  expect(requestBody.password).toBe('NewPassword123!')
  expect(requestBody.confirmPassword).toBe('NewPassword123!')
})
```

---

## Summary

**Total Green Path Tests:** 15
- Core Flow: 2 tests
- Form Interaction: 4 tests
- Password Requirements: 1 test
- Success Flow: 3 tests
- Keyboard Navigation: 2 tests
- Loading States: 1 test
- Password Matching: 1 test
- API Integration: 1 test

**Happy Path Coverage:**
- ✅ Valid token validation
- ✅ Form input and validation
- ✅ Password strength indicator
- ✅ Password visibility toggle
- ✅ Submit button state management
- ✅ Success message display
- ✅ Auto sign-in after reset
- ✅ Redirect to dashboard
- ✅ Keyboard navigation
- ✅ Loading states
- ✅ API integration

**User Journey:**
```
Valid Token → Enter Password → Real-Time Validation → 
Submit → Success Message → Auto Sign-In → Dashboard
```

**Performance Expectations:**
- Page load: <1.5s
- Token validation: <500ms
- Password reset: <2s
- Auto sign-in: <1s
- Redirect: <500ms
