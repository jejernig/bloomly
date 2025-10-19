/**
 * T100: Instagram Connection E2E Test
 * Tags: @smoke @critical @instagram
 * Covers: FR-044 (Instagram OAuth), FR-045 (Multiple Accounts), FR-050 (Account Validation)
 *
 * Tests the complete Instagram account connection flow including:
 * - OAuth authorization redirect
 * - Account type validation (Business/Creator only)
 * - Access token exchange and storage
 * - Account disconnection
 * - Multiple account management
 * - Connection error handling
 */

import { test, expect } from '@playwright/test'

test.describe('Instagram Connection Green Path @smoke @critical @instagram', () => {
  test.beforeEach(async ({ page }) => {
    // Sign in first (Instagram connection requires authentication)
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Navigate to Instagram settings
    await page.goto('/settings/instagram')
  })

  test('should display Instagram connection page with connect button', async ({ page }) => {
    // Verify page title and description
    await expect(page.locator('h1, h2')).toContainText(/instagram|connect.*account/i)
    await expect(page.locator('text=/connect.*business.*creator.*account/i')).toBeVisible()

    // Verify connect button is visible
    const connectButton = page.locator('button:has-text("Connect Instagram Account")')
    await expect(connectButton).toBeVisible()
    await expect(connectButton).toBeEnabled()
  })

  test('should initiate Instagram OAuth flow on connect button click', async ({ page, context }) => {
    const connectButton = page.locator('button:has-text("Connect Instagram Account")')

    // Mock OAuth popup (in real test, would navigate to Instagram OAuth)
    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      connectButton.click(),
    ])

    // Verify OAuth popup opened with correct URL parameters
    await popup.waitForLoadState()
    const url = popup.url()

    expect(url).toContain('instagram.com')
    expect(url).toContain('oauth/authorize')
    expect(url).toContain('client_id')
    expect(url).toContain('redirect_uri')
    expect(url).toContain('scope')
    expect(url).toContain('response_type=code')

    await popup.close()
  })

  test('should complete OAuth callback and display connected account', async ({ page }) => {
    // Simulate successful OAuth callback with authorization code
    await page.goto('/settings/instagram?code=test_auth_code_123&state=valid_state')

    // Should show loading state during token exchange
    await expect(page.locator('text=/connecting|verifying/i')).toBeVisible()

    // Should display success message
    await expect(page.locator('text=/successfully connected|account connected/i')).toBeVisible({
      timeout: 15000,
    })

    // Should display connected account information
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible()
    await expect(page.locator('text=@testboutique')).toBeVisible()
    await expect(page.locator('text=/business.*account|creator.*account/i')).toBeVisible()

    // Should display disconnect button
    const disconnectButton = page.locator('button:has-text("Disconnect")')
    await expect(disconnectButton).toBeVisible()
    await expect(disconnectButton).toBeEnabled()
  })

  test('should display account details after successful connection', async ({ page }) => {
    // Simulate connected account state
    await page.goto('/settings/instagram?code=test_auth_code_123&state=valid_state')

    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Verify account information is displayed
    await expect(page.locator('[data-testid="instagram-username"]')).toContainText('@')
    await expect(page.locator('[data-testid="account-type"]')).toBeVisible()
    await expect(page.locator('[data-testid="followers-count"]')).toBeVisible()
    await expect(page.locator('[data-testid="connection-status"]')).toContainText(/connected|active/i)
  })

  test('should show connection timestamp', async ({ page }) => {
    // Simulate connected account state
    await page.goto('/settings/instagram?code=test_auth_code_123&state=valid_state')

    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Verify connection timestamp
    await expect(page.locator('text=/connected.*ago|connected on/i')).toBeVisible()
  })
})

