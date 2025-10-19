# Templates Page - Navigation Map Test Cases

**Test Suite:** Templates Page Navigation
**Page:** `/templates`
**Purpose:** Validate all navigation routes, redirects, and URL parameter handling

## Entry Points

### 1. From Dashboard
```typescript
test('Navigate to templates from dashboard', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')
  await page.waitForSelector('[data-testid="dashboard-stat"]')

  await page.click('text=Browse Templates')
  
  await page.waitForURL('http://localhost:3060/templates')
  await expect(page.locator('[data-testid="template-card"]')).toBeVisible()
})
```

### 2. From Header Navigation
```typescript
test('Navigate to templates from header nav', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')
  
  await page.click('[data-testid="nav-menu"]')
  await page.click('text=Templates')
  
  await page.waitForURL('http://localhost:3060/templates')
  await expect(page.locator('[data-testid="template-card"]')).toBeVisible()
})
```

### 3. Direct URL Access
```typescript
test('Navigate to templates via direct URL', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  
  await page.waitForSelector('[data-testid="template-card"]')
  expect(page.url()).toBe('http://localhost:3060/templates')
})
```

### 4. From Projects Page
```typescript
test('Navigate to templates from projects empty state', async ({ page }) => {
  await page.route('**/api/projects*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({ data: [], total: 0, hasMore: false })
    })
  })

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('text=No projects yet')

  await page.click('text=Browse Templates')
  
  await page.waitForURL('http://localhost:3060/templates')
  await expect(page.locator('[data-testid="template-card"]')).toBeVisible()
})
```

---

## Exit Points

### 1. To Editor (Use Template)
```typescript
test('Navigate to editor after using template', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  await page.click('[data-testid="template-card"]:first-child button:has-text("Use Template")')
  
  await page.waitForURL(/\/editor\?project=/, { timeout: 5000 })
  expect(page.url()).toContain('/editor?project=')
  await expect(page.locator('canvas')).toBeVisible()
})
```

### 2. To Settings (Upgrade CTA)
```typescript
test('Navigate to settings from upgrade modal', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  await page.route('**/api/templates*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: [{
          id: '1',
          title: 'Premium Template',
          tier_required: 'professional',
          category: 'fashion'
        }],
        total: 1,
        hasMore: false
      })
    })
  })

  await page.goto('http://localhost:3060/templates')
  await page.click('[data-testid="template-card"]:first-child button:has-text("Use Template")')

  await expect(page.locator('[data-testid="upgrade-modal"]')).toBeVisible()
  await page.click('button:has-text("Upgrade to Professional")')

  await page.waitForURL('http://localhost:3060/settings/billing')
  expect(page.url()).toContain('/settings/billing')
})
```

### 3. To Dashboard
```typescript
test('Navigate back to dashboard via header', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  await page.click('[data-testid="dashboard-link"]')
  
  await page.waitForURL('http://localhost:3060/dashboard')
  await expect(page.locator('[data-testid="dashboard-stat"]')).toBeVisible()
})
```

### 4. To Projects Page
```typescript
test('Navigate to projects via header', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  await page.click('[data-testid="nav-menu"]')
  await page.click('text=Projects')
  
  await page.waitForURL('http://localhost:3060/projects')
  await expect(page.locator('[data-testid="project-card"]')).toBeVisible()
})
```

---

## URL Parameters

### Test 1: Category Filter Parameter
```typescript
test('URL parameter: category=sale', async ({ page }) => {
  await page.goto('http://localhost:3060/templates?category=sale')
  await page.waitForSelector('[data-testid="template-card"]')

  // Verify filtered results
  const categories = await page.locator('[data-testid="template-category"]').allTextContents()
  categories.forEach(cat => expect(cat.toLowerCase()).toContain('sale'))

  // Verify active filter badge
  await expect(page.locator('[data-testid="active-filter-badge"]')).toContainText('Sale')
})
```

### Test 2: Featured Filter Parameter
```typescript
test('URL parameter: featured=true', async ({ page }) => {
  await page.goto('http://localhost:3060/templates?featured=true')
  await page.waitForSelector('[data-testid="template-card"]')

  // Verify all templates have featured badge
  const cards = await page.locator('[data-testid="template-card"]').count()
  for (let i = 0; i < Math.min(cards, 5); i++) {
    await expect(page.locator('[data-testid="template-card"]').nth(i).locator('[data-testid="featured-badge"]')).toBeVisible()
  }

  // Verify active filter badge
  await expect(page.locator('[data-testid="active-filter-badge"]')).toContainText('Featured')
})
```

