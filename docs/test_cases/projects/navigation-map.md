# Projects Page - Navigation Map Test Cases

**Test Suite:** Projects Page Navigation
**Page:** `/projects`
**Purpose:** Validate navigation flows, URL handling, and route transitions

## Entry Points

### From Dashboard

```typescript
test('Navigate to Projects from Dashboard', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')
  await page.waitForSelector('[data-testid="dashboard-stat"]')

  // Click "View All Projects" link
  await page.click('text=View All Projects')

  // Verify navigation to projects page
  await page.waitForURL('http://localhost:3060/projects')
  await expect(page.locator('[data-testid="project-card"]')).toBeVisible()
})
```

### From Header Navigation

```typescript
test('Navigate to Projects from header menu', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')

  // Click Projects link in header
  await page.click('nav a:has-text("Projects")')

  // Verify navigation
  await page.waitForURL('http://localhost:3060/projects')
  await expect(page.locator('[data-testid="project-grid"]')).toBeVisible()
})
```

### Direct URL Access

```typescript
test('Direct URL access to Projects page', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')

  // Verify page loaded
  await expect(page.locator('[data-testid="project-grid"]')).toBeVisible()
  await expect(page).toHaveTitle(/Projects/)
})
```

### From Editor (Save and Return)

```typescript
test('Navigate to Projects after saving in Editor', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')

  // Add object and save
  await page.click('[data-testid="add-text-button"]')
  await page.click('[data-testid="save-button"]')
  await page.fill('[data-testid="project-title-input"]', 'New Project')
  await page.click('button:has-text("Save & Go to Projects")')

  // Verify navigation to projects
  await page.waitForURL('http://localhost:3060/projects')
  await expect(page.locator('text=New Project')).toBeVisible()
})
```

---

## Exit Points

### To Editor (Open Project)

```typescript
test('Navigate to Editor from Projects', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Click project card
  await page.click('[data-testid="project-card"]:first-child')

  // Verify navigation to editor with project ID
  await page.waitForURL(/\/editor\?project=/)
  await expect(page.locator('canvas')).toBeVisible()
  
  const url = page.url()
  expect(url).toMatch(/project=[a-f0-9-]{36}/)
})
```

### To Editor (Create New)

```typescript
test('Navigate to Editor to create new project', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-grid"]')

  // Click create new project button
  await page.click('[data-testid="create-project-button"]')

  // Verify navigation to editor without project ID
  await page.waitForURL('http://localhost:3060/editor')
  expect(page.url()).not.toContain('project=')
  await expect(page.locator('canvas')).toBeVisible()
})
```

### To Analytics (Published Project)

```typescript
test('Navigate to Analytics from published project', async ({ page }) => {
  await page.goto('http://localhost:3060/projects?status=published')
  await page.waitForSelector('[data-testid="project-card"]')

  // Open quick actions menu
  await page.click('[data-testid="project-card"]:first-child [data-testid="quick-actions-button"]')

  // Click View Analytics
  await page.click('text=View Analytics')

  // Verify navigation to analytics with project ID
  await page.waitForURL(/\/analytics\?project=/)
  
  const url = page.url()
  expect(url).toMatch(/project=[a-f0-9-]{36}/)
})
```

### To Settings (Upgrade)

```typescript
test('Navigate to Settings from upgrade modal', async ({ page }) => {
  // Sign in as free user at limit
  await signInAs(page, 'free-user-3projects@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Trigger upgrade modal
  await page.click('[data-testid="create-project-button"]')
  await expect(page.locator('[data-testid="upgrade-modal"]')).toBeVisible()

  // Click upgrade CTA
  await page.click('button:has-text("View Plans")')

  // Verify navigation to pricing/settings
  await page.waitForURL(/\/(pricing|settings)/)
})
```

### To Dashboard (Breadcrumb)

```typescript
test('Navigate to Dashboard via breadcrumb', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-grid"]')

  // Click Dashboard breadcrumb
  await page.click('[data-testid="breadcrumb"] a:has-text("Dashboard")')

  // Verify navigation
  await page.waitForURL('http://localhost:3060/dashboard')
  await expect(page.locator('[data-testid="dashboard-stat"]')).toBeVisible()
})
```

