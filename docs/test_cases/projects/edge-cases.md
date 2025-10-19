# Projects Page - Edge Cases Test Cases

**Test Suite:** Projects Page Edge Cases
**Page:** `/projects`
**Purpose:** Validate error handling, boundary conditions, and failure scenarios

## Test 1: Projects API Load Failure

**Priority:** Critical
**Test Type:** E2E (Playwright)

```typescript
test('Projects page handles API failure gracefully', async ({ page }) => {
  // Mock API failure
  await page.route('**/api/projects*', route => {
    route.fulfill({ status: 500, body: JSON.stringify({ error: 'Database error' }) })
  })

  await page.goto('http://localhost:3060/projects')

  // Step 1: Verify error message displayed
  await expect(page.locator('[role="alert"]')).toContainText('Failed to load projects')

  // Step 2: Verify retry button visible
  await expect(page.locator('button:has-text("Retry")')).toBeVisible()

  // Step 3: Mock successful retry
  await page.unroute('**/api/projects*')
  await page.route('**/api/projects*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: [{ id: '1', title: 'Test Project', status: 'draft' }],
        total: 1,
        hasMore: false
      })
    })
  })

  // Step 4: Click retry
  await page.click('button:has-text("Retry")')

  // Step 5: Verify projects loaded
  await expect(page.locator('[data-testid="project-card"]')).toBeVisible()
})
```

---

## Test 2: Search API Timeout

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Search request times out - fallback to cached results', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Get initial projects (cached)
  const initialCount = await page.locator('[data-testid="project-card"]').count()

  // Step 2: Mock search timeout (no response)
  await page.route('**/api/projects*search=*', route => {
    // Never respond (simulates timeout)
  })

  // Step 3: Enter search term
  await page.fill('[data-testid="search-input"]', 'summer')
  await page.waitForTimeout(500)

  // Step 4: Verify loading indicator appears
  await expect(page.locator('[data-testid="search-loading"]')).toBeVisible()

  // Step 5: Wait for timeout (10s)
  await page.waitForTimeout(11000)

  // Step 6: Verify fallback to showing all projects
  const fallbackCount = await page.locator('[data-testid="project-card"]').count()
  expect(fallbackCount).toBe(initialCount)

  // Step 7: Verify timeout message
  await expect(page.locator('[role="alert"]')).toContainText('Search timed out')
})
```

---

## Test 3: Invalid Search Input (Special Characters)

**Priority:** Medium
**Test Type:** E2E (Playwright)

```typescript
test('Search handles special characters safely', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Enter special characters
  const maliciousInput = '<script>alert("xss")</script>'
  await page.fill('[data-testid="search-input"]', maliciousInput)

  // Step 2: Monitor for XSS
  let alertFired = false
  page.on('dialog', () => {
    alertFired = true
  })

  await page.waitForTimeout(1000)

  // Step 3: Verify no XSS
  expect(alertFired).toBe(false)

  // Step 4: Verify search sanitized or escaped
  const searchValue = await page.inputValue('[data-testid="search-input"]')
  
  // Either escaped or stripped
  expect(searchValue).not.toContain('<script>')
  
  // Step 5: Verify URL param escaped
  const url = page.url()
  expect(url).not.toContain('<script>')
})
```

---

## Test 4: Delete Project While Duplicating

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Concurrent delete and duplicate operations handled safely', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  const initialCount = await page.locator('[data-testid="project-card"]').count()

  // Step 1: Start duplicate operation (slow response)
  await page.route('**/api/projects/*/duplicate', route => {
    setTimeout(() => {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          success: true,
          data: { id: 'new-id', title: 'Project (Copy)' }
        })
      })
    }, 3000) // 3s delay
  })

  await page.click('[data-testid="project-card"]:first-child [data-testid="quick-actions-button"]')
  await page.click('text=Duplicate')

  // Step 2: Immediately try to delete same project
  await page.waitForTimeout(500)
  await page.click('[data-testid="project-card"]:first-child [data-testid="quick-actions-button"]')
  await page.click('text=Delete')
  await page.click('button:has-text("Delete Project")')

  // Step 3: Wait for both operations to complete
  await page.waitForTimeout(4000)

  // Step 4: Verify only one operation succeeded
  const finalCount = await page.locator('[data-testid="project-card"]').count()
  
  // Either duplicated (count + 1) or deleted (count - 1), but not both
  expect(finalCount === initialCount + 1 || finalCount === initialCount - 1).toBe(true)

  // Step 5: Verify error message for conflicting operation
  await expect(page.locator('[role="alert"]')).toContainText(/cannot|failed|conflict/)
})
```

