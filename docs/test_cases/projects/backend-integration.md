# Projects Page - Backend Integration Test Cases

**Test Suite:** Projects Page API Integration
**Page:** `/projects`
**Purpose:** Validate API endpoints, data flow, error handling, and retry logic

## API Endpoints Overview

| Endpoint | Method | Purpose | Auth Required |
|----------|--------|---------|---------------|
| `/api/projects` | GET | List projects with filters/search | ✅ |
| `/api/projects` | POST | Create new project | ✅ |
| `/api/projects/:id` | GET | Get single project | ✅ |
| `/api/projects/:id` | PUT | Update project | ✅ |
| `/api/projects/:id` | DELETE | Delete project | ✅ |
| `/api/projects/:id/duplicate` | POST | Duplicate project | ✅ |

---

## GET /api/projects (List Projects)

### Test 1: Successful Projects Fetch

**Priority:** Critical
**Test Type:** Integration (Playwright)

```typescript
test('GET /api/projects returns 200 with projects array', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')

  // Intercept API call
  const response = await page.waitForResponse(res => 
    res.url().includes('/api/projects') && res.request().method() === 'GET'
  )

  // Verify status code
  expect(response.status()).toBe(200)

  // Verify response structure
  const data = await response.json()
  expect(data).toHaveProperty('data')
  expect(data).toHaveProperty('total')
  expect(data).toHaveProperty('hasMore')

  expect(Array.isArray(data.data)).toBe(true)
  expect(typeof data.total).toBe('number')
  expect(typeof data.hasMore).toBe('boolean')

  // Verify each project has required fields
  data.data.forEach(project => {
    expect(project).toHaveProperty('id')
    expect(project).toHaveProperty('title')
    expect(project).toHaveProperty('status')
    expect(project).toHaveProperty('updated_at')
    expect(project).toHaveProperty('user_id')
  })
})
```

### Test 2: Projects API with Filters

**Priority:** High
**Test Type:** Integration (Playwright)

```typescript
test('GET /api/projects respects status filter', async ({ page }) => {
  await page.goto('http://localhost:3060/projects?status=published')

  // Intercept API call
  const response = await page.waitForResponse(res => 
    res.url().includes('/api/projects') && 
    res.url().includes('status=published')
  )

  expect(response.status()).toBe(200)

  const data = await response.json()
  
  // Verify all projects are published
  data.data.forEach(project => {
    expect(project.status).toBe('published')
  })
})
```

### Test 3: Projects API with Search

**Priority:** High
**Test Type:** Integration (Playwright)

```typescript
test('GET /api/projects respects search parameter', async ({ page }) => {
  await page.goto('http://localhost:3060/projects?search=summer')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/projects') && 
    res.url().includes('search=summer')
  )

  expect(response.status()).toBe(200)

  const data = await response.json()
  
  // Verify all projects match search term
  data.data.forEach(project => {
    expect(project.title.toLowerCase()).toContain('summer')
  })
})
```

### Test 4: Projects API with Pagination

**Priority:** High
**Test Type:** Integration (Playwright)

```typescript
test('GET /api/projects respects limit and offset', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')

  // Get first page (12 projects)
  const response1 = await page.waitForResponse(res => 
    res.url().includes('/api/projects') && 
    res.url().includes('limit=12') &&
    !res.url().includes('offset')
  )

  const data1 = await response1.json()
  expect(data1.data.length).toBe(12)
  expect(data1.hasMore).toBe(true)

  // Scroll to trigger infinite scroll (offset=12)
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))

  const response2 = await page.waitForResponse(res => 
    res.url().includes('/api/projects') && 
    res.url().includes('offset=12')
  )

  const data2 = await response2.json()
  
  // Verify no duplicate projects
  const ids1 = data1.data.map(p => p.id)
  const ids2 = data2.data.map(p => p.id)
  const intersection = ids1.filter(id => ids2.includes(id))
  
  expect(intersection.length).toBe(0)
})
```

### Test 5: Unauthorized Access (401)

**Priority:** Critical
**Test Type:** Integration

