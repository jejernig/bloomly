# Terms of Service Page - Navigation Map Test Cases

**Test Suite:** Terms of Service Navigation
**Page:** `/terms`
**Purpose:** Validate all navigation paths and URL parameter handling

## Direct Access

### Test 1: Direct URL Navigation

```typescript
test('Direct URL loads terms page', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  await expect(page.locator('h1')).toContainText('Terms of Service')
  expect(page.url()).toBe('http://localhost:3060/terms')
})
```

### Test 2: HTTPS Redirect

```typescript
test('HTTP URL redirects to HTTPS in production', async ({ page }) => {
  // Production environment
  await page.goto('http://bloomly.io/terms')

  // Should redirect to HTTPS
  await page.waitForURL('https://bloomly.io/terms')
  expect(page.url()).toBe('https://bloomly.io/terms')
})
```

---

## Navigation from Other Pages

### Test 3: Navigation from Landing Page Footer

```typescript
test('Landing page footer link navigates to terms', async ({ page }) => {
  await page.goto('http://localhost:3060')

  // Scroll to footer
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))

  // Click Terms link in footer
  await page.click('footer a:has-text("Terms of Service")')

  await page.waitForURL('http://localhost:3060/terms')
  await expect(page.locator('h1')).toContainText('Terms of Service')
})
```

### Test 4: Navigation from Signup Page

```typescript
test('Signup page terms link opens in new tab', async ({ page, context }) => {
  await page.goto('http://localhost:3060/auth/signup')

  // Find terms link
  const termsLink = page.locator('a:has-text("Terms of Service")')
  await expect(termsLink).toBeVisible()

  // Verify opens in new tab
  const newPagePromise = context.waitForEvent('page')
  await termsLink.click()
  const newPage = await newPagePromise

  await newPage.waitForLoadState()
  expect(newPage.url()).toContain('/terms')
  await expect(newPage.locator('h1')).toContainText('Terms of Service')

  // Original signup page still open
  expect(page.url()).toContain('/signup')
})
```

### Test 5: Navigation from Dashboard Footer

```typescript
test('Dashboard footer link navigates to terms', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/dashboard')

  // Scroll to footer
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))

  // Click Terms link
  await page.click('footer a:has-text("Terms")')

  await page.waitForURL('http://localhost:3060/terms')
  await expect(page.locator('h1')).toContainText('Terms of Service')
})
```

### Test 6: Navigation from Settings Legal Section

```typescript
test('Settings legal section links to terms', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/settings')

  // Navigate to Legal tab
  await page.click('[data-testid="legal-tab"]')

  // Click View Terms button
  await page.click('[data-testid="view-terms-button"]')

  await page.waitForURL('http://localhost:3060/terms')
  await expect(page.locator('h1')).toContainText('Terms of Service')
})
```

---

## Deep Links to Sections

### Test 7: Deep Link to Specific Section

```typescript
test('Deep link navigates to section', async ({ page }) => {
  await page.goto('http://localhost:3060/terms#subscription-billing')

  await page.waitForTimeout(500) // Wait for smooth scroll

  // Verify section in viewport
  const section = page.locator('#subscription-billing')
  const isInViewport = await section.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return rect.top >= 0 && rect.top <= window.innerHeight
  })

  expect(isInViewport).toBe(true)

  // Verify TOC highlights active section
  const activeLink = page.locator('[data-testid="table-of-contents"] a.active')
  await expect(activeLink).toContainText('Subscription and Billing')
})
```

### Test 8: Deep Link from External Source

```typescript
test('Deep link from email navigates correctly', async ({ page }) => {
  // Simulate clicking link from email
  const referrer = 'https://mail.google.com'
  
  await page.goto('http://localhost:3060/terms#dispute-resolution', {
    referer: referrer
  })

  await page.waitForTimeout(500)

  // Verify navigated to section
  const section = page.locator('#dispute-resolution')
  const isVisible = await section.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return rect.top >= 0
  })

  expect(isVisible).toBe(true)
})
```

---

## URL Parameters

### Test 9: Version Parameter

```typescript
test('Version parameter loads specific version', async ({ page }) => {
  await page.goto('http://localhost:3060/terms?version=v2.0')

  await expect(page.locator('[data-testid="version-number"]')).toContainText('Version 2.0')
  await expect(page.locator('[data-testid="last-updated"]')).toContainText('October 1, 2024')

  // Archived version banner
  await expect(page.locator('[data-testid="archived-banner"]')).toBeVisible()
})
```

### Test 10: Combined Parameters (Section + Version)

```typescript
test('Section and version parameters work together', async ({ page }) => {
  await page.goto('http://localhost:3060/terms?version=v1.5#intellectual-property')

  await page.waitForTimeout(500)

  // Verify version
  await expect(page.locator('[data-testid="version-number"]')).toContainText('Version 1.5')

  // Verify scrolled to section
  const section = page.locator('#intellectual-property')
  const isInViewport = await section.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return rect.top >= 0 && rect.top <= window.innerHeight
  })

  expect(isInViewport).toBe(true)
})
```

### Test 11: UTM Parameters Preserved

```typescript
test('Marketing UTM parameters preserved', async ({ page }) => {
  await page.goto('http://localhost:3060/terms?utm_source=email&utm_campaign=legal_update')

  // Verify page loads
  await expect(page.locator('h1')).toContainText('Terms of Service')

  // Verify UTM parameters in URL
  expect(page.url()).toContain('utm_source=email')
  expect(page.url()).toContain('utm_campaign=legal_update')

  // Click return home
  await page.click('[data-testid="return-home-button"]')

  // UTM parameters passed to home page
  await page.waitForURL(/\?utm_source=email/)
  expect(page.url()).toContain('utm_source=email')
})
```

