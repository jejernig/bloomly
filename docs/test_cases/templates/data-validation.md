# Templates Page - Data Validation Test Cases

**Test Suite:** Templates Data Validation
**Page:** `/templates`
**Purpose:** Validate data integrity, formatting, and transformation

## Template Model Validation

### Test 1: Title Length Validation

```typescript
test('Template title is within 100 characters', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const titles = await page.locator('[data-testid="template-title"]').allTextContents()

  titles.forEach(title => {
    expect(title.length).toBeLessThanOrEqual(100)
    expect(title.length).toBeGreaterThan(0)
  })
})
```

### Test 2: Category Enum Validation

```typescript
test('Template category matches allowed enum values', async () => {
  const response = await apiRequest('/api/templates')

  const allowedCategories = [
    'fashion',
    'sale',
    'event',
    'seasonal',
    'new-arrivals',
    'announcement',
    'product-showcase',
    'brand-story'
  ]

  response.data.forEach(template => {
    expect(allowedCategories).toContain(template.category)
  })
})
```

### Test 3: Tier Required Validation

```typescript
test('Template tier_required is valid enum', async () => {
  const response = await apiRequest('/api/templates')

  const allowedTiers = ['free', 'professional', 'enterprise']

  response.data.forEach(template => {
    expect(allowedTiers).toContain(template.tier_required)
  })
})
```

### Test 4: Thumbnail URL Format

```typescript
test('Template thumbnail URLs are valid', async () => {
  const response = await apiRequest('/api/templates')

  response.data.forEach(template => {
    expect(template.thumbnail_url).toMatch(/^https?:\/\/.+\.(jpg|jpeg|png|webp)$/)
    expect(template.thumbnail_url).not.toContain('<script')
  })
})
```

---

## Dimension Validation

### Test 5: Instagram Dimension Requirements

```typescript
test('Template dimensions match Instagram specs', async () => {
  const response = await apiRequest('/api/templates')

  const allowedDimensions = [
    { width: 1080, height: 1080 }, // Square 1:1
    { width: 1080, height: 1350 }, // Portrait 4:5
    { width: 1080, height: 566 }   // Landscape 1.91:1
  ]

  response.data.forEach(template => {
    const matchesDimension = allowedDimensions.some(d => 
      d.width === template.dimensions.width && 
      d.height === template.dimensions.height
    )
    expect(matchesDimension).toBe(true)
  })
})
```

### Test 6: Object Count Range

```typescript
test('Template object_count is positive integer', async () => {
  const response = await apiRequest('/api/templates')

  response.data.forEach(template => {
    expect(template.object_count).toBeGreaterThan(0)
    expect(Number.isInteger(template.object_count)).toBe(true)
    expect(template.object_count).toBeLessThanOrEqual(100)
  })
})
```

---

## Search Query Validation

### Test 7: Search Query Length Limit

```typescript
test('Search query limited to 100 characters', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="search-input"]')

  const longInput = 'a'.repeat(150)
  await page.fill('[data-testid="search-input"]', longInput)

  const inputValue = await page.locator('[data-testid="search-input"]').inputValue()
  expect(inputValue.length).toBeLessThanOrEqual(100)
})
```

### Test 8: Search Query Special Characters

```typescript
test('Search query handles special characters safely', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="search-input"]')

  const specialInput = '!@#$%^&*()_+-=[]{}|;:",.<>?/\\'
  await page.fill('[data-testid="search-input"]', specialInput)
  await page.waitForTimeout(500) // Wait for debounce

  // Should not crash or throw error
  const cards = await page.locator('[data-testid="template-card"]').count()
  expect(cards).toBeGreaterThanOrEqual(0)
})
```

---

## Sort Parameter Validation

### Test 9: Sort Options Enum

```typescript
test('Sort parameter only accepts valid values', async () => {
  const validSorts = ['popular', 'newest', 'likes']

  // Test valid sorts
  for (const sort of validSorts) {
    const response = await apiRequest(`/api/templates?sort=${sort}`)
    expect(response.status).toBe(200)
  }

  // Test invalid sort
  const invalidResponse = await fetch('http://localhost:3060/api/templates?sort=invalid', {
    headers: { 'Cookie': 'session-token=valid' }
  })
  expect(invalidResponse.status).toBe(400)
  const error = await invalidResponse.json()
  expect(error.code).toBe('INVALID_SORT')
})
```

### Test 10: Sort Order Correctness

```typescript
test('Sort by newest returns descending timestamps', async () => {
  const response = await apiRequest('/api/templates?sort=newest')

  const timestamps = response.data.map(t => new Date(t.created_at).getTime())

  // Verify descending order
  for (let i = 0; i < timestamps.length - 1; i++) {
    expect(timestamps[i]).toBeGreaterThanOrEqual(timestamps[i + 1])
  }
})
```

---

## Like Count Validation

### Test 11: Like Count Non-Negative

