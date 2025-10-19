# Terms of Service Page - Green Path Test Cases

**Test Suite:** Terms of Service Green Path
**Page:** `/terms`
**Purpose:** Validate successful user interactions with Terms of Service document

## Document Viewing

### Test 1: Complete Terms Document Displayed

```typescript
test('Terms of Service displays all sections', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Verify page title
  await expect(page.locator('h1')).toContainText('Terms of Service')

  // Verify all 11 main sections present
  await expect(page.locator('h2:has-text("1. Introduction")')).toBeVisible()
  await expect(page.locator('h2:has-text("2. Account Terms")')).toBeVisible()
  await expect(page.locator('h2:has-text("3. Service Description")')).toBeVisible()
  await expect(page.locator('h2:has-text("4. User Responsibilities")')).toBeVisible()
  await expect(page.locator('h2:has-text("5. Subscription and Billing")')).toBeVisible()
  await expect(page.locator('h2:has-text("6. Intellectual Property")')).toBeVisible()
  await expect(page.locator('h2:has-text("7. Limitation of Liability")')).toBeVisible()
  await expect(page.locator('h2:has-text("8. Privacy and Data")')).toBeVisible()
  await expect(page.locator('h2:has-text("9. Modifications to Terms")')).toBeVisible()
  await expect(page.locator('h2:has-text("10. Dispute Resolution")')).toBeVisible()
  await expect(page.locator('h2:has-text("11. Contact Information")')).toBeVisible()
})
```

### Test 2: Version Information Displayed

```typescript
test('Terms show version and last updated date', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Verify version number
  await expect(page.locator('[data-testid="version-number"]')).toContainText('Version 2.1')

  // Verify last updated date
  await expect(page.locator('[data-testid="last-updated"]')).toContainText('Last updated:')
  await expect(page.locator('[data-testid="last-updated"]')).toContainText('January 15, 2025')

  // Verify effective date
  await expect(page.locator('[data-testid="effective-date"]')).toContainText('Effective:')
  await expect(page.locator('[data-testid="effective-date"]')).toContainText('February 1, 2025')
})
```

---

## Table of Contents Navigation

### Test 3: Table of Contents Rendered

```typescript
test('Table of contents displays all sections', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  const toc = page.locator('[data-testid="table-of-contents"]')
  await expect(toc).toBeVisible()

  // Verify all 11 section links
  await expect(toc.locator('a:has-text("Introduction")')).toBeVisible()
  await expect(toc.locator('a:has-text("Account Terms")')).toBeVisible()
  await expect(toc.locator('a:has-text("Service Description")')).toBeVisible()
  await expect(toc.locator('a:has-text("User Responsibilities")')).toBeVisible()
  await expect(toc.locator('a:has-text("Subscription and Billing")')).toBeVisible()
  await expect(toc.locator('a:has-text("Intellectual Property")')).toBeVisible()
  await expect(toc.locator('a:has-text("Limitation of Liability")')).toBeVisible()
  await expect(toc.locator('a:has-text("Privacy and Data")')).toBeVisible()
  await expect(toc.locator('a:has-text("Modifications to Terms")')).toBeVisible()
  await expect(toc.locator('a:has-text("Dispute Resolution")')).toBeVisible()
  await expect(toc.locator('a:has-text("Contact Information")')).toBeVisible()
})
```

### Test 4: Click TOC Link Navigates to Section

```typescript
test('TOC links scroll to corresponding section', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Click "Subscription and Billing" in TOC
  await page.click('[data-testid="table-of-contents"] a:has-text("Subscription and Billing")')

  // Verify scrolled to section
  await page.waitForTimeout(500) // Wait for smooth scroll

  const section = page.locator('#subscription-billing')
  const isInViewport = await section.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return rect.top >= 0 && rect.top <= window.innerHeight
  })

  expect(isInViewport).toBe(true)
})
```

### Test 5: Active Section Highlighted in TOC

```typescript
test('TOC highlights active section on scroll', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Scroll to "Intellectual Property" section
  await page.evaluate(() => {
    document.querySelector('#intellectual-property')?.scrollIntoView()
  })

  await page.waitForTimeout(300) // Wait for scroll event

  // Verify "Intellectual Property" link is active
  const activeLink = page.locator('[data-testid="table-of-contents"] a.active')
  await expect(activeLink).toContainText('Intellectual Property')
})
```

---

## Print Functionality

### Test 6: Print Dialog Opens

```typescript
test('Print button opens browser print dialog', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Mock print dialog
  let printCalled = false
  await page.evaluateOnNewDocument(() => {
    window.print = () => {
      printCalled = true
    }
  })

  // Click print button
  await page.click('[data-testid="print-button"]')

  // Verify print() was called
  expect(printCalled).toBe(true)
})
```

### Test 7: Print Styles Applied

```typescript
test('Print styles remove navigation and optimize layout', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Emulate print media
  await page.emulateMedia({ media: 'print' })

  // Verify navigation hidden
  const nav = page.locator('[data-testid="table-of-contents"]')
  const navDisplay = await nav.evaluate(el => window.getComputedStyle(el).display)
  expect(navDisplay).toBe('none')

  // Verify footer actions hidden
  const footer = page.locator('[data-testid="footer-actions"]')
  const footerDisplay = await footer.evaluate(el => window.getComputedStyle(el).display)
  expect(footerDisplay).toBe('none')

  // Verify content optimized for print
  const body = page.locator('body')
  const fontSize = await body.evaluate(el => window.getComputedStyle(el).fontSize)
  expect(fontSize).toBe('12pt')
})
```

---

## PDF Download

### Test 8: PDF Generated Successfully

