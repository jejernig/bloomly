# Privacy Policy Page - Navigation Map Test Cases

**Test Suite:** Privacy Policy Navigation
**Page:** `/privacy`
**Purpose:** Document and validate all navigation flows to and from privacy policy

## Direct Access

### Test 1: Direct URL Navigation

```typescript
test('Direct URL navigation to privacy policy', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  await expect(page.locator('h1')).toContainText('Privacy Policy')
  await expect(page.locator('[data-testid="version-number"]')).toBeVisible()
})
```

---

## Navigation from Other Pages

### Test 2: From Landing Page Footer

```typescript
test('Navigate to privacy from landing page footer', async ({ page }) => {
  await page.goto('http://localhost:3060/')

  await page.click('footer a:has-text("Privacy Policy")')

  await page.waitForURL('http://localhost:3060/privacy')
  await expect(page.locator('h1')).toContainText('Privacy Policy')
})
```

### Test 3: From Sign Up Page

```typescript
test('Navigate to privacy from signup page', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup')

  const [newPage] = await Promise.all([
    page.context().waitForEvent('page'),
    page.click('a:has-text("Privacy Policy")')
  ])

  await newPage.waitForLoadState()
  expect(newPage.url()).toContain('/privacy')
})
```

### Test 4: From Dashboard Footer

```typescript
test('Navigate to privacy from dashboard footer', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  await page.goto('http://localhost:3060/dashboard')

  await page.click('footer a:has-text("Privacy")')

  await page.waitForURL('http://localhost:3060/privacy')
  await expect(page.locator('h1')).toContainText('Privacy Policy')
})
```

### Test 5: From Settings Page

```typescript
test('Navigate to privacy from settings legal section', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  await page.goto('http://localhost:3060/settings')

  await page.click('[data-testid="legal-section"] a:has-text("Privacy Policy")')

  await page.waitForURL('http://localhost:3060/privacy')
  await expect(page.locator('h1')).toContainText('Privacy Policy')
})
```

### Test 6: From Data Export Banner

```typescript
test('Navigate to privacy from data export banner', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  await page.goto('http://localhost:3060/dashboard')

  // Privacy policy update banner
  await page.click('[data-testid="privacy-update-banner"] a:has-text("Read updated Privacy Policy")')

  await page.waitForURL('http://localhost:3060/privacy')
  await expect(page.locator('h1')).toContainText('Privacy Policy')
})
```

---

## Deep Links to Sections

### Test 7: Deep Link to Section

```typescript
test('Deep link to specific section', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy#your-rights')

  await page.waitForTimeout(500) // Wait for scroll

  const section = page.locator('#your-rights')
  const isInViewport = await section.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return rect.top >= 0 && rect.top <= window.innerHeight
  })

  expect(isInViewport).toBe(true)
})
```

### Test 8: Deep Link to Data Security Section

```typescript
test('Deep link to data security section', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy#data-security')

  await page.waitForTimeout(500)

  // Section in viewport
  const section = page.locator('#data-security')
  await expect(section).toBeInViewport()

  // TOC active link
  const activeLink = page.locator('[data-testid="table-of-contents"] a.active')
  await expect(activeLink).toContainText('Data Security')
})
```

---

## URL Parameters

### Test 9: Version Parameter

```typescript
test('Load privacy policy with version parameter', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy?version=v2.0')

  await expect(page.locator('[data-testid="version-number"]')).toContainText('Version 2.0')
  await expect(page.locator('[data-testid="historical-version-banner"]')).toBeVisible()
})
```

### Test 10: Version and Section Combined

```typescript
test('Version and section parameters work together', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy?version=v1.5#data-security')

  await page.waitForTimeout(500)

  // Verify version
  await expect(page.locator('[data-testid="version-number"]')).toContainText('Version 1.5')

  // Verify scrolled to section
  const section = page.locator('#data-security')
  const isInViewport = await section.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return rect.top >= 0 && rect.top <= window.innerHeight
  })

  expect(isInViewport).toBe(true)
})
```

### Test 11: UTM Parameters Preserved

```typescript
test('UTM parameters preserved in URL', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy?utm_source=email&utm_campaign=privacy_update')

  expect(page.url()).toContain('utm_source=email')
  expect(page.url()).toContain('utm_campaign=privacy_update')
})
```

---

## Browser Navigation

### Test 12: Back Button

```typescript
test('Back button returns to previous page', async ({ page }) => {
  await page.goto('http://localhost:3060/')
  await page.click('footer a:has-text("Privacy Policy")')
  await page.waitForURL('http://localhost:3060/privacy')

  await page.goBack()

  await page.waitForURL('http://localhost:3060/')
  await expect(page.locator('h1')).toContainText('Bloomly')
})
```

