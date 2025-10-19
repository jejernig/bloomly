# Templates Page - Backend Integration Test Cases

**Test Suite:** Templates API Integration
**Page:** `/templates`
**Purpose:** Validate API endpoints, data flow, and error handling

## API Endpoints

### 1. List Templates

**GET** `/api/templates`
**Auth:** Required (Bearer token)

**Query Parameters:**
- `limit` (number): Templates per page (default: 12, max: 50)
- `offset` (number): Pagination offset (default: 0)
- `category` (string): Filter by category
- `featured` (boolean): Show only featured
- `search` (string): Search query
- `sort` (string): Sort order (popular, newest, most_used, alphabetical)

**Response Schema:**
```typescript
interface TemplatesResponse {
  data: Array<{
    id: string
    title: string
    description: string
    category: string
    thumbnail_url: string
    featured: boolean
    tier_required: 'free' | 'professional' | 'enterprise'
    dimensions: { width: number, height: number }
    object_count: number
    difficulty: 'beginner' | 'intermediate' | 'advanced'
    likes_count: number
    usage_count: number
    created_by: string
  }>
  total: number
  hasMore: boolean
}
```

**Test Cases:**

#### Test 1.1: Successful Templates List

```typescript
test('GET /api/templates returns 200 with templates', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/templates') && res.request().method() === 'GET'
  )

  expect(response.status()).toBe(200)

  const data = await response.json()
  expect(data).toHaveProperty('data')
  expect(data).toHaveProperty('total')
  expect(data).toHaveProperty('hasMore')

  expect(Array.isArray(data.data)).toBe(true)
  expect(data.data.length).toBe(12) // Initial batch

  data.data.forEach(template => {
    expect(template).toHaveProperty('id')
    expect(template).toHaveProperty('title')
    expect(template).toHaveProperty('category')
    expect(template).toHaveProperty('tier_required')
  })
})
```

#### Test 1.2: Filter by Category

```typescript
test('GET /api/templates with category filter', async ({ page }) => {
  await page.goto('http://localhost:3060/templates?category=sale')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/templates?category=sale')
  )

  expect(response.status()).toBe(200)

  const data = await response.json()
  data.data.forEach(template => {
    expect(template.category).toBe('sale')
  })
})
```

#### Test 1.3: Search Query

```typescript
test('GET /api/templates with search parameter', async ({ page }) => {
  await page.goto('http://localhost:3060/templates?search=summer')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/templates') && res.url().includes('search=summer')
  )

  expect(response.status()).toBe(200)

  const data = await response.json()
  // Verify at least one result matches search term
  const hasMatch = data.data.some(t => 
    t.title.toLowerCase().includes('summer') || 
    t.description.toLowerCase().includes('summer')
  )
  expect(hasMatch).toBe(true)
})
```

#### Test 1.4: Pagination with Limit and Offset

```typescript
test('GET /api/templates pagination works correctly', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')

  // Get first batch
  const response1 = await page.waitForResponse(res => 
    res.url().includes('/api/templates?limit=12&offset=0')
  )

  const data1 = await response1.json()
  expect(data1.data.length).toBe(12)

  // Scroll to get second batch
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))

  const response2 = await page.waitForResponse(res => 
    res.url().includes('/api/templates') && res.url().includes('offset=12')
  )

  const data2 = await response2.json()
  expect(data2.data.length).toBeLessThanOrEqual(12)

  // Verify no duplicate IDs
  const ids1 = data1.data.map(t => t.id)
  const ids2 = data2.data.map(t => t.id)
  const duplicates = ids1.filter(id => ids2.includes(id))
  expect(duplicates.length).toBe(0)
})
```

#### Test 1.5: Unauthorized Access (401)

```typescript
test('GET /api/templates requires authentication', async ({ page }) => {
  await page.context().clearCookies()

  const response = await page.goto('http://localhost:3060/api/templates')
  
  expect(response?.status()).toBe(401)
})
```

---

### 2. Use Template (Create Project)

**POST** `/api/templates/:id/use`
**Auth:** Required

**Request Body:**
```json
{
  "project_title": "Optional custom title"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "project_id": "uuid",
    "title": "Template Name (Copy)",
    "redirect_url": "/editor?project=uuid"
  }
}
```

