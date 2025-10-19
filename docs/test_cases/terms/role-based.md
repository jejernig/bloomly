# Terms of Service Page - Role-Based Access Control Test Cases

**Test Suite:** Terms of Service RBAC
**Page:** `/terms`
**Purpose:** Validate access control and role-specific behavior

## Authentication States

### Test 1: Unauthenticated User Access

```typescript
test('Unauthenticated users can view terms', async ({ page }) => {
  await page.context().clearCookies()
  await page.goto('http://localhost:3060/terms')

  // Page loads successfully
  await expect(page.locator('h1')).toContainText('Terms of Service')

  // All sections visible
  await expect(page.locator('#introduction')).toBeVisible()
  await expect(page.locator('#account-terms')).toBeVisible()

  // No authentication required message
  await expect(page.locator('[data-testid="auth-required-banner"]')).not.toBeVisible()
})
```

### Test 2: Authenticated User Access

```typescript
test('Authenticated users can view terms', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/terms')

  // Page loads successfully
  await expect(page.locator('h1')).toContainText('Terms of Service')

  // User-specific features available
  await expect(page.locator('[data-testid="user-avatar"]')).toBeVisible()
})
```

### Test 3: Suspended User Access

```typescript
test('Suspended users can still view terms', async ({ page }) => {
  await signInAs(page, 'suspended-user@bloomly.io')
  await page.goto('http://localhost:3060/terms')

  // Terms accessible (legal requirement)
  await expect(page.locator('h1')).toContainText('Terms of Service')

  // Notice banner may be shown
  await expect(page.locator('[data-testid="account-suspended-notice"]')).toBeVisible()

  // Content still readable
  await expect(page.locator('#introduction')).toBeVisible()
})
```

---

## Tier-Based Features

### Test 4: Free Tier User

```typescript
test('Free tier users have full terms access', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/terms')

  // All sections accessible
  await expect(page.locator('#subscription-billing')).toBeVisible()

  // Verify user tier displayed in header
  await expect(page.locator('[data-testid="user-tier"]')).toContainText('Free')
})
```

### Test 5: Professional Tier User

```typescript
test('Professional tier users have full terms access', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/terms')

  // All sections accessible
  await expect(page.locator('#subscription-billing')).toBeVisible()

  // No additional features (terms are public)
  await expect(page.locator('[data-testid="user-tier"]')).toContainText('Professional')
})
```

### Test 6: Enterprise Tier User

```typescript
test('Enterprise tier users have full terms access', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  await page.goto('http://localhost:3060/terms')

  // All sections accessible
  await expect(page.locator('#subscription-billing')).toBeVisible()

  // Enterprise-specific sections visible
  await expect(page.locator('#enterprise-terms')).toBeVisible()
})
```

---

## Terms Acceptance Tracking

### Test 7: New User Must Accept Terms

```typescript
test('New users shown acceptance prompt', async ({ page }) => {
  await signInAs(page, 'new-user-no-acceptance@bloomly.io')
  await page.goto('http://localhost:3060/dashboard')

  // Redirected to terms acceptance
  await page.waitForURL(/\/terms\?accept=required/)

  // Acceptance banner displayed
  await expect(page.locator('[data-testid="acceptance-banner"]')).toBeVisible()
  await expect(page.locator('[data-testid="acceptance-banner"]')).toContainText('You must accept')

  // Accept button enabled
  await expect(page.locator('[data-testid="accept-terms-button"]')).toBeEnabled()
})
```

### Test 8: User Accepts Terms

```typescript
test('User acceptance recorded and redirected', async ({ page }) => {
  await signInAs(page, 'new-user-no-acceptance@bloomly.io')
  await page.goto('http://localhost:3060/terms?accept=required')

  // Scroll to bottom (requirement for acceptance)
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))

  await page.waitForTimeout(1000)

  // Accept button enabled after scrolling
  await expect(page.locator('[data-testid="accept-terms-button"]')).toBeEnabled()

  // Click accept
  await page.click('[data-testid="accept-terms-button"]')

  // Redirected to dashboard
  await page.waitForURL('http://localhost:3060/dashboard')

  // Acceptance banner no longer shown
  await page.goto('http://localhost:3060/terms')
  await expect(page.locator('[data-testid="acceptance-banner"]')).not.toBeVisible()
})
```

### Test 9: User Declines Terms

```typescript
test('User declining terms cannot proceed', async ({ page }) => {
  await signInAs(page, 'new-user-no-acceptance@bloomly.io')
  await page.goto('http://localhost:3060/terms?accept=required')

  // Click decline button
  await page.click('[data-testid="decline-terms-button"]')

  // Modal confirmation
  await expect(page.locator('[data-testid="decline-modal"]')).toBeVisible()
  await expect(page.locator('[data-testid="decline-modal"]')).toContainText('Cannot use Bloomly')

  // Confirm decline
  await page.click('[data-testid="confirm-decline-button"]')

  // Logged out
  await page.waitForURL(/\/auth\/signin/)
  await expect(page.locator('[role="alert"]')).toContainText('must accept Terms of Service')
})
```