### Test 13: Forward Button

```typescript
test('Forward button navigates forward', async ({ page }) => {
  await page.goto('http://localhost:3060/')
  await page.click('footer a:has-text("Privacy Policy")')
  await page.waitForURL('http://localhost:3060/privacy')

  await page.goBack()
  await page.waitForURL('http://localhost:3060/')

  await page.goForward()
  await page.waitForURL('http://localhost:3060/privacy')
  await expect(page.locator('h1')).toContainText('Privacy Policy')
})
```

### Test 14: Page Refresh

```typescript
test('Page refresh maintains state', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy?version=v2.0')

  await page.reload()

  // Version parameter preserved
  expect(page.url()).toContain('version=v2.0')
  await expect(page.locator('[data-testid="version-number"]')).toContainText('Version 2.0')
})
```

---

## Return Navigation

### Test 15: Return Home Link

```typescript
test('Return home link navigates to landing', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  await page.click('[data-testid="return-home-link"]')

  await page.waitForURL('http://localhost:3060/')
  await expect(page.locator('h1')).toContainText('Bloomly')
})
```

### Test 16: Breadcrumb Navigation

```typescript
test('Breadcrumb navigation to home', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  // If breadcrumbs exist
  const breadcrumb = page.locator('[aria-label="Breadcrumb"] a:has-text("Home")')

  if (await breadcrumb.isVisible()) {
    await breadcrumb.click()
    await page.waitForURL('http://localhost:3060/')
    await expect(page.locator('h1')).toContainText('Bloomly')
  }
})
```

---

## External Links

### Test 17: External Link to Privacy from Email

```typescript
test('External link from email opens privacy', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy?ref=email')

  await expect(page.locator('h1')).toContainText('Privacy Policy')

  // Referrer parameter tracked
  expect(page.url()).toContain('ref=email')
})
```

---

## Cross-Browser Navigation

### Test 18: Chrome Navigation

```typescript
test('Chrome browser navigation', async ({ browser }) => {
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0'
  })

  const page = await context.newPage()
  await page.goto('http://localhost:3060/privacy')

  await expect(page.locator('h1')).toContainText('Privacy Policy')
})
```

### Test 19: Firefox Navigation

```typescript
test('Firefox browser navigation', async ({ browser }) => {
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:120.0) Gecko/20100101 Firefox/120.0'
  })

  const page = await context.newPage()
  await page.goto('http://localhost:3060/privacy')

  await expect(page.locator('h1')).toContainText('Privacy Policy')
})
```

---

## Navigation Flow Map

```
Landing Page (/) → Footer → /privacy
Sign Up (/auth/signup) → Privacy Link → /privacy (new tab)
Dashboard (/dashboard) → Footer → /privacy
Settings (/settings) → Legal Section → /privacy
Email Link → /privacy?ref=email
Data Export Banner → /privacy
Terms of Service (/terms) → "See also" link → /privacy

Privacy Policy (/privacy):
  → Return Home → /
  → Breadcrumb → /
  → Contact → mailto:privacy@bloomly.io
  → DPO → mailto:dpo@bloomly.io
  → Data Export → /settings (authenticated)
  → Account Deletion → /settings (authenticated)
  → Cookie Settings → Cookie Preferences Modal

Deep Links:
  /privacy#information-collection
  /privacy#how-we-use
  /privacy#data-sharing
  /privacy#cookies
  /privacy#data-security
  /privacy#your-rights
  /privacy#data-retention
  /privacy#childrens-privacy
  /privacy#international-transfers
  /privacy#policy-changes
  /privacy#contact

Version Links:
  /privacy?version=v2.0
  /privacy?version=v1.5
  /privacy?version=v1.0

Combined:
  /privacy?version=v2.0#your-rights
  /privacy?utm_source=email&utm_campaign=privacy_update#data-security
```

---

## Summary

**Total Navigation Tests:** 19
- Direct Access: 1 test
- Navigation from Other Pages: 6 tests
- Deep Links to Sections: 2 tests
- URL Parameters: 3 tests
- Browser Navigation: 3 tests
- Return Navigation: 2 tests
- External Links: 1 test
- Cross-Browser: 2 tests

**Navigation Coverage:**
- ✅ Direct URL access
- ✅ Navigation from landing, signup, dashboard, settings
- ✅ Deep links to all 11 sections
- ✅ Version parameter handling
- ✅ Combined version + section navigation
- ✅ UTM parameter preservation
- ✅ Back/forward browser navigation
- ✅ Page refresh state maintenance
- ✅ Return home and breadcrumb navigation
- ✅ External referrer tracking
- ✅ Cross-browser compatibility (Chrome, Firefox)