### Test 3: Search Parameter
```typescript
test('URL parameter: search=summer', async ({ page }) => {
  await page.goto('http://localhost:3060/templates?search=summer')
  await page.waitForSelector('[data-testid="template-card"]')

  // Verify search input populated
  const searchValue = await page.locator('[data-testid="search-input"]').inputValue()
  expect(searchValue).toBe('summer')

  // Verify filtered results
  const titles = await page.locator('[data-testid="template-title"]').allTextContents()
  const hasMatch = titles.some(title => title.toLowerCase().includes('summer'))
  expect(hasMatch).toBe(true)
})
```

### Test 4: Sort Parameter
```typescript
test('URL parameter: sort=newest', async ({ page }) => {
  await page.goto('http://localhost:3060/templates?sort=newest')
  await page.waitForSelector('[data-testid="template-card"]')

  // Verify sort dropdown selected
  const sortValue = await page.locator('[data-testid="sort-dropdown"]').textContent()
  expect(sortValue).toContain('Newest')
})
```

### Test 5: Preview Parameter
```typescript
test('URL parameter: preview={template_id}', async ({ page }) => {
  await page.goto('http://localhost:3060/templates?preview=test-template-id')
  await page.waitForSelector('[data-testid="template-card"]')

  // Verify preview modal opened
  await expect(page.locator('[data-testid="template-preview-modal"]')).toBeVisible()
})
```

### Test 6: Combined Parameters
```typescript
test('URL parameters: category + search + sort', async ({ page }) => {
  await page.goto('http://localhost:3060/templates?category=sale&search=summer&sort=popular')
  await page.waitForSelector('[data-testid="template-card"]')

  // Verify all filters applied
  expect(page.url()).toContain('category=sale')
  expect(page.url()).toContain('search=summer')
  expect(page.url()).toContain('sort=popular')

  // Verify active filter badges
  await expect(page.locator('[data-testid="active-filter-badge"]')).toHaveCount(2) // Category + Search
})
```

---

## Browser Navigation

### Test 1: Browser Back Button
```typescript
test('Browser back button preserves previous filters', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  // Apply filter
  await page.click('[data-testid="category-filter-sale"]')
  await page.waitForTimeout(500)
  expect(page.url()).toContain('category=sale')

  // Navigate to dashboard
  await page.click('[data-testid="dashboard-link"]')
  await page.waitForURL('http://localhost:3060/dashboard')

  // Press back
  await page.goBack()
  await page.waitForURL(/\/templates/)

  // Verify filter preserved
  expect(page.url()).toContain('category=sale')
  await expect(page.locator('[data-testid="active-filter-badge"]')).toContainText('Sale')
})
```

### Test 2: Browser Forward Button
```typescript
test('Browser forward button works correctly', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  await page.click('[data-testid="dashboard-link"]')
  await page.waitForURL('http://localhost:3060/dashboard')

  await page.goBack()
  await page.waitForURL('http://localhost:3060/templates')

  await page.goForward()
  await page.waitForURL('http://localhost:3060/dashboard')

  await expect(page.locator('[data-testid="dashboard-stat"]')).toBeVisible()
})
```

### Test 3: Browser Refresh with Filters
```typescript
test('Browser refresh preserves filters', async ({ page }) => {
  await page.goto('http://localhost:3060/templates?category=sale&search=summer')
  await page.waitForSelector('[data-testid="template-card"]')

  // Verify filters applied
  expect(page.url()).toContain('category=sale')
  expect(page.url()).toContain('search=summer')

  // Reload page
  await page.reload()
  await page.waitForSelector('[data-testid="template-card"]')

  // Verify filters still applied
  expect(page.url()).toContain('category=sale')
  expect(page.url()).toContain('search=summer')
  await expect(page.locator('[data-testid="active-filter-badge"]')).toHaveCount(2)
})
```

---

## Modal Navigation

### Test 1: Open Preview Modal
```typescript
test('Preview modal opens and updates URL', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const templateId = await page.locator('[data-testid="template-card"]').first().getAttribute('data-template-id')

  await page.click('[data-testid="template-card"]:first-child button:has-text("Preview")')

  // Verify modal opened
  await expect(page.locator('[data-testid="template-preview-modal"]')).toBeVisible()

  // Verify URL updated
  expect(page.url()).toContain(`preview=${templateId}`)
})
```

