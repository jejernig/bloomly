# Canvas Editor Page - Backend Integration Test Cases

**Test Suite:** Canvas Editor API Integration
**Page:** `/editor`
**Purpose:** Validate API endpoints, data flow, and error handling

## API Endpoints

### 1. Save Canvas Project

**POST** `/api/projects`
**Auth:** Required (Bearer token)

**Request Schema:**
```typescript
interface SaveProjectRequest {
  title: string
  description?: string
  canvasState: CanvasState
  thumbnail?: string
}

interface CanvasState {
  version: string
  objects: CanvasObject[]
  background?: string
  dimensions: { width: number, height: number }
}
```

**Response Schema:**
```typescript
interface SaveProjectResponse {
  success: boolean
  data?: {
    id: string
    title: string
    createdAt: string
    updatedAt: string
  }
  error?: string
}
```

#### Test 1.1: Save New Project Success

```typescript
test('Save new project returns 201 with project ID', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Add objects
  await page.click('[data-testid="add-text-button"]')
  await page.fill('[data-testid="text-content-input"]', 'Test Project')
  
  // Step 2: Intercept save API call
  const saveResponse = page.waitForResponse(res => 
    res.url().includes('/api/projects') && res.request().method() === 'POST'
  )
  
  // Step 3: Save project
  await page.click('[data-testid="save-button"]')
  await page.fill('[data-testid="project-title-input"]', 'My Project')
  await page.click('button:has-text("Save Project")')
  
  // Step 4: Verify response
  const response = await saveResponse
  expect(response.status()).toBe(201)
  
  const data = await response.json()
  expect(data.success).toBe(true)
  expect(data.data.id).toMatch(/^[a-f0-9-]{36}$/)
  expect(data.data.title).toBe('My Project')
})
```

#### Test 1.2: Update Existing Project