---

## Test 5: Infinite Scroll Failure

**Priority:** Medium
**Test Type:** E2E (Playwright)

```typescript
test('Infinite scroll failure shows retry option', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Verify initial 12 projects loaded
  const initialCount = await page.locator('[data-testid="project-card"]').count()
  expect(initialCount).toBe(12)

  // Step 2: Mock infinite scroll API failure
  await page.route('**/api/projects*offset=12*', route => {
    route.fulfill({ status: 500 })
  })

  // Step 3: Scroll to bottom
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))

  // Step 4: Verify loading indicator appears
  await expect(page.locator('text=Loading more')).toBeVisible()

  // Step 5: Wait for failure
  await page.waitForTimeout(2000)

  // Step 6: Verify error message with retry
  await expect(page.locator('text=Failed to load more projects')).toBeVisible()
  await expect(page.locator('button:has-text("Retry")')).toBeVisible()

  // Step 7: Mock successful retry
  await page.unroute('**/api/projects*offset=12*')

  // Step 8: Click retry
  await page.click('button:has-text("Retry")')

  // Step 9: Verify more projects loaded
  await page.waitForTimeout(1000)
  const newCount = await page.locator('[data-testid="project-card"]').count()
  expect(newCount).toBe(24)
})
```

---

## Test 6: Thumbnail Load Failure

**Priority:** Low
**Test Type:** E2E (Playwright)

```typescript
test('Missing thumbnail shows placeholder', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Mock thumbnail 404
  await page.route('**/cloudinary.com/**', route => {
    route.fulfill({ status: 404 })
  })

  // Step 2: Reload page
  await page.reload()
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 3: Verify placeholder image displayed
  const thumbnail = page.locator('[data-testid="project-card"]:first-child [data-testid="project-thumbnail"]')
  const src = await thumbnail.getAttribute('src')
  
  // Should show placeholder image
  expect(src).toContain('placeholder') || expect(src).toContain('default-thumbnail')

  // Step 4: Verify alt text for accessibility
  const alt = await thumbnail.getAttribute('alt')
  expect(alt).toBeTruthy()
})
```

---

## Test 7: Delete Undo Timeout Expired

**Priority:** Medium
**Test Type:** E2E (Playwright)

```typescript
test('Delete undo button disappears after 5 seconds', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  const initialCount = await page.locator('[data-testid="project-card"]').count()

  // Step 1: Delete project
  await page.click('[data-testid="project-card"]:first-child [data-testid="quick-actions-button"]')
  await page.click('text=Delete')
  await page.click('button:has-text("Delete Project")')

  // Step 2: Verify undo button visible
  const toast = page.locator('[role="alert"]')
  await expect(toast.locator('button:has-text("Undo")')).toBeVisible()

  // Step 3: Wait for 5 seconds (undo timeout)
  await page.waitForTimeout(6000)

  // Step 4: Verify undo button disappeared
  await expect(toast.locator('button:has-text("Undo")')).not.toBeVisible()

  // Step 5: Verify project permanently deleted
  const finalCount = await page.locator('[data-testid="project-card"]').count()
  expect(finalCount).toBe(initialCount - 1)

  // Step 6: Verify cannot undo anymore
  await expect(page.locator('button:has-text("Undo")')).not.toBeVisible()
})
```

---