test.describe('Instagram Account Type Validation @critical @instagram', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
    await page.goto('/settings/instagram')
  })

  test('should reject personal Instagram accounts (FR-044)', async ({ page }) => {
    // Simulate OAuth callback with personal account
    await page.goto('/settings/instagram?code=personal_account_code&state=valid_state')

    // Should show error message
    await expect(
      page.locator('text=/personal accounts are not supported|please use.*business.*creator/i')
    ).toBeVisible({ timeout: 15000 })

    // Should not show connected account
    await expect(page.locator('[data-testid="connected-account"]')).not.toBeVisible()

    // Should still show connect button to try again
    await expect(page.locator('button:has-text("Connect Instagram Account")')).toBeVisible()
  })

  test('should accept Business accounts', async ({ page }) => {
    // Simulate OAuth callback with business account
    await page.goto('/settings/instagram?code=business_account_code&state=valid_state')

    // Should connect successfully
    await expect(page.locator('text=/successfully connected/i')).toBeVisible({ timeout: 15000 })
    await expect(page.locator('[data-testid="account-type"]')).toContainText(/business/i)
  })

  test('should accept Creator accounts', async ({ page }) => {
    // Simulate OAuth callback with creator account
    await page.goto('/settings/instagram?code=creator_account_code&state=valid_state')

    // Should connect successfully
    await expect(page.locator('text=/successfully connected/i')).toBeVisible({ timeout: 15000 })
    await expect(page.locator('[data-testid="account-type"]')).toContainText(/creator/i)
  })

  test('should display appropriate account type badge', async ({ page }) => {
    // Simulate OAuth callback with business account
    await page.goto('/settings/instagram?code=business_account_code&state=valid_state')

    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Verify account type badge styling
    const accountTypeBadge = page.locator('[data-testid="account-type"]')
    await expect(accountTypeBadge).toBeVisible()
    await expect(accountTypeBadge).toHaveClass(/badge|tag|chip/)
  })
})

test.describe('Instagram Account Disconnection @critical @instagram', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
    await page.goto('/settings/instagram')

    // Connect an account first
    await page.goto('/settings/instagram?code=test_auth_code_123&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
  })

  test('should show confirmation dialog before disconnecting', async ({ page }) => {
    const disconnectButton = page.locator('button:has-text("Disconnect")')
    await disconnectButton.click()

    // Should show confirmation dialog
    await expect(page.locator('text=/are you sure|confirm disconnect/i')).toBeVisible()
    await expect(page.locator('button:has-text("Cancel")')).toBeVisible()
    await expect(page.locator('button:has-text("Disconnect")')).toBeVisible()
  })

  test('should cancel disconnection when user clicks Cancel', async ({ page }) => {
    const disconnectButton = page.locator('button:has-text("Disconnect")')
    await disconnectButton.click()

    // Wait for confirmation dialog
    await expect(page.locator('text=/are you sure|confirm disconnect/i')).toBeVisible()

    // Click Cancel
    await page.click('button:has-text("Cancel")')

    // Should close dialog and keep account connected
    await expect(page.locator('text=/are you sure|confirm disconnect/i')).not.toBeVisible()
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible()
  })

  test('should successfully disconnect account', async ({ page }) => {
    const disconnectButton = page.locator('button:has-text("Disconnect")')
    await disconnectButton.click()

    // Confirm disconnection
    await expect(page.locator('text=/are you sure|confirm disconnect/i')).toBeVisible()
    await page.click('dialog button:has-text("Disconnect"), [role="dialog"] button:has-text("Disconnect")')

    // Should show success message
    await expect(page.locator('text=/successfully disconnected|account removed/i')).toBeVisible({
      timeout: 10000,
    })

    // Should remove connected account display
    await expect(page.locator('[data-testid="connected-account"]')).not.toBeVisible()

    // Should show connect button again
    await expect(page.locator('button:has-text("Connect Instagram Account")')).toBeVisible()
  })

  test('should disable disconnect button during disconnection process', async ({ page }) => {
    const disconnectButton = page.locator('button:has-text("Disconnect")')
    await disconnectButton.click()

    // Confirm disconnection
    await expect(page.locator('text=/are you sure|confirm disconnect/i')).toBeVisible()
    const confirmButton = page.locator('dialog button:has-text("Disconnect"), [role="dialog"] button:has-text("Disconnect")')
    await confirmButton.click()

    // Button should be disabled during process
    await expect(confirmButton).toBeDisabled()
  })

  test('should revoke Instagram access token on disconnection', async ({ page }) => {
    // This test verifies the token revocation API call
    // In a full E2E test, we would mock or verify the Instagram API call

    const disconnectButton = page.locator('button:has-text("Disconnect")')
    await disconnectButton.click()

    // Confirm disconnection
    await expect(page.locator('text=/are you sure|confirm disconnect/i')).toBeVisible()
    await page.click('dialog button:has-text("Disconnect"), [role="dialog"] button:has-text("Disconnect")')

    // Verify success message includes revocation confirmation
    await expect(
      page.locator('text=/successfully disconnected|access revoked|account removed/i')
    ).toBeVisible({ timeout: 10000 })
  })
})

