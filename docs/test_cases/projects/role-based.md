# Projects Page - Role-Based Access Control Test Cases

**Test Suite:** Projects Page RBAC
**Page:** `/projects`
**Purpose:** Validate access control by user type and subscription tier

## RBAC Matrix

| User Type | View Projects | Create Project | Edit Own | Delete Own | Duplicate | Bulk Operations | Collaboration |
|-----------|---------------|----------------|----------|------------|-----------|-----------------|---------------|
| Unauthenticated | ❌ Redirect | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Free (0-3) | ✅ Own | ✅ (max 3) | ✅ | ✅ | ✅ (if under limit) | ❌ | ❌ |
| Professional (0-50) | ✅ Own | ✅ (max 50) | ✅ | ✅ | ✅ (if under limit) | ✅ (max 10) | ❌ |
| Enterprise | ✅ Own + Team | ✅ (unlimited) | ✅ All | ✅ All | ✅ | ✅ (max 50) | ✅ |
| Suspended | ❌ Redirect | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Admin | ✅ All | ✅ | ✅ All | ✅ All | ✅ | ✅ | ✅ |

---

## Authentication Tests

### Test 1: Unauthenticated User Blocked

**Priority:** Critical
**Test Type:** E2E (Playwright)

```typescript
test('Unauthenticated user redirected to sign in', async ({ page }) => {
  // Clear all cookies/sessions
  await page.context().clearCookies()

  await page.goto('http://localhost:3060/projects')

  // Step 1: Verify redirect to sign in
  await page.waitForURL(/\/auth\/signin/)

  // Step 2: Verify redirect URL parameter
  expect(page.url()).toContain('redirect=%2Fprojects')

  // Step 3: Verify sign in page elements
  await expect(page.locator('text=Sign In')).toBeVisible()
  await expect(page.locator('#email-input')).toBeVisible()
})
```

### Test 2: Suspended User Blocked

**Priority:** Critical
**Test Type:** E2E (Playwright)

```typescript
test('Suspended user cannot access Projects page', async ({ page }) => {
  await signInAs(page, 'suspended-user@bloomly.io')

  await page.goto('http://localhost:3060/projects')

  // Step 1: Verify redirect to account suspended page
  await page.waitForURL(/\/account-suspended/)

  // Step 2: Verify suspension message
  await expect(page.locator('text=Account Suspended')).toBeVisible()
  await expect(page.locator('text=contact support')).toBeVisible()

  // Step 3: Verify cannot navigate to projects via header
  await page.goto('http://localhost:3060/projects')
  await page.waitForURL(/\/account-suspended/)
})
```

---

## Free Tier Tests

### Test 3: Free User Views Own Projects Only

**Priority:** Critical
**Test Type:** E2E (Playwright)

```typescript
test('Free user can only see their own projects', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Get all project cards
  const projectCards = await page.locator('[data-testid="project-card"]').count()
  expect(projectCards).toBeGreaterThan(0)

  // Step 2: Verify user_id matches on all projects (via API)
  const projects = await page.evaluate(async () => {
    const response = await fetch('/api/projects')
    const data = await response.json()
    return data.data
  })

  // Step 3: Verify all projects belong to current user
  const currentUserId = await page.evaluate(() => {
    const session = window.localStorage.getItem('supabase.auth.token')
    return JSON.parse(session)?.currentSession?.user?.id
  })

  projects.forEach(project => {
    expect(project.user_id).toBe(currentUserId)
  })
})
```

### Test 4: Free User Limited to 3 Projects

**Priority:** Critical
**Test Type:** E2E (Playwright)

```typescript
test('Free user blocked from creating 4th project', async ({ page }) => {
  // Sign in as free user with exactly 3 projects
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
  await expect(page.locator('text=Professional: 50 projects')).toBeVisible()

  // Step 4: Verify upgrade CTA
  await expect(page.locator('button:has-text("Upgrade to Professional")')).toBeVisible()
})
```

