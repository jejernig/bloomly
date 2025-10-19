# Projects Page - Data Validation Test Cases

**Test Suite:** Projects Page Data Validation
**Page:** `/projects`
**Purpose:** Validate data integrity, formatting, and transformation

## Project Model Validation

### Test 1: Project Structure Schema

```typescript
test('Project objects match expected schema', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/projects') && res.request().method() === 'GET'
  )

  const data = await response.json()
  const project = data.data[0]

  // Required fields
  expect(project).toHaveProperty('id')
  expect(project).toHaveProperty('user_id')
  expect(project).toHaveProperty('title')
  expect(project).toHaveProperty('canvas_state')
  expect(project).toHaveProperty('status')
  expect(project).toHaveProperty('created_at')
  expect(project).toHaveProperty('updated_at')
  expect(project).toHaveProperty('dimensions')
  expect(project).toHaveProperty('object_count')

  // Optional fields (nullable)
  expect(project).toHaveProperty('thumbnail_url')
  expect(project).toHaveProperty('scheduled_for')
  expect(project).toHaveProperty('published_at')
  expect(project).toHaveProperty('instagram_post_id')
  expect(project).toHaveProperty('tags')

  // Field types
  expect(typeof project.id).toBe('string')
  expect(typeof project.user_id).toBe('string')
  expect(typeof project.title).toBe('string')
  expect(typeof project.canvas_state).toBe('object')
  expect(['draft', 'published', 'scheduled']).toContain(project.status)
  expect(typeof project.object_count).toBe('number')
  expect(Array.isArray(project.tags)).toBe(true)
})
```

### Test 2: Project Title Validation

```typescript
test('Project title length constraints enforced', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')

  await page.click('[data-testid="save-button"]')

  // Test empty title
  await page.fill('[data-testid="project-title-input"]', '')
  await page.click('button:has-text("Save Project")')
  await expect(page.locator('text=Title is required')).toBeVisible()

  // Test title too long (>100 characters)
  const longTitle = 'A'.repeat(101)
  await page.fill('[data-testid="project-title-input"]', longTitle)
  await page.click('button:has-text("Save Project")')
  await expect(page.locator('text=Title must be 100 characters or less')).toBeVisible()

  // Test valid title
  await page.fill('[data-testid="project-title-input"]', 'Valid Title')
  await page.click('button:has-text("Save Project")')
  await expect(page.locator('[role="alert"]:has-text("saved")')).toBeVisible()
})
```

### Test 3: Canvas State Structure Validation

```typescript
test('Canvas state has required structure', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.click('[data-testid="project-card"]:first-child')
  await page.waitForURL(/\/editor\?project=/)

  const canvasState = await page.evaluate(() => {
    const { canvasState } = window.useCanvasStore.getState()
    return canvasState
  })

  // Required canvas state properties
  expect(canvasState).toHaveProperty('objects')
  expect(canvasState).toHaveProperty('version')
  expect(canvasState).toHaveProperty('background')

  // Objects array validation
  expect(Array.isArray(canvasState.objects)).toBe(true)
  
  if (canvasState.objects.length > 0) {
    const obj = canvasState.objects[0]
    expect(obj).toHaveProperty('type')
    expect(obj).toHaveProperty('left')
    expect(obj).toHaveProperty('top')
    expect(obj).toHaveProperty('width')
    expect(obj).toHaveProperty('height')
  }
})
```

### Test 4: Dimensions Validation

```typescript
test('Project dimensions are valid Instagram sizes', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/projects')
  )

  const data = await response.json()
  
  data.data.forEach(project => {
    const { width, height } = project.dimensions

    // Valid Instagram dimensions
    const validDimensions = [
      { width: 1080, height: 1080 },  // Square
      { width: 1080, height: 1350 },  // Portrait
      { width: 1080, height: 566 }    // Landscape
    ]

    const isValid = validDimensions.some(dim => 
      dim.width === width && dim.height === height
    )

    expect(isValid).toBe(true)
  })
})
```

---

## Status Validation

### Test 5: Status Enum Validation

```typescript
test('Project status is valid enum value', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/projects')
  )

  const data = await response.json()

  data.data.forEach(project => {
    expect(['draft', 'published', 'scheduled']).toContain(project.status)
  })
})
```

### Test 6: Scheduled Status Validation

```typescript
test('Scheduled projects have scheduled_for timestamp', async ({ page }) => {
  await page.goto('http://localhost:3060/projects?status=scheduled')
  await page.waitForSelector('[data-testid="project-card"]')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/projects?status=scheduled')
  )

  const data = await response.json()

  data.data.forEach(project => {
    expect(project.status).toBe('scheduled')
    expect(project.scheduled_for).not.toBeNull()
    
    // Validate ISO 8601 timestamp
    const scheduledDate = new Date(project.scheduled_for)
    expect(scheduledDate.toISOString()).toBe(project.scheduled_for)
    
    // Scheduled time must be in the future
    expect(scheduledDate.getTime()).toBeGreaterThan(Date.now())
  })
})
```