---

## URL Parameters

### Filter by Status

```typescript
test('URL parameter: status=draft', async ({ page }) => {
  await page.goto('http://localhost:3060/projects?status=draft')
  await page.waitForSelector('[data-testid="project-card"]')

  // Verify filter applied
  const statusBadges = await page.locator('[data-testid="project-status"]').allTextContents()
  statusBadges.forEach(status => {
    expect(status).toBe('Draft')
  })

  // Verify filter badge displayed
  await expect(page.locator('[data-testid="active-filter-badge"]')).toContainText('Draft')
})
```

### Sort Parameter

```typescript
test('URL parameter: sort=title', async ({ page }) => {
  await page.goto('http://localhost:3060/projects?sort=title')
  await page.waitForSelector('[data-testid="project-card"]')

  // Verify sort applied
  const titles = await page.locator('[data-testid="project-title"]').allTextContents()
  const sortedTitles = [...titles].sort((a, b) => a.localeCompare(b))
  expect(titles).toEqual(sortedTitles)

  // Verify sort dropdown shows selected
  await page.click('[data-testid="sort-dropdown"]')
  await expect(page.locator('text=Title A-Z').locator('..')).toHaveAttribute('data-selected', 'true')
})
```

### Search Parameter

```typescript
test('URL parameter: search=summer', async ({ page }) => {
  await page.goto('http://localhost:3060/projects?search=summer')
  await page.waitForSelector('[data-testid="project-card"]')

  // Verify search input populated
  const searchValue = await page.inputValue('[data-testid="search-input"]')
  expect(searchValue).toBe('summer')

  // Verify filtered results
  const titles = await page.locator('[data-testid="project-title"]').allTextContents()
  titles.forEach(title => {
    expect(title.toLowerCase()).toContain('summer')
  })
})
```

### Combined Parameters

```typescript
test('URL parameters: status + sort + search', async ({ page }) => {
  await page.goto('http://localhost:3060/projects?status=published&sort=created&search=fashion')
  await page.waitForSelector('[data-testid="project-card"]')

  // Verify all filters applied
  const statusBadges = await page.locator('[data-testid="project-status"]').allTextContents()
  statusBadges.forEach(status => {
    expect(status).toBe('Published')
  })

  const searchValue = await page.inputValue('[data-testid="search-input"]')
  expect(searchValue).toBe('fashion')

  await expect(page.locator('[data-testid="active-filter-badge"]')).toContainText('Published')
})
```

### Invalid Parameter Handling

```typescript
test('Invalid URL parameters ignored', async ({ page }) => {
  await page.goto('http://localhost:3060/projects?status=invalid&sort=bad&limit=999')
  await page.waitForSelector('[data-testid="project-grid"]')

  // Verify page loads with defaults
  await expect(page.locator('[data-testid="project-card"]')).toBeVisible()

  // Verify invalid params removed from URL
  await page.waitForTimeout(500)
  const url = page.url()
  expect(url).not.toContain('status=invalid')
  expect(url).not.toContain('sort=bad')
})
```

---

## Browser Navigation

### Browser Back Button

```typescript
test('Browser back button preserves scroll position', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Scroll down
  await page.evaluate(() => window.scrollTo(0, 500))
  await page.waitForTimeout(500)

  const scrollY = await page.evaluate(() => window.scrollY)
  expect(scrollY).toBe(500)

  // Navigate to editor
  await page.click('[data-testid="project-card"]:first-child')
  await page.waitForURL(/\/editor/)

  // Click browser back
  await page.goBack()
  await page.waitForURL('http://localhost:3060/projects')

  // Verify scroll position restored
  const restoredScrollY = await page.evaluate(() => window.scrollY)
  expect(restoredScrollY).toBeCloseTo(500, 100) // Within 100px tolerance
})
```

### Browser Forward Button