### Test 10: Terms Update Acceptance

```typescript
test('Updated terms require re-acceptance', async ({ page }) => {
  await signInAs(page, 'user-with-old-acceptance@bloomly.io')
  await page.goto('http://localhost:3060/dashboard')

  // Banner shows terms updated
  await expect(page.locator('[data-testid="terms-update-banner"]')).toBeVisible()
  await expect(page.locator('[data-testid="terms-update-banner"]')).toContainText('Terms of Service have been updated')

  // Click review
  await page.click('[data-testid="review-terms-button"]')

  await page.waitForURL(/\/terms\?accept=updated/)

  // Changes highlighted
  await expect(page.locator('[data-testid="changes-highlighted"]')).toBeVisible()

  // Accept new terms
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(1000)

  await page.click('[data-testid="accept-terms-button"]')

  // Banner dismissed after acceptance
  await page.waitForURL('http://localhost:3060/dashboard')
  await expect(page.locator('[data-testid="terms-update-banner"]')).not.toBeVisible()
})
```

---

## Navigation Based on Auth State

### Test 11: Unauthenticated User Header

```typescript
test('Unauthenticated users see signup CTA', async ({ page }) => {
  await page.context().clearCookies()
  await page.goto('http://localhost:3060/terms')

  // Header shows Sign In / Sign Up
  await expect(page.locator('[data-testid="signin-button"]')).toBeVisible()
  await expect(page.locator('[data-testid="signup-button"]')).toBeVisible()

  // No user avatar
  await expect(page.locator('[data-testid="user-avatar"]')).not.toBeVisible()
})
```

### Test 12: Authenticated User Header

```typescript
test('Authenticated users see user menu', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/terms')

  // Header shows user avatar
  await expect(page.locator('[data-testid="user-avatar"]')).toBeVisible()

  // No Sign In / Sign Up buttons
  await expect(page.locator('[data-testid="signin-button"]')).not.toBeVisible()
  await expect(page.locator('[data-testid="signup-button"]')).not.toBeVisible()

  // User menu accessible
  await page.click('[data-testid="user-avatar"]')
  await expect(page.locator('[data-testid="user-menu"]')).toBeVisible()
})
```

---

## Admin-Only Features

### Test 13: Admin Can Edit Terms (If Implemented)

```typescript
test('Admin users see edit button', async ({ page }) => {
  await signInAs(page, 'admin@bloomly.io')
  await page.goto('http://localhost:3060/terms')

  // Edit button visible (if admin panel exists)
  await expect(page.locator('[data-testid="edit-terms-button"]')).toBeVisible()
})
```

### Test 14: Non-Admin Cannot Edit

```typescript
test('Non-admin users cannot edit terms', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/terms')

  // No edit button
  await expect(page.locator('[data-testid="edit-terms-button"]')).not.toBeVisible()
})
```

---

## Summary

**Total RBAC Tests:** 14
- Authentication States: 3 tests
- Tier-Based Features: 3 tests
- Terms Acceptance Tracking: 4 tests
- Navigation Based on Auth State: 2 tests
- Admin-Only Features: 2 tests

**Access Control Matrix:**

| Role | Can View | Must Accept | Can Edit | Additional Features |
|------|----------|-------------|----------|---------------------|
| Unauthenticated | ✅ | ❌ N/A | ❌ | Sign In / Sign Up CTA |
| Free User | ✅ | ✅ (on signup) | ❌ | User menu, tier display |
| Professional User | ✅ | ✅ (on signup) | ❌ | User menu, tier display |
| Enterprise User | ✅ | ✅ (on signup) | ❌ | User menu, tier display, enterprise sections |
| Suspended User | ✅ | ✅ (already accepted) | ❌ | Suspension notice |
| Admin | ✅ | ✅ (already accepted) | ✅ | Edit button |

**Terms Acceptance Flow:**
1. **New User:** Redirected to terms acceptance on first login
2. **Must Scroll:** Accept button enabled only after scrolling to bottom
3. **Acceptance Recorded:** Timestamp and IP stored in database
4. **Updated Terms:** Banner displayed, re-acceptance required
5. **Decline:** User logged out, cannot proceed

**Legal Compliance:**
- ✅ Terms accessible to all users (public page)
- ✅ Suspended users can still view (legal requirement)
- ✅ Acceptance tracking for compliance
- ✅ Version history accessible
- ✅ 30-day notice before term changes
