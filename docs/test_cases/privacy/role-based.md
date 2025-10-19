# Privacy Policy Page - Role-Based Access Control Test Cases

**Test Suite:** Privacy Policy RBAC
**Page:** `/privacy`
**Purpose:** Validate access control and role-based features

## Authentication States

### Test 1: Unauthenticated User Access

```typescript
test('Unauthenticated users can view privacy policy', async ({ page }) => {
  await page.context().clearCookies()
  await page.goto('http://localhost:3060/privacy')

  // Privacy policy accessible
  await expect(page.locator('h1')).toContainText('Privacy Policy')
  await expect(page.locator('h2:has-text("Information We Collect")')).toBeVisible()

  // Sign in/sign up CTA displayed
  await expect(page.locator('[data-testid="auth-cta"]')).toBeVisible()
})
```

### Test 2: Authenticated User Access

```typescript
test('Authenticated users can view privacy policy', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  await page.goto('http://localhost:3060/privacy')

  // Privacy policy accessible
  await expect(page.locator('h1')).toContainText('Privacy Policy')

  // User menu displayed instead of CTA
  await expect(page.locator('[data-testid="user-menu"]')).toBeVisible()
  await expect(page.locator('[data-testid="auth-cta"]')).not.toBeVisible()
})
```

### Test 3: Suspended User Access

```typescript
test('Suspended users can still view privacy policy', async ({ page }) => {
  await signInAs(page, 'suspended@bloomly.io')
  await page.goto('http://localhost:3060/privacy')

  // Privacy policy accessible (legal requirement)
  await expect(page.locator('h1')).toContainText('Privacy Policy')

  // Suspension notice may be displayed
  const suspensionNotice = page.locator('[data-testid="suspension-notice"]')
  if (await suspensionNotice.isVisible()) {
    await expect(suspensionNotice).toContainText('account is suspended')
  }
})
```

---

## Tier-Based Features

### Test 4: Free Tier Full Access

```typescript
test('Free tier users have full access', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/privacy')

  // All sections accessible
  await expect(page.locator('h1')).toContainText('Privacy Policy')
  await expect(page.locator('[data-testid="table-of-contents"]')).toBeVisible()
  await expect(page.locator('h2')).toHaveCount(11) // All 11 sections

  // Download PDF accessible
  await expect(page.locator('[data-testid="download-pdf-button"]')).toBeVisible()
})
```

### Test 5: Professional Tier Full Access

```typescript
test('Professional tier users have full access', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/privacy')

  // All sections accessible
  await expect(page.locator('h1')).toContainText('Privacy Policy')
  await expect(page.locator('h2')).toHaveCount(11)

  // Download PDF accessible
  await expect(page.locator('[data-testid="download-pdf-button"]')).toBeVisible()
})
```

### Test 6: Enterprise Tier Full Access

```typescript
test('Enterprise tier users have full access', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  await page.goto('http://localhost:3060/privacy')

  // All sections accessible
  await expect(page.locator('h1')).toContainText('Privacy Policy')
  await expect(page.locator('h2')).toHaveCount(11)

  // Download PDF accessible
  await expect(page.locator('[data-testid="download-pdf-button"]')).toBeVisible()
})
```

---

## Data Rights Features

### Test 7: Data Export Link (Authenticated Only)

```typescript
test('Data export link visible for authenticated users', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  await page.goto('http://localhost:3060/privacy')

  // Data export link in "Your Rights" section
  const dataExportLink = page.locator('a:has-text("download your data")')
  await expect(dataExportLink).toBeVisible()

  await dataExportLink.click()
  await page.waitForURL(/\/settings/)
})
```

### Test 8: Data Export Link Hidden (Unauthenticated)

```typescript
test('Data export link not shown for unauthenticated users', async ({ page }) => {
  await page.context().clearCookies()
  await page.goto('http://localhost:3060/privacy')

  // Data export link replaced with sign-in prompt
  const dataExportLink = page.locator('a:has-text("download your data")')

  if (await dataExportLink.isVisible()) {
    // Clicking should redirect to sign in
    await dataExportLink.click()
    await page.waitForURL(/\/auth\/signin/)
  } else {
    // Or link is simply not shown
    await expect(dataExportLink).not.toBeVisible()
  }
})
```

### Test 9: Account Deletion Link (Authenticated Only)

```typescript
test('Account deletion link visible for authenticated users', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  await page.goto('http://localhost:3060/privacy')

  // Account deletion link in "Your Rights" section
  const deletionLink = page.locator('a:has-text("delete your account")')
  await expect(deletionLink).toBeVisible()

  await deletionLink.click()
  await page.waitForURL(/\/settings/)
})
```

---

## Navigation Based on Auth State

### Test 10: Return Home (Unauthenticated)

```typescript
test('Return home navigates to landing for unauthenticated', async ({ page }) => {
  await page.context().clearCookies()
  await page.goto('http://localhost:3060/privacy')

  await page.click('[data-testid="return-home-link"]')

  await page.waitForURL('http://localhost:3060/')
  await expect(page.locator('h1')).toContainText('Bloomly')
})
```

### Test 11: Return Home (Authenticated)

```typescript
test('Return home navigates to dashboard for authenticated', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  await page.goto('http://localhost:3060/privacy')

  await page.click('[data-testid="return-home-link"]')

  // May navigate to dashboard or landing depending on UX design
  await page.waitForURL(/\/(dashboard|$)/)
})
```

---

## Admin-Only Features

### Test 12: Edit Button (Admin Only)

```typescript
test('Admin users see edit button', async ({ page }) => {
  await signInAs(page, 'admin@bloomly.io')
  await page.goto('http://localhost:3060/privacy')

  // Edit button visible
  await expect(page.locator('[data-testid="edit-privacy-button"]')).toBeVisible()

  // Click edit
  await page.click('[data-testid="edit-privacy-button"]')
  await page.waitForURL(/\/admin\/privacy\/edit/)
})
```

### Test 13: Edit Button Hidden (Non-Admin)

```typescript
test('Non-admin users do not see edit button', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  await page.goto('http://localhost:3060/privacy')

  // Edit button not visible
  await expect(page.locator('[data-testid="edit-privacy-button"]')).not.toBeVisible()
})
```

---

## Access Control Matrix

| Role | Can View | Data Export | Account Deletion | Edit | Additional Features |
|------|----------|-------------|------------------|------|---------------------|
| Unauthenticated | ✅ Yes | ❌ No (sign in) | ❌ No (sign in) | ❌ No | Sign In / Sign Up CTA |
| Free User | ✅ Yes | ✅ Yes | ✅ Yes | ❌ No | User menu, tier display |
| Professional User | ✅ Yes | ✅ Yes | ✅ Yes | ❌ No | User menu, tier display |
| Enterprise User | ✅ Yes | ✅ Yes | ✅ Yes | ❌ No | User menu, tier display |
| Suspended User | ✅ Yes | ✅ Yes | ✅ Yes | ❌ No | Suspension notice |
| Admin | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes | Edit button |

---

## Summary

**Total RBAC Tests:** 13
- Authentication States: 3 tests
- Tier-Based Features: 3 tests
- Data Rights Features: 3 tests
- Navigation Based on Auth: 2 tests
- Admin-Only Features: 2 tests

**RBAC Coverage:**
- ✅ Public access without authentication (legal requirement)
- ✅ All tiers have full access to privacy policy
- ✅ Suspended users can view privacy policy
- ✅ Authenticated users see data export and deletion links
- ✅ Unauthenticated users redirected to sign in for data actions
- ✅ Admin users have edit capabilities
- ✅ Non-admin users cannot edit