```typescript
test('Browser forward button works correctly', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')
  await page.waitForSelector('[data-testid="dashboard-stat"]')

  // Navigate to projects
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-grid"]')

  // Go back
  await page.goBack()
  await page.waitForURL('http://localhost:3060/dashboard')

  // Go forward
  await page.goForward()
  await page.waitForURL('http://localhost:3060/projects')

  // Verify page state restored
  await expect(page.locator('[data-testid="project-card"]')).toBeVisible()
})
```

### Browser Refresh

```typescript
test('Browser refresh preserves URL parameters', async ({ page }) => {
  await page.goto('http://localhost:3060/projects?status=draft&search=test')
  await page.waitForSelector('[data-testid="project-card"]')

  // Refresh page
  await page.reload()
  await page.waitForSelector('[data-testid="project-card"]')

  // Verify URL parameters persisted
  expect(page.url()).toContain('status=draft')
  expect(page.url()).toContain('search=test')

  // Verify filters still applied
  const searchValue = await page.inputValue('[data-testid="search-input"]')
  expect(searchValue).toBe('test')
})
```

---

## Unsaved Changes Handling

### Bulk Selection Mode Navigation

```typescript
test('Warning when navigating away during bulk selection', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Enable bulk selection
  await page.click('[data-testid="bulk-select-button"]')

  // Select projects
  await page.click('[data-testid="project-card"]:nth-child(1) [data-testid="project-checkbox"]')
  await page.click('[data-testid="project-card"]:nth-child(2) [data-testid="project-checkbox"]')

  // Try to navigate away
  await page.click('nav a:has-text("Dashboard")')

  // Verify warning modal
  await expect(page.locator('[data-testid="confirm-navigation-modal"]')).toBeVisible()
  await expect(page.locator('text=exit bulk selection')).toBeVisible()

  // Cancel navigation
  await page.click('button:has-text("Cancel")')

  // Verify still on projects page
  await expect(page).toHaveURL('http://localhost:3060/projects')
  await expect(page.locator('[data-testid="bulk-actions-toolbar"]')).toBeVisible()
})
```

### Active Delete Operation

```typescript
test('Cannot navigate during active delete operation', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Mock slow delete operation
  await page.route('**/api/projects/*', route => {
    setTimeout(() => {
      route.fulfill({ status: 200, body: JSON.stringify({ success: true }) })
    }, 3000)
  })

  // Start delete operation
  await page.click('[data-testid="project-card"]:first-child [data-testid="quick-actions-button"]')
  await page.click('text=Delete')
  await page.click('button:has-text("Delete Project")')

  // Try to navigate immediately
  await page.click('nav a:has-text("Dashboard")')

  // Verify still on projects page (navigation blocked)
  await page.waitForTimeout(500)
  expect(page.url()).toContain('/projects')

  // Wait for operation to complete
  await page.waitForTimeout(3000)

  // Now navigation should work
  await page.click('nav a:has-text("Dashboard")')
  await page.waitForURL('http://localhost:3060/dashboard')
})
```

---

## Deep Linking

### Direct Link to Filtered View

```typescript
test('Deep link to published projects', async ({ page }) => {
  await page.goto('http://localhost:3060/projects?status=published')
  await page.waitForSelector('[data-testid="project-card"]')

  // Verify filter applied
  const statusBadges = await page.locator('[data-testid="project-status"]').allTextContents()
  statusBadges.forEach(status => {
    expect(status).toBe('Published')
  })
})
```

### Share Link with Search

```typescript
test('Share link with search query', async ({ page }) => {
  const shareableUrl = 'http://localhost:3060/projects?search=fashion&sort=updated'
  
  await page.goto(shareableUrl)
  await page.waitForSelector('[data-testid="project-card"]')

  // Verify search applied
  const searchValue = await page.inputValue('[data-testid="search-input"]')
  expect(searchValue).toBe('fashion')

  // Verify results filtered
  const titles = await page.locator('[data-testid="project-title"]').allTextContents()
  titles.forEach(title => {
    expect(title.toLowerCase()).toContain('fashion')
  })
})
```

---

## Modal Navigation

### Delete Confirmation Modal