### Test 7: Published Status Validation

```typescript
test('Published projects have published_at timestamp', async ({ page }) => {
  await page.goto('http://localhost:3060/projects?status=published')
  await page.waitForSelector('[data-testid="project-card"]')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/projects?status=published')
  )

  const data = await response.json()

  data.data.forEach(project => {
    expect(project.status).toBe('published')
    expect(project.published_at).not.toBeNull()
    
    // Validate ISO 8601 timestamp
    const publishedDate = new Date(project.published_at)
    expect(publishedDate.toISOString()).toBe(project.published_at)
    
    // Published time must be in the past
    expect(publishedDate.getTime()).toBeLessThanOrEqual(Date.now())
  })
})
```

---

## Timestamp Validation

### Test 8: Timestamp Format Validation

```typescript
test('Timestamps are valid ISO 8601 format', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/projects')
  )

  const data = await response.json()
  const project = data.data[0]

  // Validate created_at
  expect(Date.parse(project.created_at)).not.toBeNaN()
  expect(new Date(project.created_at).toISOString()).toBe(project.created_at)

  // Validate updated_at
  expect(Date.parse(project.updated_at)).not.toBeNaN()
  expect(new Date(project.updated_at).toISOString()).toBe(project.updated_at)

  // updated_at >= created_at
  expect(new Date(project.updated_at).getTime()).toBeGreaterThanOrEqual(
    new Date(project.created_at).getTime()
  )
})
```

### Test 9: Relative Time Formatting

```typescript
test('Relative time formatted correctly in UI', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  const timestamps = await page.locator('[data-testid="project-timestamp"]').allTextContents()

  timestamps.forEach(text => {
    // Should match: "2 minutes ago", "3 hours ago", "1 day ago", "2 weeks ago"
    expect(text).toMatch(/^(a few seconds|a minute|\d+ minutes?|an hour|\d+ hours?|a day|\d+ days?|a week|\d+ weeks?|a month|\d+ months?|a year|\d+ years?) ago$/)
  })
})
```

---

## Object Count Validation

### Test 10: Object Count Accuracy

```typescript
test('Object count matches actual canvas objects', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.click('[data-testid="project-card"]:first-child')
  await page.waitForURL(/\/editor\?project=/)
  await page.waitForSelector('canvas')

  const projectId = new URL(page.url()).searchParams.get('project')

  // Get object count from canvas
  const canvasObjectCount = await page.evaluate(() => {
    const canvas = window.canvas
    return canvas?.getObjects().length || 0
  })

  // Get object count from project metadata
  const response = await page.evaluate(async (id) => {
    const res = await fetch(`/api/projects/${id}`)
    return await res.json()
  }, projectId)

  expect(response.data.object_count).toBe(canvasObjectCount)
})
```

### Test 11: Object Count Range Validation

```typescript
test('Object count is non-negative integer', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/projects')
  )

  const data = await response.json()

  data.data.forEach(project => {
    expect(project.object_count).toBeGreaterThanOrEqual(0)
    expect(Number.isInteger(project.object_count)).toBe(true)
  })
})
```

---

## Data Sanitization

### Test 12: HTML Escaped in Project Titles

```typescript
test('Project titles HTML-escaped in UI', async ({ page }) => {
  await page.route('**/api/projects*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: [{
          id: '1',
          title: '<b>Bold Title</b>',
          status: 'draft',
          updated_at: new Date().toISOString(),
          thumbnail_url: null,
          object_count: 0
        }],
        total: 1,
        hasMore: false
      })
    })
  })

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  const titleHTML = await page.locator('[data-testid="project-title"]').first().innerHTML()

  // Should not contain unescaped HTML tags
  expect(titleHTML).not.toContain('<b>Bold Title</b>')
  expect(titleHTML).toContain('&lt;b&gt;') // Escaped
})
```

### Test 13: Special Characters Handled

```typescript
test('Special characters in titles handled correctly', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')

  const specialTitles = [
    'Title with "quotes"',
    "Title with 'apostrophes'",
    'Title with & ampersand',
    'Title with <brackets>',
    'Title with emoji 🎨',
    'Title with ñ accents'
  ]

  for (const title of specialTitles) {
    await page.click('[data-testid="save-button"]')
    await page.fill('[data-testid="project-title-input"]', title)
    await page.click('button:has-text("Save Project")')
    await expect(page.locator('[role="alert"]:has-text("saved")')).toBeVisible()
  }

  await page.goto('http://localhost:3060/projects')
  
  for (const title of specialTitles) {
    await expect(page.locator(`text=${title}`)).toBeVisible()
  }
})
```

---

## Search Validation

### Test 14: Search Term Sanitization

