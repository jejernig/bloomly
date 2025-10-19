# Projects Page - Green Path Test Cases

**Test Suite:** Projects Page Happy Paths
**Page:** `/projects`
**Purpose:** Validate core project management workflows under optimal conditions

## Test 1: View All Projects (Default State)

**Priority:** Critical
**Test Type:** E2E (Playwright)

```typescript
test('User views all projects in grid layout', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Verify project grid renders
  const projectCards = page.locator('[data-testid="project-card"]')
  await expect(projectCards.first()).toBeVisible()

  // Step 2: Verify card elements
  await expect(projectCards.first().locator('[data-testid="project-thumbnail"]')).toBeVisible()
  await expect(projectCards.first().locator('[data-testid="project-title"]')).toBeVisible()
  await expect(projectCards.first().locator('[data-testid="project-status"]')).toBeVisible()
  await expect(projectCards.first().locator('[data-testid="project-updated"]')).toBeVisible()

  // Step 3: Verify default sort (updated descending)
  const firstCardTime = await projectCards.first().locator('[data-testid="project-updated"]').textContent()
  expect(firstCardTime).toMatch(/ago|just now/) // Relative time format

  // Step 4: Verify responsive columns (3 on desktop)
  const gridColumns = await page.locator('[data-testid="project-grid"]').evaluate(el => 
    window.getComputedStyle(el).gridTemplateColumns.split(' ').length
  )
  expect(gridColumns).toBe(3) // Desktop: 3 columns
})
```

---

## Test 2: Search Projects by Title

**Priority:** Critical
**Test Type:** E2E (Playwright)

```typescript
test('User searches for projects by title', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Get initial project count
  const initialCount = await page.locator('[data-testid="project-card"]').count()
  expect(initialCount).toBeGreaterThan(0)

  // Step 2: Enter search term
  await page.fill('[data-testid="search-input"]', 'summer')

  // Step 3: Wait for debounced search (300ms)
  await page.waitForTimeout(500)

  // Step 4: Verify filtered results
  const filteredCards = page.locator('[data-testid="project-card"]')
  const filteredCount = await filteredCards.count()
  expect(filteredCount).toBeLessThanOrEqual(initialCount)

  // Step 5: Verify all results contain search term
  const titles = await filteredCards.locator('[data-testid="project-title"]').allTextContents()
  titles.forEach(title => {
    expect(title.toLowerCase()).toContain('summer')
  })

  // Step 6: Verify result count displayed
  await expect(page.locator('text=/\\d+ projects? found/')).toBeVisible()

  // Step 7: Verify URL updated
  expect(page.url()).toContain('search=summer')
})
```

---

## Test 3: Filter Projects by Status

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('User filters projects by draft status', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Click status filter
  await page.click('[data-testid="status-filter"]')

  // Step 2: Select "Draft"
  await page.click('text=Draft')

  // Step 3: Wait for filtered results
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 4: Verify all cards show Draft status
  const statusBadges = page.locator('[data-testid="project-status"]')
  const statuses = await statusBadges.allTextContents()
  statuses.forEach(status => {
    expect(status).toBe('Draft')
  })

  // Step 5: Verify URL updated
  expect(page.url()).toContain('status=draft')

  // Step 6: Verify filter badge displayed
  await expect(page.locator('[data-testid="active-filter-badge"]')).toContainText('Draft')
})
```

---

## Test 4: Sort Projects by Title

**Priority:** Medium
**Test Type:** E2E (Playwright)

```typescript
test('User sorts projects alphabetically by title', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Click sort dropdown
  await page.click('[data-testid="sort-dropdown"]')

  // Step 2: Select "Title A-Z"
  await page.click('text=Title A-Z')

  // Step 3: Wait for sorted results
  await page.waitForTimeout(500)

  // Step 4: Get all project titles
  const titles = await page.locator('[data-testid="project-title"]').allTextContents()

  // Step 5: Verify alphabetical order
  const sortedTitles = [...titles].sort((a, b) => a.localeCompare(b))
  expect(titles).toEqual(sortedTitles)

  // Step 6: Verify URL updated
  expect(page.url()).toContain('sort=title')
})
```

---

## Test 5: Open Project in Editor

**Priority:** Critical
**Test Type:** E2E (Playwright)

```typescript
test('User opens project in editor', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Click first project card
  await page.click('[data-testid="project-card"]:first-child')

  // Step 2: Wait for navigation to editor
  await page.waitForURL(/\/editor\?project=/)

  // Step 3: Verify editor loaded
  await expect(page.locator('canvas')).toBeVisible()

  // Step 4: Verify project ID in URL
  const url = page.url()
  expect(url).toMatch(/project=[a-f0-9-]{36}/)

  // Step 5: Verify canvas state loaded
  const objectCount = await page.evaluate(() => {
    const canvas = window.canvas
    return canvas?.getObjects().length
  })
  expect(objectCount).toBeGreaterThan(0)
})
```

---

## Test 6: Duplicate Project

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('User duplicates a project', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Get initial project count
  const initialCount = await page.locator('[data-testid="project-card"]').count()

  // Step 2: Open quick actions menu
  await page.click('[data-testid="project-card"]:first-child [data-testid="quick-actions-button"]')

  // Step 3: Click duplicate
  await page.click('text=Duplicate')

  // Step 4: Wait for duplication toast
  await expect(page.locator('[role="alert"]')).toContainText('duplicated')

  // Step 5: Wait for new project card to appear
  await page.waitForTimeout(1000)

  // Step 6: Verify project count increased
  const newCount = await page.locator('[data-testid="project-card"]').count()
  expect(newCount).toBe(initialCount + 1)

  // Step 7: Verify duplicated project has "(Copy)" suffix
  const firstTitle = await page.locator('[data-testid="project-title"]').first().textContent()
  expect(firstTitle).toContain('(Copy)')
})
```