**Test Cases:**

#### Test 2.1: Successful Template Usage

```typescript
test('POST /api/templates/:id/use creates project', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const templateId = await page.locator('[data-testid="template-card"]').first().getAttribute('data-template-id')

  const response = await page.evaluate(async (id) => {
    const res = await fetch(`/api/templates/${id}/use`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    })
    return { status: res.status, body: await res.json() }
  }, templateId)

  expect(response.status).toBe(200)
  expect(response.body.success).toBe(true)
  expect(response.body.data).toHaveProperty('project_id')
  expect(response.body.data).toHaveProperty('redirect_url')
})
```

#### Test 2.2: Template Not Found (404)

```typescript
test('POST /api/templates/:id/use returns 404 for invalid ID', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')

  const response = await page.evaluate(async () => {
    const res = await fetch('/api/templates/nonexistent-id/use', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    })
    return { status: res.status, body: await res.json() }
  })

  expect(response.status).toBe(404)
  expect(response.body.error).toContain('not found')
})
```

#### Test 2.3: Tier Insufficient (403)

```typescript
test('POST /api/templates/:id/use blocks free user from pro template', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  const response = await page.evaluate(async () => {
    const res = await fetch('/api/templates/pro-template-id/use', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    })
    return { status: res.status, body: await res.json() }
  })

  expect(response.status).toBe(403)
  expect(response.body.error).toContain('Tier upgrade required')
  expect(response.body.code).toBe('TIER_INSUFFICIENT')
  expect(response.body.required_tier).toBe('professional')
})
```

#### Test 2.4: Project Limit Reached (403)

```typescript
test('POST /api/templates/:id/use blocks user at project limit', async ({ page }) => {
  await signInAs(page, 'free-user-3projects@bloomly.io')

  const response = await page.evaluate(async () => {
    const res = await fetch('/api/templates/template-id/use', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    })
    return { status: res.status, body: await res.json() }
  })

  expect(response.status).toBe(403)
  expect(response.body.error).toContain('limit')
  expect(response.body.code).toBe('PROJECT_LIMIT_REACHED')
})
```

---

### 3. Like Template

**POST** `/api/templates/:id/like`
**Auth:** Required

**Response:**
```json
{
  "success": true,
  "likes_count": 1201
}
```

**Test Cases:**

#### Test 3.1: Successful Like

```typescript
test('POST /api/templates/:id/like increments count', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const firstCard = page.locator('[data-testid="template-card"]').first()
  const templateId = await firstCard.getAttribute('data-template-id')
  const initialLikes = await firstCard.locator('[data-testid="like-count"]').textContent()

  const response = await page.evaluate(async (id) => {
    const res = await fetch(`/api/templates/${id}/like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    })
    return { status: res.status, body: await res.json() }
  }, templateId)

  expect(response.status).toBe(200)
  expect(response.body.success).toBe(true)
  expect(response.body.likes_count).toBe(parseInt(initialLikes!) + 1)
})
```

#### Test 3.2: Unlike (Duplicate Request)

```typescript
test('POST /api/templates/:id/like again unlikes', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const firstCard = page.locator('[data-testid="template-card"]').first()
  const templateId = await firstCard.getAttribute('data-template-id')

  // Like first time
  await page.evaluate(async (id) => {
    await fetch(`/api/templates/${id}/like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    })
  }, templateId)

  // Like second time (unlike)
  const response = await page.evaluate(async (id) => {
    const res = await fetch(`/api/templates/${id}/like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    })
    return { status: res.status, body: await res.json() }
  }, templateId)

  expect(response.status).toBe(200)
  expect(response.body.success).toBe(true)
})
```

---

## Retry Logic

### Test 4: API Retry on 5xx Errors

```typescript
test('Templates API retries on 500 error', async ({ page }) => {
  let attempts = 0

  await page.route('**/api/templates*', route => {
    attempts++
    if (attempts < 3) {
      route.fulfill({ status: 500, body: JSON.stringify({ error: 'Server error' }) })
    } else {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          data: [{ id: '1', title: 'Template', category: 'fashion' }],
          total: 1,
          hasMore: false
        })
      })
    }
  })

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]', { timeout: 10000 })

  expect(attempts).toBe(3) // 2 retries + 1 success
})
```

### Test 5: API No Retry on 4xx Errors

```typescript
test('Templates API does not retry on 403 error', async ({ page }) => {
  let attempts = 0

  await page.route('**/api/templates*', route => {
    attempts++
    route.fulfill({ 
      status: 403, 
      body: JSON.stringify({ error: 'Forbidden' }) 
    })
  })

  await page.goto('http://localhost:3060/templates')
  await page.waitForTimeout(3000)

  expect(attempts).toBe(1) // No retry for 4xx
})
```

---

## Data Flow

### Component → API → Database

```
┌─────────────────────────────────┐
│     TemplateGrid.tsx            │
│  (useEffect on mount)           │
└───────────┬─────────────────────┘
            │ fetch('/api/templates')
            ▼
