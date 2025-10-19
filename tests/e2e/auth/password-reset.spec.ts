/**
 * T058: Password reset E2E test
 * Tags: @critical
 * Covers: FR-005 (password reset flow), FR-009 (24-hour link expiration)
 */

import { test, expect } from '@playwright/test'

test.describe('Password Reset Flow @critical', () => {
  test.describe('Forgot Password Request', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/auth/forgot-password')
    })

    test('should display forgot password form', async ({ page }) => {
      // Verify page elements
      await expect(page.locator('h1, h2')).toContainText(/forgot.*password|reset.*password/i)
      await expect(page.locator('input[type="email"]')).toBeVisible()
      await expect(page.locator('button[type="submit"]')).toBeVisible()
      await expect(page.locator('text=/send reset link|reset password/i')).toBeVisible()
    })

    test('should send reset email for valid address', async ({ page }) => {
      await page.fill('input[type="email"]', 'test@example.com')
      await page.click('button[type="submit"]')

      // Should show success message
      await expect(page.locator('text=/email sent|check your email|reset link sent/i')).toBeVisible({
        timeout: 10000,
      })

      // Should show instructions
      await expect(page.locator('text=/follow.*link|click.*link|instructions sent/i')).toBeVisible()
    })

    test('should show same message for non-existent email (security)', async ({ page }) => {
      await page.fill('input[type="email"]', `nonexistent${Date.now()}@example.com`)
      await page.click('button[type="submit"]')

      // Should show same success message (don't reveal email exists/doesn't exist)
      await expect(page.locator('text=/email sent|check your email/i')).toBeVisible({
        timeout: 10000,
      })
    })

    test('should validate email format before submission', async ({ page }) => {
      await page.fill('input[type="email"]', 'invalid-email')
      await page.click('button[type="submit"]')

      // Should show validation error
      await expect(page.locator('text=/valid email/i')).toBeVisible()

      // Submit button should remain enabled for retry
      await expect(page.locator('button[type="submit"]')).toBeEnabled()
    })

    test('should disable submit button during request', async ({ page }) => {
      await page.fill('input[type="email"]', 'test@example.com')

      const submitButton = page.locator('button[type="submit"]')
      await submitButton.click()

      // Button should be disabled
      await expect(submitButton).toBeDisabled()
    })

    test('should allow navigation back to sign-in', async ({ page }) => {
      await page.click('text=/back to sign in|return to sign in/i')

      await expect(page).toHaveURL(/\/auth\/signin/)
    })

    test('should handle network errors gracefully', async ({ page }) => {
      await page.route('**/auth/**', route => route.abort('failed'))

      await page.fill('input[type="email"]', 'test@example.com')
      await page.click('button[type="submit"]')

      // Should show error message
      await expect(page.locator('text=/error|try again|failed/i')).toBeVisible({
        timeout: 10000,
      })
    })

    test('should rate limit reset requests', async ({ page }) => {
      // Send multiple requests rapidly
      for (let i = 0; i < 5; i++) {
        await page.fill('input[type="email"]', 'test@example.com')
        await page.click('button[type="submit"]')
        await page.waitForTimeout(100)
      }

      // Should show rate limit message
      await expect(page.locator('text=/too many.*requests|slow down|try again later/i')).toBeVisible({
        timeout: 15000,
      })
    })
  })
  test.describe('Reset Password with Token', () => {
    test('should display reset password form with valid token', async ({ page }) => {
      // Navigate with mock token
      await page.goto('/auth/reset-password?token=valid-mock-token')

      // Verify page elements
      await expect(page.locator('h1, h2')).toContainText(/reset.*password|new password/i)
      await expect(page.locator('input[name="password"]')).toBeVisible()
      await expect(page.locator('input[name="confirmPassword"]')).toBeVisible()
      await expect(page.locator('button[type="submit"]')).toBeVisible()
    })

    test('should successfully reset password with valid token and strong password', async ({ page }) => {
      await page.goto('/auth/reset-password?token=valid-mock-token')

      await page.fill('input[name="password"]', 'NewStrongPass123!')
      await page.fill('input[name="confirmPassword"]', 'NewStrongPass123!')
      await page.click('button[type="submit"]')

      // Should show success message
      await expect(page.locator('text=/password.*reset|password updated successfully/i')).toBeVisible({
        timeout: 10000,
      })

      // Should redirect to sign-in
      await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 15000 })

      // Should show message to sign in with new password
      await expect(page.locator('text=/sign in.*new password|use your new password/i')).toBeVisible()
    })

    test('should validate password strength requirements', async ({ page }) => {
      await page.goto('/auth/reset-password?token=valid-mock-token')

      // Test weak password
      await page.fill('input[name="password"]', 'weak')
      await page.fill('input[name="confirmPassword"]', 'weak')
      await page.click('button[type="submit"]')

      // Should show validation errors
      await expect(page.locator('text=/at least 8 characters/i')).toBeVisible()
    })

    test('should require password confirmation to match', async ({ page }) => {
      await page.goto('/auth/reset-password?token=valid-mock-token')

      await page.fill('input[name="password"]', 'NewStrongPass123!')
      await page.fill('input[name="confirmPassword"]', 'DifferentPassword456!')
      await page.click('button[type="submit"]')

      // Should show mismatch error
      await expect(page.locator('text=/passwords.*don\'t match|passwords must match/i')).toBeVisible()
    })

    test('should show password strength indicator', async ({ page }) => {
      await page.goto('/auth/reset-password?token=valid-mock-token')

      const passwordInput = page.locator('input[name="password"]')

      // Type weak password
      await passwordInput.fill('weak')
      await expect(page.locator('text=/password strength/i')).toBeVisible()
      await expect(page.locator('text=/weak/i')).toBeVisible()

      // Type strong password
      await passwordInput.fill('VeryStrongPass123!')
      await expect(page.locator('text=/strong/i')).toBeVisible()
    })

    test('should toggle password visibility', async ({ page }) => {
      await page.goto('/auth/reset-password?token=valid-mock-token')

      const passwordInput = page.locator('input[name="password"]')
      await passwordInput.fill('TestPassword123')

      // Initially should be hidden
      await expect(passwordInput).toHaveAttribute('type', 'password')

      // Click eye icon
      await page.click('button[type="button"]:near(input[name="password"])')
      await expect(passwordInput).toHaveAttribute('type', 'text')

      // Click again to hide
      await page.click('button[type="button"]:near(input[name="password"])')
      await expect(passwordInput).toHaveAttribute('type', 'password')
    })
  })
  test.describe('Token Expiration (FR-009)', () => {
    test('should reject expired token (24 hours)', async ({ page }) => {
      await page.goto('/auth/reset-password?token=expired-mock-token')

      await page.fill('input[name="password"]', 'NewStrongPass123!')
      await page.fill('input[name="confirmPassword"]', 'NewStrongPass123!')
      await page.click('button[type="submit"]')

      // Should show expiration error
      await expect(page.locator('text=/link.*expired|token.*expired|24 hours/i')).toBeVisible({
        timeout: 10000,
      })

      // Should offer to resend link
      await expect(page.locator('button:has-text("Resend Reset Link")')).toBeVisible()
    })

    test('should allow resending reset link after expiration', async ({ page }) => {
      await page.goto('/auth/reset-password?token=expired-mock-token')

      await page.fill('input[name="password"]', 'NewStrongPass123!')
      await page.fill('input[name="confirmPassword"]', 'NewStrongPass123!')
      await page.click('button[type="submit"]')

      // Wait for expiration error
      await expect(page.locator('text=/link.*expired/i')).toBeVisible({
        timeout: 10000,
      })

      // Click resend link
      await page.click('button:has-text("Resend Reset Link")')

      // Should redirect to forgot password page
      await expect(page).toHaveURL(/\/auth\/forgot-password/)

      // Email field should be pre-filled if possible
      const emailValue = await page.locator('input[type="email"]').inputValue()
      expect(emailValue).toBeTruthy()
    })

    test('should show expiration warning on page load for expired token', async ({ page }) => {
      await page.goto('/auth/reset-password?token=expired-mock-token')

      // Should show expiration notice immediately
      await expect(page.locator('text=/link.*expired|reset link is no longer valid/i')).toBeVisible({
        timeout: 5000,
      })

      // Form should be disabled
      await expect(page.locator('input[name="password"]')).toBeDisabled()
      await expect(page.locator('button[type="submit"]')).toBeDisabled()
    })

    test('should accept valid token within 24-hour window', async ({ page }) => {
      await page.goto('/auth/reset-password?token=valid-recent-token')

      // Should not show expiration warning
      await expect(page.locator('text=/link.*expired/i')).not.toBeVisible()

      // Form should be enabled
      await expect(page.locator('input[name="password"]')).toBeEnabled()
      await expect(page.locator('button[type="submit"]')).toBeEnabled()
    })
  })
  test.describe('Invalid Token Handling', () => {
    test('should reject invalid token format', async ({ page }) => {
      await page.goto('/auth/reset-password?token=invalid-format')

      // Should show invalid token error
      await expect(page.locator('text=/invalid.*link|link.*not valid/i')).toBeVisible({
        timeout: 10000,
      })

      // Should offer to request new link
      await expect(page.locator('button:has-text("Request New Link")')).toBeVisible()
    })

    test('should reject already-used token', async ({ page }) => {
      await page.goto('/auth/reset-password?token=already-used-token')

      await page.fill('input[name="password"]', 'NewStrongPass123!')
      await page.fill('input[name="confirmPassword"]', 'NewStrongPass123!')
      await page.click('button[type="submit"]')

      // Should show token already used error
      await expect(page.locator('text=/link.*already used|token.*already used/i')).toBeVisible({
        timeout: 10000,
      })
    })

    test('should handle missing token parameter', async ({ page }) => {
      await page.goto('/auth/reset-password')

      // Should show error or redirect
      await expect(page.locator('text=/no reset link|missing token/i')).toBeVisible({
        timeout: 10000,
      })

      // Should provide link to forgot password page
      await expect(page.locator('a[href="/auth/forgot-password"]')).toBeVisible()
    })
  })
  test.describe('Security Measures', () => {
    test('should invalidate all sessions after password reset', async ({ page, context }) => {
      // Sign in first
      await page.goto('/auth/signin')
      await page.fill('input[type="email"]', 'test@example.com')
      await page.fill('input[name="password"]', 'OldPassword123')
      await page.click('button[type="submit"]')

      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

      // Open new tab and reset password
      const newPage = await context.newPage()
      await newPage.goto('/auth/reset-password?token=valid-mock-token')
      await newPage.fill('input[name="password"]', 'NewPassword123!')
      await newPage.fill('input[name="confirmPassword"]', 'NewPassword123!')
      await newPage.click('button[type="submit"]')

      await expect(newPage).toHaveURL(/\/auth\/signin/, { timeout: 15000 })

      // Original session should be invalidated
      await page.reload()
      await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 10000 })

      await newPage.close()
    })

    test('should not expose password in URL or logs', async ({ page }) => {
      await page.goto('/auth/reset-password?token=valid-mock-token')

      await page.fill('input[name="password"]', 'SecretPassword123!')
      await page.fill('input[name="confirmPassword"]', 'SecretPassword123!')

      // Check URL doesn't contain password
      const url = page.url()
      expect(url).not.toContain('SecretPassword123!')

      await page.click('button[type="submit"]')

      // Check password not in URL after submission
      const finalUrl = page.url()
      expect(finalUrl).not.toContain('SecretPassword123!')
    })

    test('should enforce password complexity requirements', async ({ page }) => {
      await page.goto('/auth/reset-password?token=valid-mock-token')

      const weakPasswords = [
        { password: 'short', error: 'at least 8 characters' },
        { password: 'nouppercase123', error: 'uppercase letter' },
        { password: 'NOLOWERCASE123', error: 'lowercase letter' },
        { password: 'NoNumbers', error: 'number' },
      ]

      for (const { password, error } of weakPasswords) {
        await page.fill('input[name="password"]', password)
        await page.fill('input[name="confirmPassword"]', password)
        await page.click('button[type="submit"]')

        await expect(page.locator(`text=/${error}/i`)).toBeVisible()

        // Clear for next test
        await page.fill('input[name="password"]', '')
        await page.fill('input[name="confirmPassword"]', '')
      }
    })

    test('should prevent common password patterns', async ({ page }) => {
      await page.goto('/auth/reset-password?token=valid-mock-token')

      const commonPasswords = [
        'Password123',
        'Qwerty123',
        '12345678',
      ]

      for (const password of commonPasswords) {
        await page.fill('input[name="password"]', password)
        await page.fill('input[name="confirmPassword"]', password)
        await page.click('button[type="submit"]')

        // Should show warning about common password
        await expect(page.locator('text=/common password|too common|choose.*stronger/i')).toBeVisible()

        await page.fill('input[name="password"]', '')
        await page.fill('input[name="confirmPassword"]', '')
      }
    })

    test('should hash password before transmission', async ({ page }) => {
      const requests: any[] = []

      page.on('request', request => {
        if (request.url().includes('/auth')) {
          requests.push({
            url: request.url(),
            postData: request.postData(),
          })
        }
      })

      await page.goto('/auth/reset-password?token=valid-mock-token')
      await page.fill('input[name="password"]', 'PlaintextPassword123!')
      await page.fill('input[name="confirmPassword"]', 'PlaintextPassword123!')
      await page.click('button[type="submit"]')

      await page.waitForTimeout(2000)

      // Check that plaintext password is not in request
      const hasPlaintextPassword = requests.some(req =>
        req.postData?.includes('PlaintextPassword123!')
      )

      expect(hasPlaintextPassword).toBe(false)
    })
  })
  test.describe('User Experience', () => {
    test('should show loading state during password reset', async ({ page }) => {
      await page.goto('/auth/reset-password?token=valid-mock-token')

      await page.fill('input[name="password"]', 'NewStrongPass123!')
      await page.fill('input[name="confirmPassword"]', 'NewStrongPass123!')

      const submitButton = page.locator('button[type="submit"]')
      await submitButton.click()

      // Should show loading state
      await expect(submitButton).toBeDisabled()
      await expect(page.locator('text=/resetting|processing/i')).toBeVisible()
    })

    test('should provide clear success confirmation', async ({ page }) => {
      await page.goto('/auth/reset-password?token=valid-mock-token')

      await page.fill('input[name="password"]', 'NewStrongPass123!')
      await page.fill('input[name="confirmPassword"]', 'NewStrongPass123!')
      await page.click('button[type="submit"]')

      // Should show success message
      await expect(page.locator('text=/password.*reset successfully|your password has been updated/i')).toBeVisible({
        timeout: 10000,
      })

      // Should automatically redirect to sign-in
      await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 15000 })
    })

    test('should preserve form values on validation error', async ({ page }) => {
      await page.goto('/auth/reset-password?token=valid-mock-token')

      await page.fill('input[name="password"]', 'weak')
      await page.fill('input[name="confirmPassword"]', 'weak')
      await page.click('button[type="submit"]')

      // Wait for validation error
      await expect(page.locator('text=/at least 8 characters/i')).toBeVisible()

      // Password field should still have value
      await expect(page.locator('input[name="password"]')).toHaveValue('weak')
    })

    test('should have proper page title and SEO', async ({ page }) => {
      await page.goto('/auth/reset-password?token=valid-mock-token')

      // Check page title
      await expect(page).toHaveTitle(/reset.*password|new password/i)

      // Verify meta description
      const metaDescription = await page.locator('meta[name="description"]').getAttribute('content')
      expect(metaDescription).toBeTruthy()
    })
  })
})