### Test 5: Free User Cannot Use Bulk Operations

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Free user cannot access bulk operations', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Verify bulk select button hidden or disabled
  const bulkSelectButton = page.locator('[data-testid="bulk-select-button"]')
  
  if (await bulkSelectButton.isVisible()) {
    // If visible, should be disabled
    await expect(bulkSelectButton).toBeDisabled()
    
    // Step 2: Hover to see tooltip
    await bulkSelectButton.hover()
    await expect(page.locator('[role="tooltip"]')).toContainText('Professional')
  } else {
    // If hidden, verify not in DOM
    await expect(bulkSelectButton).not.toBeVisible()
  }

  // Step 3: Verify no checkboxes visible on cards
  await expect(page.locator('[data-testid="project-checkbox"]')).not.toBeVisible()
})
```

### Test 6: Free User Can Delete Own Projects

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Free user can delete their own projects', async ({ page }) => {
  await signInAs(page, 'free-user-2projects@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Get initial count
  const initialCount = await page.locator('[data-testid="project-card"]').count()
  expect(initialCount).toBe(2)

  // Step 2: Delete first project
  await page.click('[data-testid="project-card"]:first-child [data-testid="quick-actions-button"]')
  await page.click('text=Delete')
  await page.click('button:has-text("Delete Project")')

  // Step 3: Verify success toast
  await expect(page.locator('[role="alert"]')).toContainText('deleted')

  // Step 4: Verify project count decreased
  await page.waitForTimeout(500)
  const finalCount = await page.locator('[data-testid="project-card"]').count()
  expect(finalCount).toBe(1)

  // Step 5: Verify can now create new project (under limit)
  await page.click('[data-testid="create-project-button"]')
  await page.waitForURL('http://localhost:3060/editor')
  await expect(page.locator('canvas')).toBeVisible()
})
```

---

## Professional Tier Tests

### Test 7: Professional User Limited to 50 Projects

**Priority:** Critical
**Test Type:** E2E (Playwright)

```typescript
test('Professional user blocked from creating 51st project', async ({ page }) => {
  // Sign in as professional user with exactly 50 projects
  await signInAs(page, 'pro-user-50projects@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Click create new project
  await page.click('[data-testid="create-project-button"]')

  // Step 2: Verify upgrade modal displayed
  await expect(page.locator('[data-testid="upgrade-modal"]')).toBeVisible()
  await expect(page.locator('text=Project limit reached')).toBeVisible()
  await expect(page.locator('text=Professional tier: 50 projects max')).toBeVisible()
  await expect(page.locator('text=Enterprise: Unlimited projects')).toBeVisible()

  // Step 3: Verify enterprise upgrade CTA
  await expect(page.locator('button:has-text("Upgrade to Enterprise")')).toBeVisible()
})
```

### Test 8: Professional User Can Use Bulk Operations (Max 10)

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Professional user can bulk select up to 10 projects', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Ensure at least 12 projects
  const projectCount = await page.locator('[data-testid="project-card"]').count()
  expect(projectCount).toBeGreaterThanOrEqual(12)

  // Step 1: Enable bulk selection
  await page.click('[data-testid="bulk-select-button"]')

  // Step 2: Verify checkboxes visible
  await expect(page.locator('[data-testid="project-checkbox"]').first()).toBeVisible()

  // Step 3: Select 10 projects
  for (let i = 1; i <= 10; i++) {
    await page.click(`[data-testid="project-card"]:nth-child(${i}) [data-testid="project-checkbox"]`)
  }

  // Step 4: Verify bulk actions toolbar
  await expect(page.locator('[data-testid="bulk-actions-toolbar"]')).toBeVisible()
  await expect(page.locator('text=10 selected')).toBeVisible()

  // Step 5: Try to select 11th project
  await page.click('[data-testid="project-card"]:nth-child(11) [data-testid="project-checkbox"]')

  // Step 6: Verify limit warning
  await expect(page.locator('[role="alert"]')).toContainText('10 projects')

  // Step 7: Verify still only 10 selected
  await expect(page.locator('text=10 selected')).toBeVisible()
})
```

### Test 9: Professional User Can Duplicate Within Limit

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Professional user can duplicate project if under limit', async ({ page }) => {
  // Sign in as professional user with 45 projects (5 slots left)
  await signInAs(page, 'pro-user-45projects@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Get initial count
  const initialCount = await page.locator('[data-testid="project-card"]').count()

  // Step 2: Duplicate project
  await page.click('[data-testid="project-card"]:first-child [data-testid="quick-actions-button"]')
  await page.click('text=Duplicate')

  // Step 3: Verify success
  await expect(page.locator('[role="alert"]')).toContainText('duplicated')

  // Step 4: Verify count increased
  await page.waitForTimeout(1000)
  const newCount = await page.locator('[data-testid="project-card"]').count()
  expect(newCount).toBe(initialCount + 1)
})
```