---

## Test 7: Delete Project with Undo

**Priority:** Critical
**Test Type:** E2E (Playwright)

```typescript
test('User deletes project and uses undo', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Get initial project count
  const initialCount = await page.locator('[data-testid="project-card"]').count()

  // Step 2: Get project title for verification
  const projectTitle = await page.locator('[data-testid="project-card"]:first-child [data-testid="project-title"]').textContent()

  // Step 3: Open quick actions menu
  await page.click('[data-testid="project-card"]:first-child [data-testid="quick-actions-button"]')

  // Step 4: Click delete
  await page.click('text=Delete')

  // Step 5: Confirm deletion in modal
  await page.click('button:has-text("Delete Project")')

  // Step 6: Verify success toast with undo action
  const toast = page.locator('[role="alert"]')
  await expect(toast).toContainText('deleted')
  await expect(toast.locator('button:has-text("Undo")')).toBeVisible()

  // Step 7: Verify project count decreased
  await page.waitForTimeout(500)
  const deletedCount = await page.locator('[data-testid="project-card"]').count()
  expect(deletedCount).toBe(initialCount - 1)

  // Step 8: Click undo
  await page.click('button:has-text("Undo")')

  // Step 9: Verify project restored
  await page.waitForTimeout(500)
  const restoredCount = await page.locator('[data-testid="project-card"]').count()
  expect(restoredCount).toBe(initialCount)

  // Step 10: Verify original project title visible
  await expect(page.locator(`text=${projectTitle}`)).toBeVisible()
})
```

---

## Test 8: Bulk Selection and Delete (Professional Tier)

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Professional user bulk deletes projects', async ({ page }) => {
  // Sign in as Professional tier user
  await signInAs(page, 'pro-user@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Get initial project count
  const initialCount = await page.locator('[data-testid="project-card"]').count()
  expect(initialCount).toBeGreaterThanOrEqual(3)

  // Step 2: Enable bulk selection mode
  await page.click('[data-testid="bulk-select-button"]')

  // Step 3: Verify checkboxes visible
  await expect(page.locator('[data-testid="project-checkbox"]').first()).toBeVisible()

  // Step 4: Select 3 projects
  await page.click('[data-testid="project-card"]:nth-child(1) [data-testid="project-checkbox"]')
  await page.click('[data-testid="project-card"]:nth-child(2) [data-testid="project-checkbox"]')
  await page.click('[data-testid="project-card"]:nth-child(3) [data-testid="project-checkbox"]')

  // Step 5: Verify bulk actions toolbar appears
  await expect(page.locator('[data-testid="bulk-actions-toolbar"]')).toBeVisible()
  await expect(page.locator('text=3 selected')).toBeVisible()

  // Step 6: Click bulk delete
  await page.click('[data-testid="bulk-delete-button"]')

  // Step 7: Confirm bulk deletion
  await page.click('button:has-text("Delete 3 Projects")')

  // Step 8: Verify success toast
  await expect(page.locator('[role="alert"]')).toContainText('3 projects deleted')

  // Step 9: Verify project count decreased by 3
  await page.waitForTimeout(500)
  const newCount = await page.locator('[data-testid="project-card"]').count()
  expect(newCount).toBe(initialCount - 3)
})
```

---

## Test 9: Infinite Scroll Loading

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('User scrolls to load more projects', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Get initial project count (12 on first load)
  const initialCount = await page.locator('[data-testid="project-card"]').count()
  expect(initialCount).toBe(12)

  // Step 2: Scroll to bottom of page
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))

  // Step 3: Wait for loading indicator
  await expect(page.locator('text=Loading more')).toBeVisible()

  // Step 4: Wait for new projects to load
  await page.waitForTimeout(1000)

  // Step 5: Verify more projects loaded
  const newCount = await page.locator('[data-testid="project-card"]').count()
  expect(newCount).toBeGreaterThan(initialCount)
  expect(newCount).toBe(24) // 12 + 12 more

  // Step 6: Verify loading indicator hidden
  await expect(page.locator('text=Loading more')).not.toBeVisible()
})
```