```typescript
test('GET /api/projects requires authentication', async ({ page }) => {
  await page.context().clearCookies()

  const response = await page.evaluate(async () => {
    const res = await fetch('/api/projects')
    return { status: res.status, body: await res.json() }
  })

  expect(response.status).toBe(401)
  expect(response.body.error).toBe('Unauthorized')
})
```

---

## POST /api/projects (Create Project)

### Test 6: Create Project Successfully

**Priority:** Critical
**Test Type:** Integration (Playwright)

```typescript
test('POST /api/projects creates new project', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')

  // Add content
  await page.click('[data-testid="add-text-button"]')
  await page.fill('[data-testid="text-content-input"]', 'Test Project')

  // Save project
  await page.click('[data-testid="save-button"]')
  await page.fill('[data-testid="project-title-input"]', 'My New Project')

  // Intercept POST request
  const [response] = await Promise.all([
    page.waitForResponse(res => 
      res.url().includes('/api/projects') && 
      res.request().method() === 'POST'
    ),
    page.click('button:has-text("Save Project")')
  ])

  // Verify response
  expect(response.status()).toBe(201)

  const data = await response.json()
  expect(data.success).toBe(true)
  expect(data.data.id).toBeTruthy()
  expect(data.data.title).toBe('My New Project')
  expect(data.data.status).toBe('draft')
})
```

### Test 7: Create Project with Invalid Data (400)

**Priority:** High
**Test Type:** Integration

```typescript
test('POST /api/projects validates required fields', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')

  const response = await page.evaluate(async () => {
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        // Missing title
        canvas_state: {}
      })
    })
    return { status: res.status, body: await res.json() }
  })

  expect(response.status).toBe(400)
  expect(response.body.error).toContain('title')
})
```

### Test 8: Create Project at Limit (403)

**Priority:** Critical
**Test Type:** Integration (Playwright)

```typescript
test('POST /api/projects enforces tier limits', async ({ page }) => {
  await signInAs(page, 'free-user-3projects@bloomly.io')

  const response = await page.evaluate(async () => {
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Project 4',
        canvas_state: { objects: [] },
        dimensions: { width: 1080, height: 1080 }
      })
    })
    return { status: res.status, body: await res.json() }
  })

  expect(response.status).toBe(403)
  expect(response.body.error).toContain('limit')
  expect(response.body.code).toBe('PROJECT_LIMIT_REACHED')
})
```

---

## PUT /api/projects/:id (Update Project)

### Test 9: Update Project Successfully

**Priority:** High
**Test Type:** Integration (Playwright)