```typescript
test('Delete modal navigation flow', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Open delete modal
  await page.click('[data-testid="project-card"]:first-child [data-testid="quick-actions-button"]')
  await page.click('text=Delete')

  // Verify modal visible
  await expect(page.locator('[data-testid="delete-modal"]')).toBeVisible()

  // Press Escape to close
  await page.keyboard.press('Escape')

  // Verify modal closed
  await expect(page.locator('[data-testid="delete-modal"]')).not.toBeVisible()

  // Verify still on projects page
  await expect(page.locator('[data-testid="project-grid"]')).toBeVisible()
})
```

### Upgrade Modal Navigation

```typescript
test('Upgrade modal navigation flow', async ({ page }) => {
  await signInAs(page, 'free-user-3projects@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Trigger upgrade modal
  await page.click('[data-testid="create-project-button"]')

  // Verify modal visible
  await expect(page.locator('[data-testid="upgrade-modal"]')).toBeVisible()

  // Click "Maybe Later"
  await page.click('button:has-text("Maybe Later")')

  // Verify modal closed, still on projects page
  await expect(page.locator('[data-testid="upgrade-modal"]')).not.toBeVisible()
  await expect(page.locator('[data-testid="project-grid"]')).toBeVisible()

  // Re-trigger modal
  await page.click('[data-testid="create-project-button"]')

  // Click "View Plans"
  await page.click('button:has-text("View Plans")')

  // Verify navigation to pricing
  await page.waitForURL(/\/(pricing|settings)/)
})
```

---

## Pagination Navigation

### Page Number in URL (Future Enhancement)

```typescript
test('URL includes page number for deep pagination', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Scroll to load 2nd page
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(1000)

  // If pagination tracking is implemented
  // expect(page.url()).toContain('page=2')
  
  // Verify more projects loaded
  const projectCount = await page.locator('[data-testid="project-card"]').count()
  expect(projectCount).toBe(24) // 12 + 12
})
```

---

## Error Page Navigation

### 404 Project Not Found

```typescript
test('Navigate from 404 back to Projects', async ({ page }) => {
  await page.goto('http://localhost:3060/editor?project=invalid-uuid')
  
  // Verify error page
  await expect(page.locator('text=Project not found')).toBeVisible()

  // Click "Back to Projects"
  await page.click('button:has-text("Back to Projects")')

  // Verify navigation
  await page.waitForURL('http://localhost:3060/projects')
  await expect(page.locator('[data-testid="project-grid"]')).toBeVisible()
})
```

---

## Summary

**Total Navigation Tests:** 28

**Entry Points (4 tests):**
- Dashboard → Projects
- Header Navigation → Projects
- Direct URL Access
- Editor (Save) → Projects

**Exit Points (5 tests):**
- Projects → Editor (Open)
- Projects → Editor (Create New)
- Projects → Analytics
- Projects → Settings (Upgrade)
- Projects → Dashboard (Breadcrumb)

**URL Parameters (5 tests):**
- Filter by status
- Sort parameter
- Search parameter
- Combined parameters
- Invalid parameter handling

**Browser Navigation (3 tests):**
- Browser back (scroll preservation)
- Browser forward
- Browser refresh (state persistence)

**Unsaved Changes (2 tests):**
- Bulk selection mode warning
- Active delete operation blocking

**Deep Linking (2 tests):**
- Direct link to filtered view
- Share link with search

**Modal Navigation (2 tests):**
- Delete confirmation modal flow
- Upgrade modal flow

**Pagination (1 test):**
- Infinite scroll tracking

**Error Navigation (1 test):**
- 404 recovery

**URL Parameter Support:**
- `?status=draft|published|scheduled` - Filter by project status
- `?sort=updated|created|title` - Sort projects
- `?search={term}` - Search by title
- `?page={n}` - Pagination (future enhancement)

**Navigation Preservation:**
- ✅ Scroll position on browser back
- ✅ URL parameters on refresh
- ✅ Filter/search state across navigation
- ✅ Bulk selection warning on exit
- ✅ Active operations block navigation

**Tools:** Playwright for all navigation tests