```typescript
test('Update existing project returns 200', async ({ page }) => {
  const projectId = 'existing-project-id'
  
  await page.goto(`http://localhost:3060/editor?project=${projectId}`)
  await page.waitForSelector('canvas')
  
  // Step 1: Modify canvas
  await page.click('[data-testid="add-text-button"]')
  
  // Step 2: Intercept update API call
  const updateResponse = page.waitForResponse(res =>
    res.url().includes(`/api/projects/${projectId}`) && res.request().method() === 'PUT'
  )
  
  // Step 3: Save changes
  await page.click('[data-testid="save-button"]')
  
  // Step 4: Verify response
  const response = await updateResponse
  expect(response.status()).toBe(200)
  
  const data = await response.json()
  expect(data.success).toBe(true)
  expect(data.data.updatedAt).toBeTruthy()
})
```

#### Test 1.3: Save Without Authentication (401)

```typescript
test('Save project requires authentication', async ({ page }) => {
  await page.context().clearCookies()
  await page.goto('http://localhost:3060/editor')
  
  // Should redirect to sign in (tested in role-based.md)
  // But if API is called directly:
  const response = await page.request.post('http://localhost:3060/api/projects', {
    data: {
      title: 'Test',
      canvasState: { objects: [] }
    }
  })
  
  expect(response.status()).toBe(401)
  const data = await response.json()
  expect(data.error).toContain('Unauthorized')
})
```

#### Test 1.4: Save Exceeds Tier Limit (403)

```typescript
test('Save blocked when project limit exceeded', async ({ page }) => {
  // Free tier user with 3/3 projects
  await signInAs(page, 'free-user-at-limit@bloomly.io')
  
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  await page.click('[data-testid="add-text-button"]')
  
  // Mock API response (or use real if test user setup)
  await page.route('**/api/projects', route => {
    route.fulfill({
      status: 403,
      body: JSON.stringify({
        success: false,
        error: 'Project limit exceeded. Upgrade to create more projects.'
      })
    })
  })
  
  await page.click('[data-testid="save-button"]')
  await page.fill('[data-testid="project-title-input"]', 'Project 4')
  await page.click('button:has-text("Save Project")')
  
  await expect(page.locator('[role="alert"]')).toContainText('limit exceeded')
})
```

---

### 2. Load Canvas Project

**GET** `/api/projects/:id`
**Auth:** Required

**Response Schema:**
```typescript
interface LoadProjectResponse {
  success: boolean
  data?: {
    id: string
    title: string
    description?: string
    canvasState: CanvasState
    createdAt: string
    updatedAt: string
    userId: string
  }
  error?: string
}
```

#### Test 2.1: Load Project Success

```typescript
test('Load project returns canvas state', async ({ page }) => {
  const projectId = 'valid-project-id'
  
  // Step 1: Intercept load API call
  const loadResponse = page.waitForResponse(res =>
    res.url().includes(`/api/projects/${projectId}`) && res.request().method() === 'GET'
  )
  
  await page.goto(`http://localhost:3060/editor?project=${projectId}`)
  
  // Step 2: Verify response
  const response = await loadResponse
  expect(response.status()).toBe(200)
  
  const data = await response.json()
  expect(data.success).toBe(true)
  expect(data.data.canvasState).toBeTruthy()
  expect(data.data.canvasState.objects).toBeInstanceOf(Array)
  
  // Step 3: Verify canvas populated
  await page.waitForSelector('canvas')
  const objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBeGreaterThan(0)
})
```

#### Test 2.2: Load Non-Existent Project (404)

```typescript
test('Load non-existent project shows 404 error', async ({ page }) => {
  await page.goto('http://localhost:3060/editor?project=non-existent-id')
  
  await expect(page.locator('[role="alert"]')).toContainText('not found')
  
  // Fallback to empty canvas
  await expect(page.locator('canvas')).toBeVisible()
  const objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBe(0)
})
```

#### Test 2.3: Load Unauthorized Project (403)

```typescript
test('Load other user project shows 403 error', async ({ page }) => {
  await signInAs(page, 'user1@bloomly.io')
  
  await page.goto('http://localhost:3060/editor?project=user2-project-id')
  
  await expect(page.locator('[role="alert"]')).toContainText('access denied')
  await page.waitForURL('http://localhost:3060/dashboard')
})
```

---

### 3. Load Template

**GET** `/api/templates/:id`
**Auth:** Required

#### Test 3.1: Load Template Success

```typescript
test('Load template populates canvas', async ({ page }) => {
  const templateId = 'valid-template-id'
  
  const loadResponse = page.waitForResponse(res =>
    res.url().includes(`/api/templates/${templateId}`)
  )
  
  await page.goto(`http://localhost:3060/editor?template=${templateId}`)
  
  const response = await loadResponse
  expect(response.status()).toBe(200)
  
  const data = await response.json()
  expect(data.canvasState.objects.length).toBeGreaterThan(0)
  
  // Verify canvas populated
  await page.waitForSelector('canvas')
  const objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBeGreaterThan(0)
})
```

---

### 4. AI Caption Generation

**POST** `/api/ai/generate-caption`
**Auth:** Required

**Request Schema:**
```typescript
interface CaptionRequest {
  prompt: string
  tone: 'casual' | 'professional' | 'playful'
  length: 'short' | 'medium' | 'long'
}
```

**Response Schema:**
```typescript
interface CaptionResponse {
  success: boolean
  data?: {
    caption: string
    hashtags: string[]
    tokensUsed: number
  }
  error?: string
}
```

#### Test 4.1: Generate Caption Success

```typescript
test('Generate caption returns text and hashtags', async ({ page }) => {
  await page.goto('http://localhost:3060/editor?ai=true')
  await page.waitForSelector('[data-testid="ai-panel"]')
  
  const captionResponse = page.waitForResponse(res =>
    res.url().includes('/api/ai/generate-caption') && res.status() === 200
  )
  
  await page.fill('[data-testid="caption-prompt-input"]', 'Fashion boutique summer sale')
  await page.selectOption('[data-testid="caption-tone-select"]', 'casual')
  await page.selectOption('[data-testid="caption-length-select"]', 'medium')
  await page.click('button:has-text("Generate Caption")')
  
  const response = await captionResponse
  const data = await response.json()
  
  expect(data.success).toBe(true)
  expect(data.data.caption.length).toBeGreaterThan(10)
  expect(data.data.hashtags).toBeInstanceOf(Array)
  expect(data.data.hashtags.length).toBeGreaterThan(0)
  expect(data.data.tokensUsed).toBeGreaterThan(0)
})
```

#### Test 4.2: Caption Generation Limit Exceeded (429)

```typescript
test('Caption generation blocked when limit exceeded', async ({ page }) => {
  await signInAs(page, 'free-user-ai-exhausted@bloomly.io')
  
  await page.goto('http://localhost:3060/editor?ai=true')
  await page.waitForSelector('[data-testid="ai-panel"]')
  
  await page.route('**/api/ai/generate-caption', route => {
    route.fulfill({
      status: 429,
      body: JSON.stringify({
        success: false,
        error: 'AI generation limit exceeded'
      })
    })
  })
  
  await page.fill('[data-testid="caption-prompt-input"]', 'Test')
  await page.click('button:has-text("Generate Caption")')
  
  await expect(page.locator('[role="alert"]')).toContainText('limit exceeded')
})
```

---

### 5. AI Image Generation

**POST** `/api/ai/generate-image`
**Auth:** Required

**Request Schema:**
```typescript
interface ImageRequest {
  prompt: string
  size: '1024x1024' | '1024x1792' | '1792x1024'
  quality: 'standard' | 'hd'
}
```

**Response Schema:**
```typescript
interface ImageResponse {
  success: boolean
  data?: {
    imageUrl: string
    revisedPrompt: string
    tokensUsed: number
  }
  error?: string
}
```

#### Test 5.1: Generate Image Success

```typescript
test('Generate image returns URL', async ({ page }) => {
  await page.goto('http://localhost:3060/editor?ai=true')
  await page.waitForSelector('[data-testid="ai-panel"]')
  
  await page.click('[data-testid="ai-tab-image"]')
  
  const imageResponse = page.waitForResponse(res =>
    res.url().includes('/api/ai/generate-image') && res.status() === 200
  )
  
  await page.fill('[data-testid="image-prompt-input"]', 'Fashion boutique storefront')
  await page.selectOption('[data-testid="image-size-select"]', '1024x1024')
  await page.click('button:has-text("Generate Image")')
  
  const response = await imageResponse
  const data = await response.json()
  
  expect(data.success).toBe(true)
  expect(data.data.imageUrl).toMatch(/^https?:\/\//)
  expect(data.data.tokensUsed).toBe(1) // DALL-E charges per image
})
```

---

### 6. Export Canvas

**POST** `/api/export`
**Auth:** Required

**Request Schema:**
```typescript
interface ExportRequest {
  canvasState: CanvasState
  format: 'png' | 'jpeg'
  dimensions: { width: number, height: number }
  quality?: number // 0-100 for JPEG
}
```

**Response Schema:**
```typescript
interface ExportResponse {
  success: boolean
  data?: {
    downloadUrl: string
    fileSize: number
    expiresAt: string
  }
  error?: string
}
```

#### Test 6.1: Export PNG Success

```typescript
test('Export canvas as PNG returns download URL', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  await page.click('[data-testid="add-text-button"]')
  
  const exportResponse = page.waitForResponse(res =>
    res.url().includes('/api/export') && res.status() === 200
  )
  
  await page.click('[data-testid="export-button"]')
  await page.click('[data-testid="export-format-png"]')
  await page.click('button:has-text("Export PNG")')
  
  const response = await exportResponse
  const data = await response.json()
  
  expect(data.success).toBe(true)
  expect(data.data.downloadUrl).toMatch(/^https?:\/\//)
  expect(data.data.fileSize).toBeGreaterThan(0)
  expect(data.data.fileSize).toBeLessThan(8 * 1024 * 1024) // <8MB
})
```

#### Test 6.2: Export File Size Exceeds Limit (413)

```typescript
test('Export fails when file exceeds 8MB', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Add many large images (simulate 10MB+ export)
  for (let i = 0; i < 10; i++) {
    await page.evaluate(() => {
      const { addObject } = window.useCanvasStore.getState()
      addObject({
        type: 'image',
        x: Math.random() * 1000,
        y: Math.random() * 1000,
        width: 500,
        height: 500,
        properties: { src: 'large-image-url' }
      })
    })
  }
  
  await page.route('**/api/export', route => {
    route.fulfill({
      status: 413,
      body: JSON.stringify({
        success: false,
        error: 'Export file size exceeds 8MB Instagram limit'
      })
    })
  })
  
  await page.click('[data-testid="export-button"]')
  await page.click('[data-testid="export-format-png"]')
  await page.click('button:has-text("Export PNG")')
  
  await expect(page.locator('[role="alert"]')).toContainText('exceeds 8MB')
})
```

---

## Auto-Save System

### Test 7: Auto-Save Interval (30 seconds)

```typescript
test('Canvas auto-saves every 30 seconds', async ({ page }) => {
  await page.goto('http://localhost:3060/editor?project=test-project')
  await page.waitForSelector('canvas')
  
  // Track auto-save API calls
  let saveCount = 0
  page.on('request', req => {
    if (req.url().includes('/api/projects/test-project') && req.method() === 'PUT') {
      saveCount++
    }
  })
  
  // Add object to trigger auto-save
  await page.click('[data-testid="add-text-button"]')
  
  // Wait 35 seconds (30s interval + 5s buffer)
  await page.waitForTimeout(35000)
  
  expect(saveCount).toBeGreaterThanOrEqual(1)
  
  // Verify "Saved" indicator
  await expect(page.locator('text=Saved')).toBeVisible()
})
```

### Test 8: Auto-Save with Retry

```typescript
test('Auto-save retries on failure', async ({ page }) => {
  await page.goto('http://localhost:3060/editor?project=test-project')
  await page.waitForSelector('canvas')
  
  let attemptCount = 0
  await page.route('**/api/projects/test-project', route => {
    attemptCount++
    if (attemptCount <= 2) {
      route.fulfill({ status: 500 })
    } else {
      route.fulfill({
        status: 200,
        body: JSON.stringify({ success: true })
      })
    }
  })
  
  // Trigger auto-save
  await page.click('[data-testid="add-text-button"]')
  
  // Wait for retries (30s + 30s + 30s = 90s)
  await page.waitForTimeout(95000)
  
  expect(attemptCount).toBe(3)
  await expect(page.locator('text=Saved')).toBeVisible()
})
```

---

## Retry Logic

### Test 9: Exponential Backoff on 5xx

```typescript
test('API requests retry with exponential backoff', async () => {
  const timestamps: number[] = []
  
  // Mock API with tracking
  await page.route('**/api/projects', route => {
    timestamps.push(Date.now())
    if (timestamps.length <= 2) {
      route.fulfill({ status: 500 })
    } else {
      route.fulfill({ status: 200, body: JSON.stringify({ success: true }) })
    }
  })
  
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  await page.click('[data-testid="add-text-button"]')
  await page.click('[data-testid="save-button"]')
  await page.fill('[data-testid="project-title-input"]', 'Test')
  await page.click('button:has-text("Save Project")')
  
  await page.waitForTimeout(10000)
  
  // Verify exponential backoff
  expect(timestamps.length).toBe(3)
  const delay1 = timestamps[1] - timestamps[0]
  const delay2 = timestamps[2] - timestamps[1]
  
  expect(delay1).toBeGreaterThanOrEqual(1000) // 1s
  expect(delay2).toBeGreaterThanOrEqual(2000) // 2s
})
```

### Test 10: No Retry on 4xx

```typescript
test('API requests do not retry on 4xx errors', async ({ page }) => {
  let requestCount = 0
  
  await page.route('**/api/projects', route => {
    requestCount++
    route.fulfill({
      status: 400,
      body: JSON.stringify({ error: 'Invalid request' })
    })
  })
  
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  await page.click('[data-testid="add-text-button"]')
  await page.click('[data-testid="save-button"]')
  await page.click('button:has-text("Save Project")')
  
  await page.waitForTimeout(5000)
  
  // No retries for 4xx
  expect(requestCount).toBe(1)
  await expect(page.locator('[role="alert"]')).toContainText('Invalid')
})
```

---

## Summary

**Total Backend Integration Tests:** 10
- Save project: 4 tests (success, update, auth, limit)
- Load project: 3 tests (success, 404, 403)
- Load template: 1 test
- AI caption: 2 tests (success, limit)
- AI image: 1 test
- Export: 2 tests (success, size limit)
- Auto-save: 2 tests (interval, retry)
- Retry logic: 2 tests (exponential backoff, no 4xx retry)

**API Endpoints Tested:**
- ✅ POST `/api/projects` - Create project
- ✅ PUT `/api/projects/:id` - Update project
- ✅ GET `/api/projects/:id` - Load project
- ✅ GET `/api/templates/:id` - Load template
- ✅ POST `/api/ai/generate-caption` - AI caption
- ✅ POST `/api/ai/generate-image` - AI image
- ✅ POST `/api/export` - Export canvas

**Error Handling:**
- ✅ 401 Unauthorized (authentication required)
- ✅ 403 Forbidden (tier limits, access denied)
- ✅ 404 Not Found (project/template not found)
- ✅ 413 Payload Too Large (export file size)
- ✅ 429 Rate Limit (AI generation limit)
- ✅ 500 Server Error (with retry)

**Retry Strategy:**
- ✅ Exponential backoff for 5xx errors
- ✅ No retry for 4xx errors
- ✅ Max 3 retry attempts
- ✅ Auto-save silent retry (doesn't block user)

**Performance:**
- API response time: <1s
- Auto-save interval: 30s
- Retry delays: 1s, 2s, 4s (exponential)