```typescript
test('PUT /api/projects/:id updates existing project', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Get project ID
  const projectId = await page.locator('[data-testid="project-card"]').first().getAttribute('data-project-id')

  // Update project
  const response = await page.evaluate(async (id) => {
    const res = await fetch(`/api/projects/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Updated Title'
      })
    })
    return { status: res.status, body: await res.json() }
  }, projectId)

  expect(response.status).toBe(200)
  expect(response.body.success).toBe(true)
  expect(response.body.data.title).toBe('Updated Title')
})
```

### Test 10: Update Another User's Project (403)

**Priority:** Critical
**Test Type:** Integration

```typescript
test('PUT /api/projects/:id prevents updating other user\'s project', async ({ page }) => {
  await signInAs(page, 'user-a@bloomly.io')

  // Try to update project belonging to user-b
  const otherUserProjectId = 'user-b-project-uuid'

  const response = await page.evaluate(async (id) => {
    const res = await fetch(`/api/projects/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Hacked Title'
      })
    })
    return { status: res.status, body: await res.json() }
  }, otherUserProjectId)

  expect(response.status === 403 || response.status === 404).toBe(true)
})
```

---

## DELETE /api/projects/:id (Delete Project)

### Test 11: Delete Project Successfully

**Priority:** Critical
**Test Type:** Integration (Playwright)

```typescript
test('DELETE /api/projects/:id deletes project', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Get project ID
  const projectId = await page.locator('[data-testid="project-card"]').first().getAttribute('data-project-id')

  // Delete project
  await page.click('[data-testid="project-card"]:first-child [data-testid="quick-actions-button"]')
  await page.click('text=Delete')

  // Intercept DELETE request
  const [response] = await Promise.all([
    page.waitForResponse(res => 
      res.url().includes(`/api/projects/${projectId}`) && 
      res.request().method() === 'DELETE'
    ),
    page.click('button:has-text("Delete Project")')
  ])

  expect(response.status()).toBe(200)

  const data = await response.json()
  expect(data.success).toBe(true)
  expect(data.deleted_id).toBe(projectId)
})
```

### Test 12: Delete Non-Existent Project (404)

**Priority:** Medium
**Test Type:** Integration

```typescript
test('DELETE /api/projects/:id returns 404 for non-existent project', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')

  const response = await page.evaluate(async () => {
    const res = await fetch('/api/projects/non-existent-uuid', {
      method: 'DELETE'
    })
    return { status: res.status, body: await res.json() }
  })

  expect(response.status).toBe(404)
  expect(response.body.error).toContain('not found')
})
```

---

## POST /api/projects/:id/duplicate (Duplicate Project)

### Test 13: Duplicate Project Successfully

**Priority:** High
**Test Type:** Integration (Playwright)

```typescript
test('POST /api/projects/:id/duplicate creates copy', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  const projectId = await page.locator('[data-testid="project-card"]').first().getAttribute('data-project-id')
  const originalTitle = await page.locator('[data-testid="project-card"]:first-child [data-testid="project-title"]').textContent()

  // Duplicate project
  await page.click('[data-testid="project-card"]:first-child [data-testid="quick-actions-button"]')

  const [response] = await Promise.all([
    page.waitForResponse(res => 
      res.url().includes(`/api/projects/${projectId}/duplicate`) && 
      res.request().method() === 'POST'
    ),
    page.click('text=Duplicate')
  ])

  expect(response.status()).toBe(201)

  const data = await response.json()
  expect(data.success).toBe(true)
  expect(data.data.id).not.toBe(projectId) // Different ID
  expect(data.data.title).toContain('(Copy)') // Has copy suffix
  expect(data.data.canvas_state).toBeTruthy() // Canvas state copied
})
```

### Test 14: Duplicate at Limit (403)

**Priority:** High
**Test Type:** Integration

```typescript
test('POST /api/projects/:id/duplicate enforces tier limits', async ({ page }) => {
  await signInAs(page, 'free-user-3projects@bloomly.io')

  const projectId = 'user-project-uuid'

  const response = await page.evaluate(async (id) => {
    const res = await fetch(`/api/projects/${id}/duplicate`, {
      method: 'POST'
    })
    return { status: res.status, body: await res.json() }
  }, projectId)

  expect(response.status).toBe(403)
  expect(response.body.code).toBe('PROJECT_LIMIT_REACHED')
})
```

---

## Error Handling & Retry Logic

### Test 15: Retry on 5xx Error

**Priority:** High
**Test Type:** Integration (Playwright)

```typescript
test('Projects API retries on 500 error', async ({ page }) => {
  let attempts = 0

  await page.route('**/api/projects*', route => {
    attempts++
    if (attempts < 3) {
      route.fulfill({ status: 500, body: JSON.stringify({ error: 'Server error' }) })
    } else {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          data: [{ id: '1', title: 'Test Project' }],
          total: 1,
          hasMore: false
        })
      })
    }
  })

  await page.goto('http://localhost:3060/projects')

  // Wait for successful load after retries
  await page.waitForSelector('[data-testid="project-card"]', { timeout: 10000 })

  // Verify retries occurred
  expect(attempts).toBe(3)
})
```

### Test 16: No Retry on 4xx Error

**Priority:** Medium
**Test Type:** Integration (Playwright)

```typescript
test('Projects API does not retry on 403 error', async ({ page }) => {
  let attempts = 0

  await page.route('**/api/projects*', route => {
    attempts++
    route.fulfill({ status: 403, body: JSON.stringify({ error: 'Forbidden' }) })
  })

  await page.goto('http://localhost:3060/projects')

  // Wait for error message
  await page.waitForTimeout(2000)

  // Verify only 1 attempt (no retry)
  expect(attempts).toBe(1)

  // Verify error displayed
  await expect(page.locator('[role="alert"]')).toContainText('Failed')
})
```

---

## Data Flow Tests

### Test 17: End-to-End Data Flow

**Priority:** Critical
**Test Type:** E2E (Playwright)

```typescript
test('Complete data flow: Create → Load → Update → Delete', async ({ page }) => {
  // Step 1: Create project
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  await page.click('[data-testid="add-text-button"]')
  await page.fill('[data-testid="text-content-input"]', 'E2E Test')

  await page.click('[data-testid="save-button"]')
  await page.fill('[data-testid="project-title-input"]', 'E2E Project')
  await page.click('button:has-text("Save Project")')

  await page.waitForSelector('[role="alert"]:has-text("saved")')

  // Step 2: Navigate to projects and verify created
  await page.goto('http://localhost:3060/projects')
  await expect(page.locator('text=E2E Project')).toBeVisible()

  // Step 3: Open project in editor (load)
  await page.click('text=E2E Project')
  await page.waitForURL(/\/editor\?project=/)
  await expect(page.locator('canvas')).toBeVisible()

  const objectCount = await page.evaluate(() => {
    const canvas = window.canvas
    return canvas?.getObjects().length
  })
  expect(objectCount).toBeGreaterThan(0)

  // Step 4: Update project
  await page.click('[data-testid="add-shape-button"]')
  await page.click('[data-testid="save-button"]')
  await page.click('button:has-text("Save")')
  await page.waitForSelector('[role="alert"]:has-text("saved")')

  // Step 5: Go back and verify updated
  await page.goto('http://localhost:3060/projects')
  await expect(page.locator('text=E2E Project')).toBeVisible()

  // Step 6: Delete project
  await page.click('text=E2E Project')
  await page.click('[data-testid="quick-actions-button"]')
  await page.click('text=Delete')
  await page.click('button:has-text("Delete Project")')

  await page.waitForSelector('[role="alert"]:has-text("deleted")')

  // Step 7: Verify deleted
  await expect(page.locator('text=E2E Project')).not.toBeVisible()
})
```

---

## Summary

**Total Backend Integration Tests:** 17
**Critical Tests:** 6 (List projects, Create, Delete, Unauthorized, Update enforcement, E2E flow)
**High Priority Tests:** 8 (Filters, Search, Pagination, Duplicate, Retry logic)
**Medium Priority Tests:** 3 (Delete 404, No retry on 4xx, Invalid data)

**API Endpoint Coverage:**
- ✅ GET `/api/projects` - List with filters, search, pagination
- ✅ POST `/api/projects` - Create with validation
- ✅ PUT `/api/projects/:id` - Update with authorization
- ✅ DELETE `/api/projects/:id` - Delete with confirmation
- ✅ POST `/api/projects/:id/duplicate` - Duplicate with limit enforcement

**Error Handling:**
- ✅ 401 Unauthorized - Requires authentication
- ✅ 403 Forbidden - Tier limits, ownership enforcement
- ✅ 404 Not Found - Non-existent projects
- ✅ 400 Bad Request - Invalid data validation
- ✅ 500 Server Error - Retry with exponential backoff (max 3 attempts)

**Retry Strategy:**
- Retry on 5xx errors (server errors)
- No retry on 4xx errors (client errors)
- Exponential backoff: 1s, 2s, 4s
- Max 3 retry attempts
- User feedback during retry process

**Data Validation:**
- Required fields: title, canvas_state, dimensions
- UUID format validation for project IDs
- Tier limit enforcement (Free: 3, Pro: 50, Enterprise: unlimited)
- Row Level Security (RLS) validation

**Performance Targets:**
- API Response Time: <1s
- Retry Delays: 1s, 2s, 4s (exponential)
- Max Total Retry Time: ~7s (1 + 2 + 4)
- Pagination: 12 projects per request

**Tools:** Playwright for all integration tests