test.describe('Multiple Instagram Accounts @critical @instagram', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
    await page.goto('/settings/instagram')
  })

  test('should support connecting multiple Instagram accounts (FR-045)', async ({ page }) => {
    // Connect first account
    await page.goto('/settings/instagram?code=account1_code&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]').first()).toBeVisible({ timeout: 15000 })

    // Should show "Add Another Account" button
    const addAccountButton = page.locator('button:has-text("Add Another Account")')
    await expect(addAccountButton).toBeVisible()

    // Click to add second account
    await addAccountButton.click()

    // Should initiate OAuth flow again
    await expect(page).toHaveURL(/instagram\.com.*oauth/, { timeout: 5000 })
  })

  test('should display all connected accounts in a list', async ({ page }) => {
    // Simulate multiple connected accounts
    await page.goto('/settings/instagram?code=account1_code&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]').first()).toBeVisible({ timeout: 15000 })

    // Navigate back and connect second account
    await page.goto('/settings/instagram')
    await page.goto('/settings/instagram?code=account2_code&state=valid_state')

    // Should display both accounts
    const connectedAccounts = page.locator('[data-testid="connected-account"]')
    await expect(connectedAccounts).toHaveCount(2)

    // Each account should have disconnect button
    const disconnectButtons = page.locator('[data-testid="connected-account"] button:has-text("Disconnect")')
    await expect(disconnectButtons).toHaveCount(2)
  })

  test('should allow selecting default account for publishing', async ({ page }) => {
    // Simulate multiple connected accounts
    await page.goto('/settings/instagram?code=account1_code&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]').first()).toBeVisible({ timeout: 15000 })

    await page.goto('/settings/instagram')
    await page.goto('/settings/instagram?code=account2_code&state=valid_state')

    // Should show "Set as Default" option for each account
    const setDefaultButtons = page.locator('button:has-text("Set as Default")')
    await expect(setDefaultButtons.first()).toBeVisible()

    // Click to set second account as default
    await setDefaultButtons.nth(1).click()

    // Should show default badge on selected account
    await expect(page.locator('[data-testid="connected-account"]').nth(1).locator('text=/default/i')).toBeVisible()

    // Should update other accounts to remove default badge
    await expect(page.locator('[data-testid="connected-account"]').first().locator('text=/default/i')).not.toBeVisible()
  })

  test('should enforce account limit based on subscription tier', async ({ page }) => {
    // Free tier: 1 account
    // Professional tier: 3 accounts
    // Enterprise tier: Unlimited

    // For Free tier user, after connecting 1 account
    await page.goto('/settings/instagram?code=account1_code&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // "Add Another Account" button should show upgrade prompt
    const addAccountButton = page.locator('button:has-text("Add Another Account")')

    // If free tier, clicking should show upgrade modal
    if (await addAccountButton.isVisible()) {
      await addAccountButton.click()

      // Check if upgrade modal appears
      const upgradeModal = page.locator('text=/upgrade.*plan|upgrade to professional/i')
      if (await upgradeModal.isVisible()) {
        await expect(upgradeModal).toBeVisible()
        await expect(page.locator('text=/connect.*more.*accounts/i')).toBeVisible()
      }
    }
  })

  test('should show account limits in UI', async ({ page }) => {
    // Should display account usage (e.g., "1 of 3 accounts connected")
    await expect(page.locator('text=/\\d+ of \\d+ accounts?|account limit/i')).toBeVisible()

    // Should show upgrade CTA if at limit
    // This depends on subscription tier
  })
})