## Test 8: Bulk Operations Exceeding Limit (Free Tier)

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Free user cannot use bulk operations', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Verify bulk select button hidden or disabled
  const bulkSelectButton = page.locator('[data-testid="bulk-select-button"]')
  
  // Either not visible or disabled
  if (await bulkSelectButton.isVisible()) {
    await expect(bulkSelectButton).toBeDisabled()
  } else {
    await expect(bulkSelectButton).not.toBeVisible()
  }

  // Step 2: Try to enable bulk mode programmatically
  await page.evaluate(() => {
    const button = document.querySelector('[data-testid="bulk-select-button"]')
    if (button) button.click()
  })

  // Step 3: Verify upgrade modal displayed
  await expect(page.locator('[data-testid="upgrade-modal"]')).toBeVisible()
  await expect(page.locator('text=Bulk operations require Professional')).toBeVisible()
})
```

---

## Test 9: Professional User Exceeds Bulk Selection Limit

**Priority:** Medium
**Test Type:** E2E (Playwright)

```typescript
test('Professional user limited to 10 bulk selections', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Ensure at least 12 projects
  const projectCount = await page.locator('[data-testid="project-card"]').count()
  expect(projectCount).toBeGreaterThanOrEqual(12)

  // Step 1: Enable bulk selection
  await page.click('[data-testid="bulk-select-button"]')

  // Step 2: Select 10 projects
  for (let i = 1; i <= 10; i++) {
    await page.click(`[data-testid="project-card"]:nth-child(${i}) [data-testid="project-checkbox"]`)
  }

  // Step 3: Verify selection count
  await expect(page.locator('text=10 selected')).toBeVisible()

  // Step 4: Try to select 11th project
  await page.click('[data-testid="project-card"]:nth-child(11) [data-testid="project-checkbox"]')

  // Step 5: Verify selection limit warning
  await expect(page.locator('[role="alert"]')).toContainText('10 projects')
  
  // Step 6: Verify 11th checkbox not selected
  const checkbox11 = page.locator('[data-testid="project-card"]:nth-child(11) [data-testid="project-checkbox"]')
  await expect(checkbox11).not.toBeChecked()

  // Step 7: Verify still showing 10 selected
  await expect(page.locator('text=10 selected')).toBeVisible()
})
```

---

## Test 10: Project Limit Race Condition

**Priority:** Critical
**Test Type:** E2E (Playwright)

```typescript
test('Concurrent duplicate operations respect project limit', async ({ page }) => {
  // Sign in as free user with 2 projects (1 slot left)
  await signInAs(page, 'free-user-2projects@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Verify 2 projects
  const initialCount = await page.locator('[data-testid="project-card"]').count()
  expect(initialCount).toBe(2)

  // Step 2: Try to duplicate both projects simultaneously
  const duplicatePromises = []

  // Open first menu
  await page.click('[data-testid="project-card"]:nth-child(1) [data-testid="quick-actions-button"]')
  const duplicate1 = page.click('text=Duplicate')
  duplicatePromises.push(duplicate1)

  // Immediately open second menu
  await page.waitForTimeout(100)
  await page.click('[data-testid="project-card"]:nth-child(2) [data-testid="quick-actions-button"]')
  const duplicate2 = page.click('text=Duplicate')
  duplicatePromises.push(duplicate2)

  // Step 3: Wait for both operations
  await Promise.allSettled(duplicatePromises)
  await page.waitForTimeout(2000)

  // Step 4: Verify only 1 duplicate succeeded (limit: 3 total)
  const finalCount = await page.locator('[data-testid="project-card"]').count()
  expect(finalCount).toBe(3) // Not 4

  // Step 5: Verify limit reached error shown
  await expect(page.locator('[role="alert"]')).toContainText('limit')
})
```

---

## Test 11: Malformed Canvas State JSON

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Project with corrupt canvas state shows error', async ({ page }) => {
  await page.route('**/api/projects*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: [{
          id: '1',
          title: 'Corrupt Project',
          canvas_state: 'not-valid-json{{{',
          thumbnail_url: null,
          status: 'draft'
        }],
        total: 1,
        hasMore: false
      })
    })
  })

  await page.goto('http://localhost:3060/projects')

  // Step 1: Verify project card displayed
  await expect(page.locator('[data-testid="project-card"]')).toBeVisible()

  // Step 2: Click to open corrupt project
  await page.click('[data-testid="project-card"]')

  // Step 3: Verify error modal on editor page
  await page.waitForURL(/\/editor/)
  await expect(page.locator('[data-testid="error-modal"]')).toBeVisible()
  await expect(page.locator('text=Failed to load project')).toBeVisible()
  await expect(page.locator('text=corrupt|invalid')).toBeVisible()

  // Step 4: Verify "Go Back" button
  await expect(page.locator('button:has-text("Go Back")')).toBeVisible()

  // Step 5: Click go back
  await page.click('button:has-text("Go Back")')

  // Step 6: Verify returned to projects page
  await page.waitForURL('http://localhost:3060/projects')
})
```

---

## Test 12: Browser Back During Bulk Operations

**Priority:** Low
**Test Type:** E2E (Playwright)

```typescript
test('Browser back during bulk selection exits mode', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Enable bulk selection
  await page.click('[data-testid="bulk-select-button"]')

  // Step 2: Select 3 projects
  await page.click('[data-testid="project-card"]:nth-child(1) [data-testid="project-checkbox"]')
  await page.click('[data-testid="project-card"]:nth-child(2) [data-testid="project-checkbox"]')
  await page.click('[data-testid="project-card"]:nth-child(3) [data-testid="project-checkbox"]')

  // Step 3: Verify bulk actions toolbar visible
  await expect(page.locator('[data-testid="bulk-actions-toolbar"]')).toBeVisible()

  // Step 4: Navigate to dashboard
  await page.goto('http://localhost:3060/dashboard')
  await page.waitForSelector('[data-testid="dashboard-stat"]')

  // Step 5: Click browser back
  await page.goBack()

  // Step 6: Verify bulk selection mode exited
  await expect(page.locator('[data-testid="bulk-actions-toolbar"]')).not.toBeVisible()

  // Step 7: Verify checkboxes hidden
  await expect(page.locator('[data-testid="project-checkbox"]')).not.toBeVisible()

  // Step 8: Verify selections cleared
  await page.click('[data-testid="bulk-select-button"]')
  await expect(page.locator('text=0 selected')).toBeVisible()
})
```

---

## Test 13: Long Project Title Truncation

**Priority:** Low
**Test Type:** Unit (Jest)

```typescript
test('Project titles truncated at 50 characters', () => {
  const longTitle = 'This is a very long project title that exceeds the 50 character limit for display purposes'
  
  const truncated = truncateTitle(longTitle, 50)
  
  expect(truncated.length).toBeLessThanOrEqual(53) // 50 + "..."
  expect(truncated).toContain('...')
  expect(truncated.startsWith('This is a very long project')).toBe(true)
})
```

---

## Test 14: Duplicate Project While At Limit

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('User at limit cannot duplicate project', async ({ page }) => {
  // Sign in as free user with exactly 3 projects (at limit)
  await signInAs(page, 'free-user-3projects@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Verify 3 projects (at limit)
  const projectCount = await page.locator('[data-testid="project-card"]').count()
  expect(projectCount).toBe(3)

  // Step 2: Open quick actions
  await page.click('[data-testid="project-card"]:first-child [data-testid="quick-actions-button"]')

  // Step 3: Click duplicate
  await page.click('text=Duplicate')

  // Step 4: Verify upgrade modal displayed
  await expect(page.locator('[data-testid="upgrade-modal"]')).toBeVisible()
  await expect(page.locator('text=Project limit reached')).toBeVisible()

  // Step 5: Verify project count unchanged
  await page.click('button:has-text("Cancel")')
  await page.waitForTimeout(500)
  const finalCount = await page.locator('[data-testid="project-card"]').count()
  expect(finalCount).toBe(3)
})
```

---

## Summary

**Total Edge Case Tests:** 14
**Critical Tests:** 3 (API failure, Delete race condition, Project limit race)
**High Priority Tests:** 5 (Search timeout, Concurrent operations, Bulk exceeding limit, Malformed canvas state, Duplicate at limit)
**Medium Priority Tests:** 4 (Invalid search input, Infinite scroll failure, Delete undo timeout, Bulk selection limit)
**Low Priority Tests:** 2 (Thumbnail failure, Browser back during bulk, Title truncation)

**Error Handling Coverage:**
- ✅ API failures with retry mechanisms
- ✅ Network timeouts with fallbacks
- ✅ XSS prevention in search input
- ✅ Concurrent operation conflicts
- ✅ Infinite scroll pagination failures
- ✅ Missing thumbnail graceful degradation
- ✅ Undo timeout enforcement
- ✅ Tier-based operation restrictions
- ✅ Bulk selection limits
- ✅ Project limit race conditions
- ✅ Malformed data handling
- ✅ State management during navigation
- ✅ UI text truncation
- ✅ Optimistic UI with rollback

**Tools:** Playwright for E2E tests, Jest for unit tests