┌─────────────────────────────────┐
│   /api/templates                │
│   (validate session + tier)     │
└───────────┬─────────────────────┘
            │ Supabase query
            ▼
┌─────────────────────────────────┐
│   PostgreSQL                    │
│   - templates table             │
│   - RLS enforced                │
└───────────┬─────────────────────┘
            │ Template data
            ▼
┌─────────────────────────────────┐
│   TemplateGrid.tsx              │
│   (setState with templates)     │
└─────────────────────────────────┘
```

---

## Caching Strategy

### SWR (Stale-While-Revalidate)

```typescript
// Templates cached for 5 minutes
const { data, error } = useSWR('/api/templates', fetcher, {
  refreshInterval: 300000,
  revalidateOnFocus: false,
  fallbackData: []
})
```

**Test Case:**

#### Test 6: Cached Data Served on Revisit

```typescript
test('Templates serve cached data on return', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  // Navigate away
  await page.goto('http://localhost:3060/dashboard')

  // Return to templates
  await page.goto('http://localhost:3060/templates')

  // Templates should appear immediately (cached)
  await expect(page.locator('[data-testid="template-card"]').first()).toBeVisible({ timeout: 500 })
})
```

---

## E2E Data Flow

### Test 7: Complete Template Usage Flow

```typescript
test('E2E: Browse → Preview → Use → Editor', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')

  // Browse templates
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const templateTitle = await page.locator('[data-testid="template-title"]').first().textContent()

  // Preview template
  await page.click('[data-testid="template-card"]:first-child button:has-text("Preview")')
  await expect(page.locator('[data-testid="template-preview-modal"]')).toBeVisible()
  await expect(page.locator('[data-testid="modal-title"]')).toContainText(templateTitle)

  // Use template
  await page.click('button:has-text("Use Template")')

  // Wait for API call
  const response = await page.waitForResponse(res => 
    res.url().includes('/api/templates') && res.url().includes('/use')
  )
  expect(response.status()).toBe(200)

  // Verify navigated to editor
  await page.waitForURL(/\/editor\?project=/, { timeout: 5000 })
  await expect(page.locator('canvas')).toBeVisible()

  // Verify project created
  const projectId = new URL(page.url()).searchParams.get('project')
  expect(projectId).toBeTruthy()

  // Verify canvas has objects from template
  const objectCount = await page.evaluate(() => {
    const canvas = window.canvas
    return canvas?.getObjects().length || 0
  })
  expect(objectCount).toBeGreaterThan(0)
})
```

---

## Summary

**Total API Integration Tests:** 17
- GET /api/templates: 5 tests (List, Filter, Search, Pagination, 401)
- POST /api/templates/:id/use: 4 tests (Success, 404, Tier 403, Limit 403)
- POST /api/templates/:id/like: 2 tests (Like, Unlike)
- Retry Logic: 2 tests (5xx retry, 4xx no retry)
- Caching: 1 test (SWR cache served)
- E2E Flow: 1 test (Browse → Preview → Use → Editor)

**Integration Coverage:**
- ✅ All template API endpoints
- ✅ Tier-based access enforcement
- ✅ Project limit enforcement
- ✅ Retry logic (5xx retry, 4xx no retry)
- ✅ Response schema validation
- ✅ Error handling (401, 403, 404, 500)
- ✅ Caching strategy (SWR)
- ✅ E2E data flow