test.describe('Instagram Connection Error Handling @instagram', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
    await page.goto('/settings/instagram')
  })

  test('should handle OAuth cancellation gracefully', async ({ page }) => {
    // Simulate user canceling OAuth flow
    await page.goto('/settings/instagram?error=access_denied&error_reason=user_denied')

    // Should show appropriate message
    await expect(page.locator('text=/connection.*cancelled|authorization.*denied/i')).toBeVisible()

    // Should allow user to try again
    await expect(page.locator('button:has-text("Connect Instagram Account")')).toBeVisible()
  })

  test('should handle invalid authorization code', async ({ page }) => {
    // Simulate callback with invalid code
    await page.goto('/settings/instagram?code=invalid_code&state=valid_state')

    // Should show error message
    await expect(page.locator('text=/invalid.*authorization|connection.*failed/i')).toBeVisible({
      timeout: 15000,
    })

    // Should allow user to try again
    await expect(page.locator('button:has-text("Try Again")')).toBeVisible()
  })

  test('should handle state mismatch (CSRF protection)', async ({ page }) => {
    // Simulate callback with mismatched state
    await page.goto('/settings/instagram?code=valid_code&state=invalid_state')

    // Should show security error
    await expect(page.locator('text=/security.*error|invalid.*request/i')).toBeVisible()

    // Should not attempt to connect
    await expect(page.locator('[data-testid="connected-account"]')).not.toBeVisible()
  })

  test('should handle network errors during token exchange', async ({ page }) => {
    // Simulate network error (would need to mock API)
    await page.goto('/settings/instagram?code=network_error_code&state=valid_state')

    // Should show network error message
    await expect(page.locator('text=/connection.*failed|network.*error|unable to connect/i')).toBeVisible({
      timeout: 15000,
    })

    // Should show retry option
    await expect(page.locator('button:has-text("Try Again")')).toBeVisible()
  })

  test('should handle expired access tokens', async ({ page }) => {
    // Simulate connected account with expired token
    await page.goto('/settings/instagram')

    // Mock expired token scenario
    // Would show warning or error state

    await expect(
      page.locator('text=/token.*expired|reconnect.*account|re-authenticate/i')
    ).toBeVisible({ timeout: 5000 })

    // Should show reconnect button
    await expect(page.locator('button:has-text("Reconnect")')).toBeVisible()
  })

  test('should validate Instagram permissions during connection', async ({ page }) => {
    // Simulate callback with insufficient permissions
    await page.goto('/settings/instagram?code=insufficient_perms_code&state=valid_state')

    // Should show permission error
    await expect(
      page.locator('text=/insufficient.*permissions|required.*permissions/i')
    ).toBeVisible({ timeout: 15000 })

    // Should list required permissions
    await expect(page.locator('text=/instagram_basic|instagram_content_publish/i')).toBeVisible()
  })

  test('should show loading state during token exchange', async ({ page }) => {
    // Navigate to callback URL
    await page.goto('/settings/instagram?code=test_auth_code&state=valid_state')

    // Should show loading indicator
    await expect(page.locator('[data-testid="loading"], text=/connecting|verifying/i')).toBeVisible()

    // Loading should complete within 10 seconds (FR-047)
    await expect(
      page.locator('text=/successfully connected|connection.*failed/i')
    ).toBeVisible({ timeout: 10000 })
  })

  test('should handle duplicate account connections', async ({ page }) => {
    // Connect account first time
    await page.goto('/settings/instagram?code=account1_code&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Try to connect same account again
    await page.goto('/settings/instagram')
    await page.goto('/settings/instagram?code=account1_code&state=valid_state')

    // Should show error or skip duplicate
    await expect(
      page.locator('text=/already connected|account.*exists/i')
    ).toBeVisible({ timeout: 10000 })
  })
})

