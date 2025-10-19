# Templates Page - Green Path Test Cases

**Test Suite:** Templates Page Happy Path
**Page:** `/templates`
**Purpose:** Validate core user workflows under optimal conditions

## Test 1: View All Templates

```typescript
test('User views all templates on initial load', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const templateCards = page.locator('[data-testid="template-card"]')
  const count = await templateCards.count()

  expect(count).toBe(12) // Initial batch of 12 templates

  // Verify template cards have required elements
  const firstCard = templateCards.first()
  await expect(firstCard.locator('[data-testid="template-thumbnail"]')).toBeVisible()
  await expect(firstCard.locator('[data-testid="template-title"]')).toBeVisible()
  await expect(firstCard.locator('[data-testid="template-category"]')).toBeVisible()
  await expect(firstCard.locator('button:has-text("Preview")')).toBeVisible()
  await expect(firstCard.locator('button:has-text("Use Template")')).toBeVisible()

  // Verify URL is clean (no filters)
  expect(page.url()).toBe('http://localhost:3060/templates')
})
```

---

## Test 2: Filter Templates by Category

```typescript
test('User filters templates by category', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const initialCount = await page.locator('[data-testid="template-card"]').count()
  expect(initialCount).toBeGreaterThan(0)

  // Click "Sale" category filter
  await page.click('[data-testid="category-filter-sale"]')
  await page.waitForTimeout(500)

  // Verify filtered results
  const filteredCards = page.locator('[data-testid="template-card"]')
  const filteredCount = await filteredCards.count()
  expect(filteredCount).toBeGreaterThan(0)
  expect(filteredCount).toBeLessThanOrEqual(initialCount)

  // Verify all cards are "Sale" category
  const categories = await filteredCards.locator('[data-testid="template-category"]').allTextContents()
  categories.forEach(category => {
    expect(category.toLowerCase()).toContain('sale')
  })

  // Verify URL updated
  expect(page.url()).toContain('category=sale')

  // Verify active filter badge
  await expect(page.locator('[data-testid="active-filter-badge"]')).toContainText('Sale')
})
```

---

## Test 3: Search Templates

```typescript
test('User searches for templates by keyword', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const initialCount = await page.locator('[data-testid="template-card"]').count()

  // Search for "summer"
  await page.fill('[data-testid="search-input"]', 'summer')
  await page.waitForTimeout(500) // Debounce 300ms

  await page.waitForSelector('[data-testid="template-card"]')

  const searchResults = page.locator('[data-testid="template-card"]')
  const resultCount = await searchResults.count()
  expect(resultCount).toBeGreaterThan(0)

  // Verify results contain search term in title or description
  const titles = await searchResults.locator('[data-testid="template-title"]').allTextContents()
  const hasMatch = titles.some(title => title.toLowerCase().includes('summer'))
  expect(hasMatch).toBe(true)

  // Verify URL updated
  expect(page.url()).toContain('search=summer')

  // Verify result count displayed
  await expect(page.locator('text=/\\d+ templates? found/')).toBeVisible()
})
```

---

## Test 4: Sort Templates by Popularity

```typescript
test('User sorts templates by popularity', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  // Get initial order (default: popular)
  const initialTitles = await page.locator('[data-testid="template-title"]').allTextContents()

  // Change sort to "Newest"
  await page.click('[data-testid="sort-dropdown"]')
  await page.click('text=Newest')
  await page.waitForTimeout(500)

  const newestTitles = await page.locator('[data-testid="template-title"]').allTextContents()
  expect(newestTitles).not.toEqual(initialTitles)

  // Change back to "Popular"
  await page.click('[data-testid="sort-dropdown"]')
  await page.click('text=Popular')
  await page.waitForTimeout(500)

  const popularTitles = await page.locator('[data-testid="template-title"]').allTextContents()
  expect(popularTitles).toEqual(initialTitles)

  // Verify URL updated
  expect(page.url()).toContain('sort=popular')
})
```

---

## Test 5: Preview Template in Modal

```typescript
test('User previews template in modal', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const firstCard = page.locator('[data-testid="template-card"]').first()
  const templateTitle = await firstCard.locator('[data-testid="template-title"]').textContent()

  // Click "Preview" button
  await firstCard.locator('button:has-text("Preview")').click()

  // Verify modal opened
  const modal = page.locator('[data-testid="template-preview-modal"]')
  await expect(modal).toBeVisible()

  // Verify modal content
  await expect(modal.locator('[data-testid="modal-title"]')).toContainText(templateTitle)
  await expect(modal.locator('[data-testid="preview-image"]')).toBeVisible()
  await expect(modal.locator('[data-testid="template-description"]')).toBeVisible()
  await expect(modal.locator('[data-testid="template-details"]')).toBeVisible()
  await expect(modal.locator('button:has-text("Use Template")')).toBeVisible()

  // Verify URL updated with preview parameter
  expect(page.url()).toContain('preview=')

  // Close modal
  await page.click('[data-testid="close-modal-button"]')
  await expect(modal).not.toBeVisible()

  // Verify URL cleaned
  expect(page.url()).not.toContain('preview=')
})
```

---

## Test 6: Use Template (Create Project)

```typescript
test('User creates project from template', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const firstCard = page.locator('[data-testid="template-card"]').first()
  const templateTitle = await firstCard.locator('[data-testid="template-title"]').textContent()

  // Click "Use Template" button
  await firstCard.locator('button:has-text("Use Template")').click()

  // Wait for project creation
  await page.waitForURL(/\/editor\?project=/, { timeout: 5000 })

  // Verify navigated to editor
  expect(page.url()).toContain('/editor?project=')

  // Verify canvas loaded with template
  await page.waitForSelector('canvas')

  const objectCount = await page.evaluate(() => {
    const canvas = window.canvas
    return canvas?.getObjects().length || 0
  })
  expect(objectCount).toBeGreaterThan(0)

  // Verify success toast
  await expect(page.locator('[role="alert"]')).toContainText('Template applied')

  // Verify project title contains template name
  const projectTitle = await page.locator('[data-testid="project-title-display"]').textContent()
  expect(projectTitle).toContain(templateTitle)
  expect(projectTitle).toContain('(Copy)')
})
```

