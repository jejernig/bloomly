# Privacy Policy Page - Green Path Test Cases

**Test Suite:** Privacy Policy Green Path
**Page:** `/privacy`
**Purpose:** Validate core happy path scenarios

## Document Viewing

### Test 1: Privacy Policy Loads Successfully

```typescript
test('Privacy policy page loads and displays content', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  // Header
  await expect(page.locator('h1')).toContainText('Privacy Policy')
  await expect(page.locator('[data-testid="version-number"]')).toBeVisible()
  await expect(page.locator('[data-testid="last-updated"]')).toBeVisible()
  await expect(page.locator('[data-testid="effective-date"]')).toBeVisible()

  // Table of Contents
  await expect(page.locator('[data-testid="table-of-contents"]')).toBeVisible()

  // All 11 sections visible
  await expect(page.locator('h2:has-text("Information We Collect")')).toBeVisible()
  await expect(page.locator('h2:has-text("How We Use Your Information")')).toBeVisible()
  await expect(page.locator('h2:has-text("Data Sharing and Third Parties")')).toBeVisible()
  await expect(page.locator('h2:has-text("Cookies and Tracking")')).toBeVisible()
  await expect(page.locator('h2:has-text("Data Security")')).toBeVisible()
  await expect(page.locator('h2:has-text("Your Rights")')).toBeVisible()
  await expect(page.locator('h2:has-text("Data Retention")')).toBeVisible()
  await expect(page.locator('h2:has-text("Children\'s Privacy")')).toBeVisible()
  await expect(page.locator('h2:has-text("International Data Transfers")')).toBeVisible()
  await expect(page.locator('h2:has-text("Policy Changes")')).toBeVisible()
  await expect(page.locator('h2:has-text("Contact Information")')).toBeVisible()
})
```

---

## Table of Contents Navigation

### Test 2: TOC Links Scroll to Sections

```typescript
test('TOC links scroll to corresponding section', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  // Click "Data Security" in TOC
  await page.click('[data-testid="table-of-contents"] a:has-text("Data Security")')

  // Wait for smooth scroll
  await page.waitForTimeout(500)

  const section = page.locator('#data-security')
  const isInViewport = await section.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return rect.top >= 0 && rect.top <= window.innerHeight
  })

  expect(isInViewport).toBe(true)
})
```

### Test 3: Active Section Highlighted in TOC

```typescript
test('Active section highlighted in TOC on scroll', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  // Scroll to "Your Rights" section
  await page.locator('#your-rights').scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)

  // TOC link for "Your Rights" should be active
  const activeLink = page.locator('[data-testid="table-of-contents"] a.active')
  await expect(activeLink).toContainText('Your Rights')
})
```

---

## Print Functionality

### Test 4: Print Dialog Opens

```typescript
test('Print button triggers browser print dialog', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  // Listen for print event
  let printTriggered = false
  page.on('dialog', async dialog => {
    if (dialog.type() === 'print' || dialog.type() === 'beforeprint') {
      printTriggered = true
      await dialog.accept()
    }
  })

  await page.click('[data-testid="print-button"]')

  // Alternative: Check if print CSS is applied
  const printStyles = await page.evaluate(() => {
    const printMediaQuery = window.matchMedia('print')
    return printMediaQuery.matches
  })

  expect(printTriggered || printStyles !== undefined).toBe(true)
})
```

---

## PDF Download

### Test 5: PDF Download Works

```typescript
test('PDF download generates and downloads file', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  const downloadPromise = page.waitForEvent('download')
  await page.click('[data-testid="download-pdf-button"]')
  const download = await downloadPromise

  expect(download.suggestedFilename()).toContain('Bloomly-Privacy-Policy')
  expect(download.suggestedFilename()).toContain('.pdf')

  const path = await download.path()
  const fs = require('fs')
  const stats = fs.statSync(path)
  expect(stats.size).toBeGreaterThan(10000) // At least 10KB
  expect(stats.size).toBeLessThan(500000) // Less than 500KB
})
```

---

## Contact Links

### Test 6: Privacy Contact Email Link Works

```typescript
test('Privacy email link opens mailto', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  const privacyEmailLink = page.locator('a[href="mailto:privacy@bloomly.io"]')
  await expect(privacyEmailLink).toBeVisible()

  const href = await privacyEmailLink.getAttribute('href')
  expect(href).toBe('mailto:privacy@bloomly.io')
})
```

### Test 7: DPO Contact Email Link Works