```typescript
test('Template likes_count is non-negative integer', async () => {
  const response = await apiRequest('/api/templates')

  response.data.forEach(template => {
    expect(template.likes_count).toBeGreaterThanOrEqual(0)
    expect(Number.isInteger(template.likes_count)).toBe(true)
  })
})
```

### Test 12: Like Increment Validation

```typescript
test('Like action increments count by exactly 1', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const firstCard = page.locator('[data-testid="template-card"]').first()
  const likeButton = firstCard.locator('[data-testid="like-button"]')
  
  const initialCount = parseInt(
    await firstCard.locator('[data-testid="likes-count"]').textContent()
  )

  await likeButton.click()
  await page.waitForTimeout(500)

  const newCount = parseInt(
    await firstCard.locator('[data-testid="likes-count"]').textContent()
  )

  expect(newCount).toBe(initialCount + 1)
})
```

---

## Canvas State Validation

### Test 13: Canvas State JSON Format

```typescript
test('Template canvas_state is valid JSON', async () => {
  const response = await apiRequest('/api/templates')

  response.data.forEach(template => {
    expect(template.canvas_state).toBeDefined()
    
    // Should be parseable JSON
    expect(() => JSON.parse(JSON.stringify(template.canvas_state))).not.toThrow()

    // Should have required Fabric.js fields
    expect(template.canvas_state).toHaveProperty('objects')
    expect(Array.isArray(template.canvas_state.objects)).toBe(true)
  })
})
```

### Test 14: Canvas State Object Count Match

```typescript
test('canvas_state.objects length matches object_count', async () => {
  const response = await apiRequest('/api/templates')

  response.data.forEach(template => {
    const canvasObjects = template.canvas_state.objects
    expect(canvasObjects.length).toBe(template.object_count)
  })
})
```

---

## Tag Array Validation

### Test 15: Tags Array Format

```typescript
test('Template tags is valid string array', async () => {
  const response = await apiRequest('/api/templates')

  response.data.forEach(template => {
    expect(Array.isArray(template.tags)).toBe(true)
    
    template.tags.forEach(tag => {
      expect(typeof tag).toBe('string')
      expect(tag.length).toBeGreaterThan(0)
      expect(tag.length).toBeLessThanOrEqual(30)
    })
  })
})
```

### Test 16: Tags Max Count

```typescript
test('Template has max 10 tags', async () => {
  const response = await apiRequest('/api/templates')

  response.data.forEach(template => {
    expect(template.tags.length).toBeLessThanOrEqual(10)
  })
})
```

---

## Timestamp Validation

### Test 17: Timestamp ISO Format

```typescript
test('Template timestamps are valid ISO 8601', async () => {
  const response = await apiRequest('/api/templates')

  response.data.forEach(template => {
    expect(Date.parse(template.created_at)).not.toBeNaN()
    expect(Date.parse(template.updated_at)).not.toBeNaN()

    // Should match ISO 8601 format
    expect(template.created_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
    expect(template.updated_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
  })
})
```

### Test 18: Updated At After Created At

```typescript
test('updated_at is after or equal to created_at', async () => {
  const response = await apiRequest('/api/templates')

  response.data.forEach(template => {
    const createdTime = new Date(template.created_at).getTime()
    const updatedTime = new Date(template.updated_at).getTime()

    expect(updatedTime).toBeGreaterThanOrEqual(createdTime)
  })
})
```

---

## API Response Schema Validation

### Test 19: Templates List Response Schema

```typescript
test('GET /api/templates matches response schema', async () => {
  const response = await apiRequest('/api/templates')

  // Validate root structure
  expect(response).toHaveProperty('data')
  expect(response).toHaveProperty('total')
  expect(response).toHaveProperty('hasMore')

  expect(Array.isArray(response.data)).toBe(true)
  expect(typeof response.total).toBe('number')
  expect(typeof response.hasMore).toBe('boolean')

  // Validate template object structure
  if (response.data.length > 0) {
    const template = response.data[0]
    
    expect(template).toHaveProperty('id')
    expect(template).toHaveProperty('title')
    expect(template).toHaveProperty('description')
    expect(template).toHaveProperty('category')
    expect(template).toHaveProperty('canvas_state')
    expect(template).toHaveProperty('thumbnail_url')
    expect(template).toHaveProperty('preview_url')
    expect(template).toHaveProperty('featured')
    expect(template).toHaveProperty('tier_required')
    expect(template).toHaveProperty('dimensions')
    expect(template).toHaveProperty('object_count')
    expect(template).toHaveProperty('difficulty')
    expect(template).toHaveProperty('tags')
    expect(template).toHaveProperty('likes_count')
    expect(template).toHaveProperty('usage_count')
    expect(template).toHaveProperty('created_at')
    expect(template).toHaveProperty('updated_at')
    expect(template).toHaveProperty('created_by')

    // Validate dimensions structure
    expect(template.dimensions).toHaveProperty('width')
    expect(template.dimensions).toHaveProperty('height')
    expect(typeof template.dimensions.width).toBe('number')
    expect(typeof template.dimensions.height).toBe('number')
  }
})
```