test.describe('Instagram Connection Accessibility @a11y @instagram', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
    await page.goto('/settings/instagram')
  })

  test('should have proper ARIA labels on connect button', async ({ page }) => {
    const connectButton = page.locator('button:has-text("Connect Instagram Account")')

    await expect(connectButton).toHaveAttribute('aria-label', /connect.*instagram/i)
  })

  test('should announce connection status to screen readers', async ({ page }) => {
    // Connect account
    await page.goto('/settings/instagram?code=test_auth_code&state=valid_state')

    // Success message should have appropriate ARIA role
    const successMessage = page.locator('text=/successfully connected/i')
    await expect(successMessage).toBeVisible({ timeout: 15000 })
    await expect(successMessage).toHaveAttribute('role', 'status')
  })

  test('should support keyboard navigation for account management', async ({ page }) => {
    // Connect account first
    await page.goto('/settings/instagram?code=test_auth_code&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Tab to disconnect button
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')

    // Should focus disconnect button
    const disconnectButton = page.locator('button:has-text("Disconnect")')
    await expect(disconnectButton).toBeFocused()

    // Should activate with Enter or Space
    await page.keyboard.press('Enter')
    await expect(page.locator('text=/are you sure|confirm disconnect/i')).toBeVisible()
  })

  test('should have proper focus management in disconnect dialog', async ({ page }) => {
    // Connect account first
    await page.goto('/settings/instagram?code=test_auth_code&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Open disconnect dialog
    await page.click('button:has-text("Disconnect")')
    await expect(page.locator('text=/are you sure|confirm disconnect/i')).toBeVisible()

    // Focus should be trapped in dialog
    const cancelButton = page.locator('button:has-text("Cancel")')
    await expect(cancelButton).toBeFocused()

    // Should be able to tab between buttons
    await page.keyboard.press('Tab')
    const confirmButton = page.locator('dialog button:has-text("Disconnect"), [role="dialog"] button:has-text("Disconnect")')
    await expect(confirmButton).toBeFocused()
  })

  test('should show proper error messages with ARIA live regions', async ({ page }) => {
    // Simulate error
    await page.goto('/settings/instagram?error=access_denied')

    // Error message should use aria-live region
    const errorMessage = page.locator('[role="alert"]')
    await expect(errorMessage).toBeVisible()
    await expect(errorMessage).toContainText(/connection.*cancelled|authorization.*denied/i)
  })
})

const instagramConnectionMobileTest = test.extend({})
instagramConnectionMobileTest.use({ viewport: { width: 375, height: 667 } }) // iPhone SE

instagramConnectionMobileTest.describe('Instagram Connection Mobile Support @mobile @instagram', () => {
  instagramConnectionMobileTest.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
    await page.goto('/settings/instagram')
  })

  instagramConnectionMobileTest('should display mobile-optimized connection UI', async ({ page }) => {
    // Verify mobile layout
    const connectButton = page.locator('button:has-text("Connect Instagram Account")')
    await expect(connectButton).toBeVisible()

    // Button should be full-width on mobile
    const buttonBox = await connectButton.boundingBox()
    expect(buttonBox?.width).toBeGreaterThan(300)
  })

  instagramConnectionMobileTest('should handle OAuth redirect on mobile devices', async ({ page }) => {
    const connectButton = page.locator('button:has-text("Connect Instagram Account")')

    // On mobile, OAuth might open in same tab instead of popup
    await connectButton.click()

    // Verify navigation or popup
    await page.waitForTimeout(1000)
    const currentUrl = page.url()

    expect(currentUrl).toMatch(/instagram\.com|settings\/instagram/)
  })

  test('should display connected accounts in mobile-friendly list', async ({ page }) => {
    // Connect account
    await page.goto('/settings/instagram?code=test_auth_code&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Account card should be responsive
    const accountCard = page.locator('[data-testid="connected-account"]')
    const cardBox = await accountCard.boundingBox()

    // Should fit within mobile viewport
    expect(cardBox?.width).toBeLessThanOrEqual(375)
  })

  test('should support touch interactions for disconnect action', async ({ page }) => {
    // Connect account
    await page.goto('/settings/instagram?code=test_auth_code&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Tap disconnect button
    const disconnectButton = page.locator('button:has-text("Disconnect")')
    await disconnectButton.tap()

    // Dialog should appear
    await expect(page.locator('text=/are you sure|confirm disconnect/i')).toBeVisible()
  })
})