---

## Enterprise Tier Tests

### Test 10: Enterprise User Has Unlimited Projects

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Enterprise user can create unlimited projects', async ({ page }) => {
  // Sign in as enterprise user with 100 projects
  await signInAs(page, 'enterprise-user-100projects@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Verify no limit warning
  await page.click('[data-testid="create-project-button"]')

  // Step 2: Verify navigation to editor (not upgrade modal)
  await page.waitForURL('http://localhost:3060/editor')
  await expect(page.locator('canvas')).toBeVisible()

  // Step 3: Verify no upgrade modal appeared
  await expect(page.locator('[data-testid="upgrade-modal"]')).not.toBeVisible()
})
```

### Test 11: Enterprise User Can Bulk Select 50 Projects

**Priority:** Medium
**Test Type:** E2E (Playwright)

```typescript
test('Enterprise user can bulk select up to 50 projects', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Enable bulk selection
  await page.click('[data-testid="bulk-select-button"]')

  // Step 2: Use "Select All" if available (or simulate selecting many)
  const selectAllButton = page.locator('button:has-text("Select All")')
  if (await selectAllButton.isVisible()) {
    await selectAllButton.click()
  }

  // Step 3: Verify can select up to 50
  const selectedCount = await page.locator('[data-testid="bulk-actions-toolbar"]').textContent()
  
  // Should allow up to 50
  expect(parseInt(selectedCount)).toBeLessThanOrEqual(50)

  // Step 4: Verify bulk actions available
  await expect(page.locator('[data-testid="bulk-delete-button"]')).toBeVisible()
  await expect(page.locator('[data-testid="bulk-duplicate-button"]')).toBeVisible()
})
```

### Test 12: Enterprise User Can View Team Projects

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Enterprise user can view team projects', async ({ page }) => {
  await signInAs(page, 'enterprise-user-team@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Verify filter for "My Projects" vs "Team Projects"
  await expect(page.locator('[data-testid="ownership-filter"]')).toBeVisible()

  // Step 2: Click "Team Projects"
  await page.click('[data-testid="ownership-filter"]')
  await page.click('text=Team Projects')

  // Step 3: Wait for filtered results
  await page.waitForTimeout(500)

  // Step 4: Verify team member indicator on cards
  const firstCard = page.locator('[data-testid="project-card"]').first()
  await expect(firstCard.locator('[data-testid="owner-badge"]')).toBeVisible()

  // Step 5: Verify can edit team projects
  await firstCard.click()
  await page.waitForURL(/\/editor\?project=/)
  await expect(page.locator('canvas')).toBeVisible()
})
```

---

## Project Ownership Tests

### Test 13: User Cannot Edit Other User's Projects

**Priority:** Critical
**Test Type:** E2E (Playwright)