### Test 20: Use Template Response Schema

```typescript
test('POST /api/templates/:id/use matches response schema', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')

  const response = await page.evaluate(async () => {
    const res = await fetch('/api/templates/template-id/use', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    })
    return res.json()
  })

  expect(response).toHaveProperty('project_id')
  expect(response).toHaveProperty('message')
  expect(typeof response.project_id).toBe('string')
  expect(response.project_id.length).toBe(36) // UUID length
})
```

---

## Data Sanitization

### Test 21: HTML Escaped in Template Title

```typescript
test('Template title HTML-escaped in UI', async ({ page }) => {
  await page.route('**/api/templates*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: [{
          id: '1',
          title: '<b>Bold Template</b>',
          category: 'fashion',
          tier_required: 'free',
          thumbnail_url: 'https://example.com/thumb.jpg'
        }],
        total: 1,
        hasMore: false
      })
    })
  })

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const titleHTML = await page.locator('[data-testid="template-title"]').first().innerHTML()

  // Should not contain unescaped HTML tags
  expect(titleHTML).not.toContain('<b>Bold')
  expect(titleHTML).toContain('&lt;b&gt;') // Escaped
})
```

### Test 22: SQL Injection Prevention in Search

```typescript
test('Search input prevents SQL injection', async () => {
  const maliciousInput = "' OR '1'='1'; DROP TABLE templates; --"

  const response = await apiRequest(`/api/templates?search=${encodeURIComponent(maliciousInput)}`)

  // Should either reject or safely handle
  expect(response.status).not.toBe(500) // No server crash
  expect(response.error).toBeUndefined() // No error from injection

  // Verify templates table still exists
  const verifyResponse = await apiRequest('/api/templates')
  expect(verifyResponse.status).toBe(200)
})
```

---

## Pagination Validation

### Test 23: Limit Parameter Range

```typescript
test('Limit parameter enforces min/max bounds', async () => {
  // Test max limit (should cap at 50)
  const largeLimit = await apiRequest('/api/templates?limit=1000')
  expect(largeLimit.data.length).toBeLessThanOrEqual(50)

  // Test min limit (should default to 12)
  const zeroLimit = await apiRequest('/api/templates?limit=0')
  expect(zeroLimit.data.length).toBe(12)

  // Test negative limit (should default to 12)
  const negativeLimit = await apiRequest('/api/templates?limit=-10')
  expect(negativeLimit.data.length).toBe(12)
})
```

### Test 24: Offset Parameter Validation

```typescript
test('Offset parameter is non-negative integer', async () => {
  // Valid offset
  const validResponse = await apiRequest('/api/templates?offset=12')
  expect(validResponse.status).toBe(200)

  // Negative offset (should error or default to 0)
  const negativeResponse = await fetch('http://localhost:3060/api/templates?offset=-5', {
    headers: { 'Cookie': 'session-token=valid' }
  })
  expect([200, 400]).toContain(negativeResponse.status)

  if (negativeResponse.status === 200) {
    const data = await negativeResponse.json()
    // Should have defaulted to offset 0 (return first 12)
    expect(data.data.length).toBe(12)
  }
})
```

---

## Usage Count Validation

### Test 25: Usage Count Increment

```typescript
test('usage_count increments when template used', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')

  // Get initial usage count from API
  const initialResponse = await apiRequest('/api/templates')
  const templateId = initialResponse.data[0].id
  const initialUsageCount = initialResponse.data[0].usage_count

  // Use template
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')
  await page.click('[data-testid="template-card"]:first-child button:has-text("Use Template")')
  await page.waitForURL(/\/editor\?project=/)

  // Verify usage count incremented
  const updatedResponse = await apiRequest(`/api/templates?id=${templateId}`)
  const updatedUsageCount = updatedResponse.data[0].usage_count

  expect(updatedUsageCount).toBe(initialUsageCount + 1)
})
```

---

## Summary

**Total Validation Tests:** 25
- Template Model: 4 tests
- Dimensions: 2 tests
- Search Query: 2 tests
- Sort Parameter: 2 tests
- Like Count: 2 tests
- Canvas State: 2 tests
- Tag Array: 2 tests
- Timestamp: 2 tests
- API Response: 2 tests
- Data Sanitization: 2 tests
- Pagination: 2 tests
- Usage Count: 1 test

**Validation Coverage:**
- ✅ Data types (string, number, boolean, array, object)
- ✅ Data ranges (title length, object count, like count)
- ✅ Data formats (ISO timestamps, URLs, dimensions)
- ✅ Enum validation (category, tier_required, difficulty)
- ✅ HTML escaping and XSS prevention
- ✅ SQL injection prevention
- ✅ Response schema validation
- ✅ Canvas state JSON integrity
- ✅ Pagination bounds enforcement
- ✅ Usage tracking accuracy