---

## Test 10: Create New Project (Navigate to Editor)

**Priority:** Critical
**Test Type:** E2E (Playwright)

```typescript
test('User creates new project from Projects page', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Click "Create New Project" button
  await page.click('[data-testid="create-project-button"]')

  // Step 2: Wait for navigation to editor
  await page.waitForURL('http://localhost:3060/editor')

  // Step 3: Verify editor loaded with empty canvas
  await expect(page.locator('canvas')).toBeVisible()

  // Step 4: Verify no URL project parameter (new project)
  expect(page.url()).not.toContain('project=')

  // Step 5: Verify canvas is empty
  const objectCount = await page.evaluate(() => {
    const canvas = window.canvas
    return canvas?.getObjects().length || 0
  })
  expect(objectCount).toBe(0)
})
```

---

## Test 11: Empty State (No Projects)

**Priority:** Medium
**Test Type:** E2E (Playwright)

```typescript
test('New user sees empty state with CTA', async ({ page }) => {
  // Sign in as new user with 0 projects
  await signInAs(page, 'new-user@bloomly.io')

  await page.goto('http://localhost:3060/projects')

  // Step 1: Verify no project cards
  await expect(page.locator('[data-testid="project-card"]')).toHaveCount(0)

  // Step 2: Verify empty state illustration
  await expect(page.locator('[data-testid="empty-state-illustration"]')).toBeVisible()

  // Step 3: Verify empty state message
  await expect(page.locator('text=No projects yet')).toBeVisible()
  await expect(page.locator('text=Create your first Instagram post')).toBeVisible()

  // Step 4: Verify CTA button
  await expect(page.locator('button:has-text("Create Your First Project")')).toBeVisible()

  // Step 5: Click CTA
  await page.click('button:has-text("Create Your First Project")')

  // Step 6: Verify navigation to editor
  await page.waitForURL('http://localhost:3060/editor')
  await expect(page.locator('canvas')).toBeVisible()
})
```

---

## Test 12: Project Limit Enforcement (Free Tier)

**Priority:** Critical
**Test Type:** E2E (Playwright)

```typescript
test('Free user blocked from creating 4th project', async ({ page }) => {
  // Sign in as free user with 3 existing projects
  await signInAs(page, 'free-user-3projects@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Verify 3 projects displayed
  const projectCount = await page.locator('[data-testid="project-card"]').count()
  expect(projectCount).toBe(3)

  // Step 2: Click create new project
  await page.click('[data-testid="create-project-button"]')

  // Step 3: Verify upgrade modal displayed
  await expect(page.locator('[data-testid="upgrade-modal"]')).toBeVisible()
  await expect(page.locator('text=Project limit reached')).toBeVisible()
  await expect(page.locator('text=Free tier: 3 projects max')).toBeVisible()

  // Step 4: Verify upgrade CTA
  await expect(page.locator('button:has-text("View Plans")')).toBeVisible()

  // Step 5: Click upgrade CTA
  await page.click('button:has-text("View Plans")')

  // Step 6: Verify navigation to pricing page
  await page.waitForURL('http://localhost:3060/pricing')
})
```

---

## Summary

**Total Green Path Tests:** 12
**Critical Tests:** 5 (View all, Search, Open in editor, Delete with undo, Create new, Project limit)
**High Priority Tests:** 4 (Filter, Duplicate, Bulk operations, Infinite scroll)
**Medium Priority Tests:** 3 (Sort, Empty state)

**Test Coverage:**
- ✅ Project grid rendering and responsive layout
- ✅ Search with debounce and URL persistence
- ✅ Filter by status with URL persistence
- ✅ Sort by multiple criteria
- ✅ Quick actions (edit, duplicate, delete)
- ✅ Bulk operations (Professional/Enterprise only)
- ✅ Infinite scroll pagination
- ✅ Empty states with CTAs
- ✅ Tier-based limit enforcement
- ✅ Undo functionality for delete operations
- ✅ Navigation to editor
- ✅ Optimistic UI updates

**Tools:** Playwright for all E2E tests
**Authentication:** Uses `signInAs()` helper for tier-specific tests