```typescript
test('PDF download generates and downloads file', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Start waiting for download before clicking
  const downloadPromise = page.waitForEvent('download')

  // Click PDF download button
  await page.click('[data-testid="download-pdf-button"]')

  // Wait for download
  const download = await downloadPromise

  // Verify filename
  expect(download.suggestedFilename()).toContain('Bloomly-Terms-of-Service')
  expect(download.suggestedFilename()).toContain('.pdf')

  // Verify file size (should be reasonable)
  const path = await download.path()
  const fs = require('fs')
  const stats = fs.statSync(path)
  expect(stats.size).toBeGreaterThan(10000) // At least 10KB
  expect(stats.size).toBeLessThan(5000000) // Less than 5MB
})
```

---

## Contact Links

### Test 9: Email Legal Team Link Works

```typescript
test('Email legal team opens mailto link', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Find email link
  const emailLink = page.locator('a[href^="mailto:legal@bloomly.io"]')
  await expect(emailLink).toBeVisible()

  // Verify href
  const href = await emailLink.getAttribute('href')
  expect(href).toBe('mailto:legal@bloomly.io?subject=Terms%20of%20Service%20Inquiry')
})
```

### Test 10: Contact Information Displayed

```typescript
test('Contact section shows all contact details', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Navigate to Contact Information section
  await page.click('[data-testid="table-of-contents"] a:has-text("Contact Information")')
  await page.waitForTimeout(500)

  const contactSection = page.locator('#contact-information')

  // Verify email addresses
  await expect(contactSection.locator('text=legal@bloomly.io')).toBeVisible()
  await expect(contactSection.locator('text=support@bloomly.io')).toBeVisible()

  // Verify business hours
  await expect(contactSection).toContainText('Monday-Friday 9am-5pm EST')
})
```

---

## Version History

### Test 11: Version History Accessible

```typescript
test('Version history dropdown shows previous versions', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Click version selector
  await page.click('[data-testid="version-selector"]')

  // Verify dropdown shows versions
  await expect(page.locator('[data-testid="version-option"]:has-text("v2.1 (Current)")')).toBeVisible()
  await expect(page.locator('[data-testid="version-option"]:has-text("v2.0")')).toBeVisible()
  await expect(page.locator('[data-testid="version-option"]:has-text("v1.5")')).toBeVisible()
  await expect(page.locator('[data-testid="version-option"]:has-text("v1.0")')).toBeVisible()
})
```

### Test 12: Previous Version Displayed on Selection

```typescript
test('Selecting previous version loads old terms', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Open version selector
  await page.click('[data-testid="version-selector"]')

  // Select v2.0
  await page.click('[data-testid="version-option"]:has-text("v2.0")')

  await page.waitForTimeout(500)

  // Verify version displayed
  await expect(page.locator('[data-testid="version-number"]')).toContainText('Version 2.0')
  await expect(page.locator('[data-testid="last-updated"]')).toContainText('October 1, 2024')

  // Banner shown indicating archived version
  await expect(page.locator('[data-testid="archived-banner"]')).toBeVisible()
  await expect(page.locator('[data-testid="archived-banner"]')).toContainText('viewing an archived version')
})
```

---

## Integration with Signup Flow

### Test 13: Terms Linked from Signup Page

```typescript
test('Terms link on signup page navigates to terms', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup')

  // Find terms link
  const termsLink = page.locator('a:has-text("Terms of Service")')
  await expect(termsLink).toBeVisible()

  // Click link (opens in new tab)
  const [newPage] = await Promise.all([
    page.context().waitForEvent('page'),
    termsLink.click()
  ])

  // Verify new page shows terms
  await newPage.waitForLoadState()
  expect(newPage.url()).toContain('/terms')
  await expect(newPage.locator('h1')).toContainText('Terms of Service')
})
```

---

## Mobile Navigation

### Test 14: Mobile TOC Collapsible

```typescript
test('Mobile TOC expands and collapses', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 }) // iPhone SE

  await page.goto('http://localhost:3060/terms')

  const toc = page.locator('[data-testid="table-of-contents"]')
  const tocToggle = page.locator('[data-testid="toc-toggle"]')

  // Initially collapsed on mobile
  await expect(toc).not.toBeVisible()

  // Click to expand
  await tocToggle.click()
  await expect(toc).toBeVisible()

  // Click to collapse
  await tocToggle.click()
  await expect(toc).not.toBeVisible()
})
```

### Test 15: Mobile Bottom Navigation

```typescript
test('Mobile bottom nav provides quick actions', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })

  await page.goto('http://localhost:3060/terms')

  const bottomNav = page.locator('[data-testid="mobile-bottom-nav"]')
  await expect(bottomNav).toBeVisible()

  // Verify actions
  await expect(bottomNav.locator('[data-testid="home-button"]')).toBeVisible()
  await expect(bottomNav.locator('[data-testid="print-button"]')).toBeVisible()
  await expect(bottomNav.locator('[data-testid="contact-button"]')).toBeVisible()
})
```

---

## Summary

**Total Green Path Tests:** 15
- Document Viewing: 2 tests
- Table of Contents Navigation: 3 tests
- Print Functionality: 2 tests
- PDF Download: 1 test
- Contact Links: 2 tests
- Version History: 2 tests
- Integration with Signup: 1 test
- Mobile Navigation: 2 tests

**Critical User Flows:**
- ✅ View complete terms document
- ✅ Navigate via table of contents with smooth scroll
- ✅ Print terms for offline review
- ✅ Download PDF copy
- ✅ Contact legal team via email
- ✅ Access previous term versions
- ✅ Navigate from signup page
- ✅ Mobile-friendly navigation