---

## Browser Navigation

### Test 12: Browser Back Button

```typescript
test('Browser back returns to previous page', async ({ page }) => {
  await page.goto('http://localhost:3060')

  // Navigate to terms
  await page.click('footer a:has-text("Terms")')
  await page.waitForURL('http://localhost:3060/terms')

  // Press back button
  await page.goBack()

  // Should return to landing page
  await page.waitForURL('http://localhost:3060')
  expect(page.url()).toBe('http://localhost:3060/')
})
```

### Test 13: Browser Forward Button

```typescript
test('Browser forward returns to terms', async ({ page }) => {
  await page.goto('http://localhost:3060')

  // Navigate to terms
  await page.click('footer a:has-text("Terms")')
  await page.waitForURL('http://localhost:3060/terms')

  // Go back
  await page.goBack()
  await page.waitForURL('http://localhost:3060')

  // Go forward
  await page.goForward()
  await page.waitForURL('http://localhost:3060/terms')

  // Should return to terms
  await expect(page.locator('h1')).toContainText('Terms of Service')
})
```

### Test 14: Page Refresh Preserves State

```typescript
test('Page refresh maintains section and version', async ({ page }) => {
  await page.goto('http://localhost:3060/terms?version=v2.0#subscription-billing')

  await page.waitForTimeout(500)

  // Refresh page
  await page.reload()

  await page.waitForTimeout(500)

  // Verify version preserved
  await expect(page.locator('[data-testid="version-number"]')).toContainText('Version 2.0')

  // Verify section scroll preserved
  const section = page.locator('#subscription-billing')
  const isInViewport = await section.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return rect.top >= 0 && rect.top <= window.innerHeight
  })

  expect(isInViewport).toBe(true)
})
```

---

## Return Navigation

### Test 15: Return to Home Button

```typescript
test('Return to home button navigates to landing', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Click return home
  await page.click('[data-testid="return-home-button"]')

  await page.waitForURL('http://localhost:3060')
  expect(page.url()).toBe('http://localhost:3060/')
})
```

### Test 16: Navigation from Terms Notification Banner

```typescript
test('Terms update banner in dashboard links to terms', async ({ page }) => {
  await signInAs(page, 'user-with-unaccepted-terms@bloomly.io')
  await page.goto('http://localhost:3060/dashboard')

  // Terms update banner displayed
  await expect(page.locator('[data-testid="terms-update-banner"]')).toBeVisible()
  await expect(page.locator('[data-testid="terms-update-banner"]')).toContainText('Terms of Service have been updated')

  // Click "Review Changes"
  await page.click('[data-testid="review-terms-button"]')

  await page.waitForURL('http://localhost:3060/terms')

  // Should show diff view
  await expect(page.locator('[data-testid="changes-highlighted"]')).toBeVisible()
})
```

---

## Breadcrumb Navigation

### Test 17: Breadcrumbs Displayed

```typescript
test('Breadcrumbs show navigation path', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  const breadcrumbs = page.locator('[data-testid="breadcrumbs"]')
  await expect(breadcrumbs).toBeVisible()

  // Home > Legal > Terms of Service
  await expect(breadcrumbs).toContainText('Home')
  await expect(breadcrumbs).toContainText('Legal')
  await expect(breadcrumbs).toContainText('Terms of Service')
})
```

### Test 18: Breadcrumb Links Work

```typescript
test('Breadcrumb links navigate correctly', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  const breadcrumbs = page.locator('[data-testid="breadcrumbs"]')

  // Click Home link
  await breadcrumbs.locator('a:has-text("Home")').click()

  await page.waitForURL('http://localhost:3060')
  expect(page.url()).toBe('http://localhost:3060/')
})
```

---

## Cross-Browser Navigation

### Test 19: Safari Deep Link Handling

```typescript
test('Deep links work in Safari', async ({ page, browserName }) => {
  if (browserName !== 'webkit') {
    test.skip()
  }

  await page.goto('http://localhost:3060/terms#user-responsibilities')

  await page.waitForTimeout(500)

  // Verify section visible
  const section = page.locator('#user-responsibilities')
  const isInViewport = await section.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return rect.top >= 0 && rect.top <= window.innerHeight
  })

  expect(isInViewport).toBe(true)
})
```

---

## Summary

**Total Navigation Tests:** 19
- Direct Access: 2 tests
- Navigation from Other Pages: 4 tests
- Deep Links to Sections: 2 tests
- URL Parameters: 3 tests
- Browser Navigation: 3 tests
- Return Navigation: 2 tests
- Breadcrumb Navigation: 2 tests
- Cross-Browser Navigation: 1 test

**Navigation Flow Map:**
```
Landing Page Footer → /terms
Signup Page → /terms (new tab)
Dashboard Footer → /terms
Settings Legal → /terms
Terms Update Banner → /terms (with diff view)
Direct URL → /terms
Deep Link → /terms#section
Version Link → /terms?version=v2.0
External Link → /terms (with referrer)
Return Home → /
Breadcrumb Home → /
```

**URL Parameter Support:**
- `?version=v2.0` - Display specific version
- `#section-id` - Scroll to section
- `?utm_source=...` - Marketing tracking
- Combined parameters supported