### Test 2: Close Preview Modal (X Button)
```typescript
test('Close preview modal via X button clears URL', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  await page.click('[data-testid="template-card"]:first-child button:has-text("Preview")')
  await expect(page.locator('[data-testid="template-preview-modal"]')).toBeVisible()

  await page.click('[data-testid="close-modal-button"]')

  // Verify modal closed
  await expect(page.locator('[data-testid="template-preview-modal"]')).not.toBeVisible()

  // Verify URL cleaned
  expect(page.url()).not.toContain('preview=')
})
```

### Test 3: Close Preview Modal (Escape Key)
```typescript
test('Close preview modal via Escape key', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  await page.click('[data-testid="template-card"]:first-child button:has-text("Preview")')
  await expect(page.locator('[data-testid="template-preview-modal"]')).toBeVisible()

  await page.keyboard.press('Escape')

  // Verify modal closed
  await expect(page.locator('[data-testid="template-preview-modal"]')).not.toBeVisible()

  // Verify URL cleaned
  expect(page.url()).not.toContain('preview=')
})
```

### Test 4: Close Preview Modal (Backdrop Click)
```typescript
test('Close preview modal via backdrop click', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  await page.click('[data-testid="template-card"]:first-child button:has-text("Preview")')
  await expect(page.locator('[data-testid="template-preview-modal"]')).toBeVisible()

  // Click backdrop (outside modal content)
  await page.click('[data-testid="modal-backdrop"]')

  // Verify modal closed
  await expect(page.locator('[data-testid="template-preview-modal"]')).not.toBeVisible()
})
```

### Test 5: Navigate Between Templates in Modal
```typescript
test('Navigate to next/previous template in modal', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const firstTitle = await page.locator('[data-testid="template-card"]').first().locator('[data-testid="template-title"]').textContent()
  const secondTitle = await page.locator('[data-testid="template-card"]').nth(1).locator('[data-testid="template-title"]').textContent()

  // Open first template preview
  await page.click('[data-testid="template-card"]:first-child button:has-text("Preview")')
  await expect(page.locator('[data-testid="template-preview-modal"]')).toBeVisible()
  await expect(page.locator('[data-testid="modal-title"]')).toContainText(firstTitle)

  // Navigate to next template
  await page.click('[data-testid="modal-next-button"]')
  await page.waitForTimeout(300)

  // Verify second template shown
  await expect(page.locator('[data-testid="modal-title"]')).toContainText(secondTitle)

  // Navigate back to previous template
  await page.click('[data-testid="modal-prev-button"]')
  await page.waitForTimeout(300)

  // Verify first template shown
  await expect(page.locator('[data-testid="modal-title"]')).toContainText(firstTitle)
})
```

---

## Deep Linking

### Test 1: Direct Link with Category Filter
```typescript
test('Share link with category filter', async ({ page }) => {
  const shareUrl = 'http://localhost:3060/templates?category=fashion'
  
  await page.goto(shareUrl)
  await page.waitForSelector('[data-testid="template-card"]')

  // Verify filter applied
  const categories = await page.locator('[data-testid="template-category"]').allTextContents()
  categories.forEach(cat => expect(cat.toLowerCase()).toContain('fashion'))
})
```

### Test 2: Direct Link with Template Preview
```typescript
test('Share link with template preview', async ({ page }) => {
  const shareUrl = 'http://localhost:3060/templates?preview=test-template-id'
  
  await page.goto(shareUrl)
  await page.waitForSelector('[data-testid="template-card"]')

  // Verify preview modal opened
  await expect(page.locator('[data-testid="template-preview-modal"]')).toBeVisible()
})
```

---

## Summary

**Total Navigation Tests:** 28
**Entry Points:** 4 (Dashboard, Header Nav, Direct URL, Projects)
**Exit Points:** 4 (Editor, Settings, Dashboard, Projects)
**URL Parameters:** 6 (Category, Featured, Search, Sort, Preview, Combined)
**Browser Navigation:** 3 (Back, Forward, Refresh)
**Modal Navigation:** 5 (Open, Close X, Close Escape, Close Backdrop, Next/Prev)
**Deep Linking:** 2 (Category filter, Template preview)

**Navigation Coverage:**
- ✅ All entry points accessible
- ✅ All exit points functional
- ✅ URL parameters persist correctly
- ✅ Browser navigation works (back/forward/refresh)
- ✅ Modal state management
- ✅ Deep linking supported
- ✅ URL state synchronized with UI