---

## Test 7: View Featured Templates

```typescript
test('User views featured templates only', async ({ page }) => {
  await page.goto('http://localhost:3060/templates?featured=true')
  await page.waitForSelector('[data-testid="template-card"]')

  const templateCards = page.locator('[data-testid="template-card"]')
  const count = await templateCards.count()
  expect(count).toBeGreaterThan(0)

  // Verify all cards have featured badge
  for (let i = 0; i < Math.min(count, 5); i++) {
    const card = templateCards.nth(i)
    await expect(card.locator('[data-testid="featured-badge"]')).toBeVisible()
  }

  // Verify URL parameter
  expect(page.url()).toContain('featured=true')

  // Verify active filter badge
  await expect(page.locator('[data-testid="active-filter-badge"]')).toContainText('Featured')
})
```

---

## Test 8: Infinite Scroll Load More

```typescript
test('User scrolls to load more templates', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const initialCount = await page.locator('[data-testid="template-card"]').count()
  expect(initialCount).toBe(12) // Initial batch

  // Scroll to bottom
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))

  // Wait for loader
  await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible()

  // Wait for new templates
  await page.waitForSelector(`[data-testid="template-card"]:nth-child(${initialCount + 1})`, { timeout: 2000 })

  const newCount = await page.locator('[data-testid="template-card"]').count()
  expect(newCount).toBe(24) // Initial 12 + next 12

  // Verify no duplicate templates
  const templateIds = await page.locator('[data-testid="template-card"]').evaluateAll(cards => 
    cards.map(card => card.getAttribute('data-template-id'))
  )
  const uniqueIds = new Set(templateIds)
  expect(uniqueIds.size).toBe(templateIds.length)
})
```

---

## Test 9: Like Template

```typescript
test('User likes a template', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const firstCard = page.locator('[data-testid="template-card"]').first()
  
  // Get initial like count
  const initialLikes = await firstCard.locator('[data-testid="like-count"]').textContent()
  const initialLikeCount = parseInt(initialLikes.replace(/[^\d]/g, ''))

  // Click like button
  await firstCard.locator('[data-testid="like-button"]').click()

  // Verify like count incremented
  await page.waitForTimeout(500)
  const newLikes = await firstCard.locator('[data-testid="like-count"]').textContent()
  const newLikeCount = parseInt(newLikes.replace(/[^\d]/g, ''))
  expect(newLikeCount).toBe(initialLikeCount + 1)

  // Verify button state changed (filled heart)
  await expect(firstCard.locator('[data-testid="like-button"]')).toHaveClass(/liked/)
})
```

---

## Test 10: Navigate from Dashboard to Templates

```typescript
test('User navigates from dashboard to templates', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')
  await page.waitForSelector('[data-testid="dashboard-stat"]')

  // Click "Browse Templates" link
  await page.click('text=Browse Templates')

  await page.waitForURL('http://localhost:3060/templates')
  await expect(page.locator('[data-testid="template-card"]')).toBeVisible()
})
```

---

## Test 11: Clear Search and Filters

```typescript
test('User clears search and filters', async ({ page }) => {
  await page.goto('http://localhost:3060/templates?category=sale&search=summer')
  await page.waitForSelector('[data-testid="template-card"]')

  // Verify active filters
  await expect(page.locator('[data-testid="active-filter-badge"]')).toHaveCount(2)

  // Click "Clear All" button
  await page.click('[data-testid="clear-filters-button"]')
  await page.waitForTimeout(500)

  // Verify filters cleared
  expect(page.url()).toBe('http://localhost:3060/templates')
  await expect(page.locator('[data-testid="active-filter-badge"]')).not.toBeVisible()

  // Verify all templates shown
  const count = await page.locator('[data-testid="template-card"]').count()
  expect(count).toBe(12) // Back to initial batch
})
```

---

## Test 12: Empty State (No Templates Found)

```typescript
test('User sees empty state when no templates match search', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  // Search for non-existent term
  await page.fill('[data-testid="search-input"]', 'xyzabc123nonexistent')
  await page.waitForTimeout(500)

  // Verify empty state
  await expect(page.locator('[data-testid="empty-state"]')).toBeVisible()
  await expect(page.locator('text=No templates found')).toBeVisible()
  await expect(page.locator('text=Try adjusting your search')).toBeVisible()

  // Verify "Clear Search" button
  await expect(page.locator('button:has-text("Clear Search")')).toBeVisible()

  // Click clear search
  await page.click('button:has-text("Clear Search")')
  await page.waitForTimeout(500)

  // Verify templates reappear
  await expect(page.locator('[data-testid="template-card"]')).toBeVisible()
})
```

---

## Summary

**Total Green Path Tests:** 12
- View all templates (initial load)
- Filter by category (Sale category)
- Search templates (keyword search)
- Sort templates (Popular, Newest)
- Preview template (modal open/close)
- Use template (create project from template)
- View featured templates (featured filter)
- Infinite scroll (load next batch)
- Like template (increment like count)
- Navigate from dashboard (entry point)
- Clear filters (reset to default)
- Empty state (no results found)

**Expected User Flows:**
1. Browse → Filter → Preview → Use Template ✅
2. Dashboard → Templates → Search → Use Template ✅
3. Templates → Featured → Preview → Use Template ✅
4. Templates → Scroll → Load More → Use Template ✅