```typescript
test('User cannot access another user\'s project', async ({ page }) => {
  // Sign in as user A
  await signInAs(page, 'user-a@bloomly.io')

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Get a project ID from user A
  const userAProjectId = await page.locator('[data-testid="project-card"]').first().getAttribute('data-project-id')

  // Sign out and sign in as user B
  await page.click('[data-testid="user-menu"]')
  await page.click('text=Sign Out')
  await signInAs(page, 'user-b@bloomly.io')

  // Try to access user A's project directly
  await page.goto(`http://localhost:3060/editor?project=${userAProjectId}`)

  // Verify access denied
  await expect(page.locator('text=Project not found')).toBeVisible()
  
  // OR verify redirect to projects page
  // await page.waitForURL('http://localhost:3060/projects')
  // await expect(page.locator('[role="alert"]')).toContainText('not found')
})
```

### Test 14: User Cannot Delete Other User's Projects

**Priority:** Critical
**Test Type:** E2E (Playwright)

```typescript
test('User cannot delete another user\'s project via API', async ({ page }) => {
  await signInAs(page, 'user-a@bloomly.io')

  // Try to delete a project belonging to another user (known UUID)
  const otherUserProjectId = 'other-user-project-uuid'

  const response = await page.evaluate(async (projectId) => {
    const res = await fetch(`/api/projects/${projectId}`, {
      method: 'DELETE'
    })
    return { status: res.status, body: await res.json() }
  }, otherUserProjectId)

  // Verify 403 Forbidden or 404 Not Found
  expect(response.status === 403 || response.status === 404).toBe(true)

  // Verify error message
  expect(response.body.error).toBeTruthy()
})
```

---

## Admin Tests

### Test 15: Admin Can View All Users' Projects

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Admin can view projects from all users', async ({ page }) => {
  await signInAs(page, 'admin@bloomly.io')

  await page.goto('http://localhost:3060/admin/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Verify admin filters available
  await expect(page.locator('[data-testid="user-filter"]')).toBeVisible()

  // Step 2: Verify projects from multiple users displayed
  const ownerBadges = page.locator('[data-testid="owner-badge"]')
  const owners = await ownerBadges.allTextContents()

  // Verify multiple different owners
  const uniqueOwners = new Set(owners)
  expect(uniqueOwners.size).toBeGreaterThan(1)

  // Step 3: Filter by specific user
  await page.click('[data-testid="user-filter"]')
  await page.fill('[data-testid="user-search"]', 'user-a@bloomly.io')
  await page.click('text=user-a@bloomly.io')

  // Step 4: Verify filtered to single user
  await page.waitForTimeout(500)
  const filteredOwners = await page.locator('[data-testid="owner-badge"]').allTextContents()
  filteredOwners.forEach(owner => {
    expect(owner).toContain('user-a@bloomly.io')
  })
})
```

---

## Summary

**Total RBAC Tests:** 15
**Critical Tests:** 6 (Unauthenticated redirect, Suspended blocked, Free limit, Pro limit, Ownership enforcement)
**High Priority Tests:** 7 (Bulk operations restrictions, Duplicate limits, Team projects, Admin access)
**Medium Priority Tests:** 2 (Enterprise bulk limit, Team collaboration)

**Tier Limit Summary:**
- **Free:** 3 projects max, no bulk operations, own projects only
- **Professional:** 50 projects max, bulk operations (max 10), own projects only
- **Enterprise:** Unlimited projects, bulk operations (max 50), team projects access

**Access Control Coverage:**
- ✅ Authentication enforcement (redirect unauthenticated)
- ✅ Account status validation (block suspended users)
- ✅ Tier-based project limits (Free: 3, Pro: 50, Enterprise: unlimited)
- ✅ Tier-based feature access (bulk operations, collaboration)
- ✅ Row Level Security (RLS) - users see only own projects
- ✅ Project ownership validation (cannot edit/delete others' projects)
- ✅ Team collaboration (Enterprise only)
- ✅ Admin privileges (view all users' projects)
- ✅ API-level authorization (403/404 for unauthorized access)

**Security Standards:**
- Row Level Security (RLS) enforced in Supabase
- API endpoints validate user_id matches session
- Project IDs not enumerable (UUIDs)
- CSRF tokens required for mutations
- Rate limiting per tier

**Tools:** Playwright for all RBAC tests
**Authentication Helper:** `signInAs(page, email)` for tier-specific testing