```typescript
test('Search terms sanitized and encoded', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="search-input"]')

  const searchTerms = [
    'summer<script>',
    'fashion & style',
    'boutique "sale"',
    'new + arrivals'
  ]

  for (const term of searchTerms) {
    await page.fill('[data-testid="search-input"]', term)
    await page.waitForTimeout(500)

    // Verify URL encoding
    expect(page.url()).toContain('search=' + encodeURIComponent(term))

    // Verify no script execution
    const htmlContent = await page.locator('body').innerHTML()
    expect(htmlContent).not.toContain('<script>')
  }
})
```

---

## API Response Validation

### Test 15: API Response Schema

```typescript
test('Projects API returns valid response structure', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/projects')
  )

  const data = await response.json()

  // Top-level structure
  expect(data).toHaveProperty('data')
  expect(data).toHaveProperty('total')
  expect(data).toHaveProperty('hasMore')

  expect(Array.isArray(data.data)).toBe(true)
  expect(typeof data.total).toBe('number')
  expect(typeof data.hasMore).toBe('boolean')

  // Pagination validation
  expect(data.total).toBeGreaterThanOrEqual(data.data.length)
  
  if (data.total > data.data.length) {
    expect(data.hasMore).toBe(true)
  } else {
    expect(data.hasMore).toBe(false)
  }
})
```

### Test 16: Empty Response Validation

```typescript
test('Empty projects response has valid structure', async ({ page }) => {
  await page.route('**/api/projects*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: [],
        total: 0,
        hasMore: false
      })
    })
  })

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('text=No projects yet')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/projects')
  )

  const data = await response.json()

  expect(data.data).toEqual([])
  expect(data.total).toBe(0)
  expect(data.hasMore).toBe(false)
})
```

---

## UUID Validation

### Test 17: UUID Format Validation

```typescript
test('Project and user IDs are valid UUIDs', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/projects')
  )

  const data = await response.json()

  // UUID regex: 8-4-4-4-12 format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

  data.data.forEach(project => {
    expect(project.id).toMatch(uuidRegex)
    expect(project.user_id).toMatch(uuidRegex)
  })
})
```

---

## Tags Validation

### Test 18: Tags Array Validation

```typescript
test('Tags are valid string array', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')

  const response = await page.waitForResponse(res => 
    res.url().includes('/api/projects')
  )

  const data = await response.json()

  data.data.forEach(project => {
    expect(Array.isArray(project.tags)).toBe(true)
    
    project.tags.forEach(tag => {
      expect(typeof tag).toBe('string')
      expect(tag.length).toBeGreaterThan(0)
      expect(tag.length).toBeLessThanOrEqual(50)
    })
  })
})
```

---

## Null Value Handling

### Test 19: Nullable Fields Handled Correctly

```typescript
test('Nullable fields handled in UI', async ({ page }) => {
  await page.route('**/api/projects*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: [{
          id: '1',
          user_id: '2',
          title: 'Project without thumbnail',
          canvas_state: { objects: [] },
          status: 'draft',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          thumbnail_url: null,
          scheduled_for: null,
          published_at: null,
          instagram_post_id: null,
          dimensions: { width: 1080, height: 1080 },
          object_count: 0,
          tags: []
        }],
        total: 1,
        hasMore: false
      })
    })
  })

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Verify fallback placeholder for null thumbnail
  const thumbnail = page.locator('[data-testid="project-thumbnail"]').first()
  await expect(thumbnail).toBeVisible()
  
  // Verify no scheduled badge shown
  await expect(page.locator('[data-testid="scheduled-badge"]')).not.toBeVisible()
})
```

---

## Data Transformation Validation

### Test 20: Number Formatting

```typescript
test('Object count formatted correctly', async ({ page }) => {
  await page.route('**/api/projects*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: [
          { id: '1', title: 'Project 1', object_count: 5, status: 'draft', updated_at: new Date().toISOString() },
          { id: '2', title: 'Project 2', object_count: 100, status: 'draft', updated_at: new Date().toISOString() }
        ],
        total: 2,
        hasMore: false
      })
    })
  })

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  const objectCounts = await page.locator('[data-testid="object-count"]').allTextContents()

  expect(objectCounts[0]).toContain('5')
  expect(objectCounts[1]).toContain('100')
})
```

---

## Summary

**Total Validation Tests:** 20
- Project Model: 4 tests
- Status Validation: 3 tests
- Timestamp Validation: 2 tests
- Object Count: 2 tests
- Data Sanitization: 2 tests
- Search Validation: 1 test
- API Response: 2 tests
- UUID Validation: 1 test
- Tags Validation: 1 test
- Null Handling: 1 test
- Data Transformation: 1 test

**Validation Coverage:**
- ✅ Data types (string, number, boolean, array, object)
- ✅ Data ranges (title 1-100 chars, object count ≥0, valid timestamps)
- ✅ Data formats (ISO 8601 timestamps, UUID v4, Instagram dimensions)
- ✅ HTML escaping and XSS prevention
- ✅ Response schema validation
- ✅ Null value handling
- ✅ Special character support (quotes, ampersands, emoji, accents)
- ✅ Enum validation (status: draft|published|scheduled)
- ✅ Data transformation (relative time, object count display)
- ✅ Search term sanitization and encoding