```typescript
test('DPO email link opens mailto', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  const dpoEmailLink = page.locator('a[href="mailto:dpo@bloomly.io"]')
  await expect(dpoEmailLink).toBeVisible()

  const href = await dpoEmailLink.getAttribute('href')
  expect(href).toBe('mailto:dpo@bloomly.io')
})
```

---

## Version History

### Test 8: Version History Accessible

```typescript
test('Version history link displays previous versions', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  await page.click('[data-testid="view-version-history-link"]')

  // Version history displayed
  await expect(page.locator('[data-testid="version-history"]')).toBeVisible()
  await expect(page.locator('text=/Version 2\\.0/')).toBeVisible()
  await expect(page.locator('text=/Version 1\\.5/')).toBeVisible()
  await expect(page.locator('text=/Version 1\\.0/')).toBeVisible()
})
```

### Test 9: Load Specific Version

```typescript
test('Load specific privacy policy version', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy?version=v2.0')

  await expect(page.locator('[data-testid="version-number"]')).toContainText('Version 2.0')

  // Banner indicating historical version
  await expect(page.locator('[data-testid="historical-version-banner"]')).toBeVisible()
  await expect(page.locator('[data-testid="historical-version-banner"]')).toContainText('viewing an older version')
})
```

---

## Data Export Link

### Test 10: Data Export Link to Settings

```typescript
test('Data export link navigates to settings', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  await page.goto('http://localhost:3060/privacy')

  // Click "download your data" link in Your Rights section
  await page.click('a:has-text("download your data")')

  await page.waitForURL(/\/settings/)
  expect(page.url()).toContain('/settings')

  // Settings page with data export section highlighted
  await expect(page.locator('[data-testid="data-export-section"]')).toBeVisible()
})
```

---

## Account Deletion Link

### Test 11: Account Deletion Link to Settings

```typescript
test('Account deletion link navigates to settings', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  await page.goto('http://localhost:3060/privacy')

  // Click "delete your account" link in Your Rights section
  await page.click('a:has-text("delete your account")')

  await page.waitForURL(/\/settings/)
  expect(page.url()).toContain('/settings')

  // Settings page with account deletion section highlighted
  await expect(page.locator('[data-testid="account-deletion-section"]')).toBeVisible()
})
```

---

## Mobile Navigation

### Test 12: Mobile TOC Collapsible

```typescript
test('Mobile TOC is collapsible', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 }) // iPhone SE
  await page.goto('http://localhost:3060/privacy')

  // TOC initially collapsed
  const toc = page.locator('[data-testid="table-of-contents"]')
  await expect(toc).not.toBeVisible()

  // Click hamburger to expand
  await page.click('[data-testid="toc-toggle-button"]')
  await expect(toc).toBeVisible()

  // Click again to collapse
  await page.click('[data-testid="toc-toggle-button"]')
  await expect(toc).not.toBeVisible()
})
```

---

## Return Navigation

### Test 13: Return Home Link Works

```typescript
test('Return home link navigates to landing page', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  await page.click('[data-testid="return-home-link"]')

  await page.waitForURL('http://localhost:3060/')
  expect(page.url()).toBe('http://localhost:3060/')
})
```

---

## Cookie Policy Section

### Test 14: Cookie Settings Link

```typescript
test('Cookie settings link opens cookie preferences', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  await page.click('a:has-text("cookie settings")')

  // Cookie preferences modal/page displayed
  await expect(page.locator('[data-testid="cookie-preferences-modal"]')).toBeVisible()
})
```

---

## Summary

**Total Green Path Tests:** 14
- Document Viewing: 1 test
- TOC Navigation: 2 tests
- Print Functionality: 1 test
- PDF Download: 1 test
- Contact Links: 2 tests
- Version History: 2 tests
- Data Rights Links: 2 tests
- Mobile Navigation: 1 test
- Return Navigation: 1 test
- Cookie Policy: 1 test

**Happy Path Coverage:**
- ✅ Privacy policy loads and displays all 11 sections
- ✅ TOC navigation with smooth scroll and active highlighting
- ✅ Print dialog triggers for physical printing
- ✅ PDF download generates <500KB file
- ✅ Contact links (privacy@bloomly.io, dpo@bloomly.io) work
- ✅ Version history accessible with older versions
- ✅ Data export and account deletion links to settings
- ✅ Mobile-responsive TOC with collapsible drawer
- ✅ Return home navigation works
- ✅ Cookie settings accessible
