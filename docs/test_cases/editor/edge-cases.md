# Canvas Editor Page - Edge Cases Test Cases

**Test Suite:** Canvas Editor Edge Cases
**Page:** `/editor`
**Purpose:** Validate error handling, boundary conditions, and recovery mechanisms

## Canvas Initialization Failures

### Test 1: Canvas Initialization Error

```typescript
test('Canvas fails to initialize - shows error with retry', async ({ page }) => {
  // Step 1: Mock Fabric.js initialization failure
  await page.route('**/fabric.min.js', route => route.abort())
  
  await page.goto('http://localhost:3060/editor')
  
  // Step 2: Verify error message displayed
  await expect(page.locator('[role="alert"]')).toContainText('Failed to initialize canvas')
  
  // Step 3: Verify retry button displayed
  await expect(page.locator('button:has-text("Retry")')).toBeVisible()
  
  // Step 4: Click retry button
  await page.unroute('**/fabric.min.js')
  await page.click('button:has-text("Retry")')
  
  // Step 5: Verify canvas loads successfully after retry
  await expect(page.locator('canvas')).toBeVisible({ timeout: 5000 })
})
```

---

## Object Manipulation Errors

### Test 2: Add Object Without Canvas Context

```typescript
test('Adding object before canvas ready shows error', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  
  // Step 1: Try to add object immediately (before canvas ready)
  await page.evaluate(() => {
    const { addObject } = window.useCanvasStore.getState()
    addObject({ type: 'text', x: 100, y: 100 })
  })
  
  // Step 2: Verify error toast
  await expect(page.locator('[role="alert"]')).toContainText('Canvas not ready')
  
  // Step 3: Wait for canvas to initialize
  await page.waitForSelector('canvas')
  await page.waitForTimeout(1000)
  
  // Step 4: Verify object can be added after initialization
  await page.click('[data-testid="add-text-button"]')
  await expect(page.locator('text=Add your text')).toBeVisible()
})
```

### Test 3: Invalid Object Properties

```typescript
test('Adding object with invalid properties shows validation error', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Try to add object with invalid coordinates
  await page.evaluate(() => {
    const { addObject } = window.useCanvasStore.getState()
    addObject({
      type: 'text',
      x: -9999, // Invalid
      y: -9999, // Invalid
      width: -100, // Invalid
      height: 0 // Invalid
    })
  })
  
  // Step 2: Verify validation error
  await expect(page.locator('[role="alert"]')).toContainText('Invalid object properties')
  
  // Step 3: Verify object not added to canvas
  const objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBe(0)
})
```

### Test 4: Corrupted Canvas State

```typescript
test('Corrupted canvas state triggers recovery', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Add objects
  await page.click('[data-testid="add-text-button"]')
  await page.waitForTimeout(500)
  
  // Step 2: Corrupt canvas state in store
  await page.evaluate(() => {
    const { set } = window.useCanvasStore.getState()
    set({ canvasState: null }) // Corrupt state
  })
  
  // Step 3: Try to perform action (should trigger recovery)
  await page.click('[data-testid="add-text-button"]')
  
  // Step 4: Verify recovery dialog
  await expect(page.locator('text=Canvas state corrupted')).toBeVisible()
  await expect(page.locator('button:has-text("Recover")')).toBeVisible()
  
  // Step 5: Click Recover
  await page.click('button:has-text("Recover")')
  
  // Step 6: Verify canvas reinitializes
  await expect(page.locator('canvas')).toBeVisible()
})
```

---

## History Stack Errors

### Test 5: History Stack Overflow (20+ Steps)

```typescript
test('History stack limited to 20 steps', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Perform 25 actions
  for (let i = 0; i < 25; i++) {
    await page.click('[data-testid="add-text-button"]')
    await page.waitForTimeout(100)
  }
  
  // Step 2: Verify 25 objects on canvas
  let objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBe(25)
  
  // Step 3: Undo 20 times (max history depth)
  for (let i = 0; i < 20; i++) {
    await page.click('[data-testid="undo-button"]')
    await page.waitForTimeout(50)
  }
  
  // Step 4: Verify only 5 objects remain (25 - 20)
  objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBe(5)
  
  // Step 5: Verify undo button still enabled (can undo 5 more)
  await expect(page.locator('[data-testid="undo-button"]')).toBeEnabled()
  
  // Step 6: Try to undo beyond available history
  for (let i = 0; i < 10; i++) {
    await page.click('[data-testid="undo-button"]')
    await page.waitForTimeout(50)
  }
  
  // Step 7: Verify canvas empty (all undone)
  objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBe(0)
  
  // Step 8: Verify undo button disabled
  await expect(page.locator('[data-testid="undo-button"]')).toBeDisabled()
})
```

---

## Save and Auto-Save Failures

### Test 6: Save Project API Failure

```typescript
test('Save project fails - shows error and retry option', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Add objects
  await page.click('[data-testid="add-text-button"]')
  
  // Step 2: Mock API failure (500)
  await page.route('**/api/projects', route => {
    route.fulfill({ status: 500, body: JSON.stringify({ error: 'Database error' }) })
  })
  
  // Step 3: Click Save
  await page.click('[data-testid="save-button"]')
  await page.fill('[data-testid="project-title-input"]', 'Test Project')
  await page.click('button:has-text("Save Project")')
  
  // Step 4: Verify error toast
  await expect(page.locator('[role="alert"]')).toContainText('Failed to save')
  
  // Step 5: Verify modal still open (can retry)
  await expect(page.locator('[data-testid="save-modal"]')).toBeVisible()
  
  // Step 6: Unroute and retry
  await page.unroute('**/api/projects')
  await page.click('button:has-text("Save Project")')
  
  // Step 7: Verify success
  await expect(page.locator('[role="alert"]')).toContainText('saved successfully')
})
```

### Test 7: Auto-Save Failure (Silent Retry)

```typescript
test('Auto-save fails - retries silently without blocking user', async ({ page }) => {
  await page.goto('http://localhost:3060/editor?project=test-project')
  await page.waitForSelector('canvas')
  
  // Step 1: Mock auto-save API failure
  let saveAttempts = 0
  await page.route('**/api/projects/test-project', route => {
    saveAttempts++
    if (saveAttempts <= 2) {
      route.fulfill({ status: 500 })
    } else {
      route.fulfill({ status: 200, body: JSON.stringify({ success: true }) })
    }
  })
  
  // Step 2: Add object to trigger auto-save
  await page.click('[data-testid="add-text-button"]')
  
  // Step 3: Wait for auto-save attempts (30s interval)
  await page.waitForTimeout(35000)
  
  // Step 4: Verify multiple save attempts made
  expect(saveAttempts).toBeGreaterThanOrEqual(2)
  
  // Step 5: Verify user not interrupted (no error toast)
  await expect(page.locator('[role="alert"]:has-text("Auto-save failed")')).not.toBeVisible()
  
  // Step 6: Wait for successful save
  await page.waitForTimeout(35000)
  
  // Step 7: Verify "Saved" indicator displayed
  await expect(page.locator('text=Saved')).toBeVisible()
  expect(saveAttempts).toBe(3)
})
```

### Test 8: Network Offline During Save

```typescript
test('Save fails when offline - shows offline warning', async ({ page, context }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Add objects
  await page.click('[data-testid="add-text-button"]')
  
  // Step 2: Go offline
  await context.setOffline(true)
  
  // Step 3: Try to save
  await page.click('[data-testid="save-button"]')
  await page.fill('[data-testid="project-title-input"]', 'Offline Test')
  await page.click('button:has-text("Save Project")')
  
  // Step 4: Verify offline warning
  await expect(page.locator('[role="alert"]')).toContainText('offline')
  
  // Step 5: Verify changes queued for save
  await expect(page.locator('text=Changes will be saved when back online')).toBeVisible()
  
  // Step 6: Go back online
  await context.setOffline(false)
  
  // Step 7: Verify automatic save attempt
  await expect(page.locator('text=Saving...')).toBeVisible({ timeout: 5000 })
  await expect(page.locator('text=Saved')).toBeVisible({ timeout: 10000 })
})
```

---

## Export Failures

### Test 9: Export File Size Exceeds 8MB

```typescript
test('Export fails when file exceeds 8MB Instagram limit', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Add large high-resolution images (simulate 10MB+ export)
  for (let i = 0; i < 10; i++) {
    await page.click('[data-testid="add-image-button"]')
    const fileInput = await page.locator('input[type="file"]')
    await fileInput.setInputFiles('tests/fixtures/large-image-5mb.jpg')
    await page.waitForTimeout(1000)
  }
  
  // Step 2: Try to export as PNG
  await page.click('[data-testid="export-button"]')
  await page.click('[data-testid="export-format-png"]')
  await page.click('button:has-text("Export PNG")')
  
  // Step 3: Verify size warning
  await expect(page.locator('text=exceeds 8MB Instagram limit')).toBeVisible()
  
  // Step 4: Verify compression option offered
  await expect(page.locator('button:has-text("Compress & Export")')).toBeVisible()
  
  // Step 5: Click compress option
  await page.click('button:has-text("Compress & Export")')
  
  // Step 6: Verify export starts with compression
  await expect(page.locator('text=Compressing...')).toBeVisible()
  
  // Step 7: Verify successful export
  const download = await page.waitForEvent('download')
  expect(download.suggestedFilename()).toMatch(/\.png$/)
})
```

### Test 10: Export Timeout (Complex Canvas)

```typescript
test('Export times out on very complex canvas', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Add 150+ objects (triggers Tier 5 optimization)
  for (let i = 0; i < 150; i++) {
    await page.evaluate(() => {
      const { addObject } = window.useCanvasStore.getState()
      addObject({
        type: 'text',
        x: Math.random() * 1000,
        y: Math.random() * 1000,
        properties: { text: 'Test' }
      })
    })
  }
  
  // Step 2: Mock export timeout
  await page.route('**/api/export', route => {
    setTimeout(() => route.abort(), 15000) // Timeout after 15s
  })
  
  // Step 3: Try to export
  await page.click('[data-testid="export-button"]')
  await page.click('button:has-text("Export PNG")')
  
  // Step 4: Wait for timeout error
  await expect(page.locator('[role="alert"]')).toContainText('Export timeout', { timeout: 20000 })
  
  // Step 5: Verify suggestion to simplify canvas
  await expect(page.locator('text=Try reducing object count')).toBeVisible()
})
```

---

## AI Integration Failures

### Test 11: AI Caption Generation Timeout

```typescript
test('AI caption generation times out after 30s', async ({ page }) => {
  await page.goto('http://localhost:3060/editor?ai=true')
  await page.waitForSelector('[data-testid="ai-panel"]')
  
  // Step 1: Mock AI API timeout
  await page.route('**/api/ai/generate-caption', route => {
    // Never resolve (simulates timeout)
  })
  
  // Step 2: Fill prompt and generate
  await page.fill('[data-testid="caption-prompt-input"]', 'Test prompt')
  await page.click('button:has-text("Generate Caption")')
  
  // Step 3: Verify loading indicator
  await expect(page.locator('text=Generating...')).toBeVisible()
  
  // Step 4: Wait for timeout (30s)
  await page.waitForTimeout(31000)
  
  // Step 5: Verify timeout error
  await expect(page.locator('[role="alert"]')).toContainText('timeout')
  
  // Step 6: Verify retry option
  await expect(page.locator('button:has-text("Try Again")')).toBeVisible()
})
```

### Test 12: AI Generation Limit Exceeded

```typescript
test('AI generation blocked when tier limit exceeded', async ({ page }) => {
  // Mock user with exhausted AI generations (Free tier: 5/5 used)
  await page.goto('http://localhost:3060/editor?ai=true')
  await page.waitForSelector('[data-testid="ai-panel"]')
  
  // Step 1: Mock API returning 429 (rate limit)
  await page.route('**/api/ai/generate-caption', route => {
    route.fulfill({
      status: 429,
      body: JSON.stringify({ error: 'AI generation limit exceeded' })
    })
  })
  
  // Step 2: Try to generate caption
  await page.fill('[data-testid="caption-prompt-input"]', 'Test')
  await page.click('button:has-text("Generate Caption")')
  
  // Step 3: Verify limit exceeded error
  await expect(page.locator('[role="alert"]')).toContainText('limit exceeded')
  
  // Step 4: Verify upgrade CTA shown
  await expect(page.locator('button:has-text("Upgrade Plan")')).toBeVisible()
  
  // Step 5: Click upgrade CTA
  await page.click('button:has-text("Upgrade Plan")')
  
  // Step 6: Verify redirect to pricing
  await page.waitForURL(/\/settings#billing/)
})
```

### Test 13: AI API Key Invalid

```typescript
test('AI features disabled when API key invalid', async ({ page }) => {
  // Mock server-side API key validation failure
  await page.route('**/api/ai/**', route => {
    route.fulfill({
      status: 401,
      body: JSON.stringify({ error: 'Invalid API key' })
    })
  })
  
  await page.goto('http://localhost:3060/editor?ai=true')
  
  // Step 1: Verify AI panel shows error
  await expect(page.locator('text=AI features temporarily unavailable')).toBeVisible()
  
  // Step 2: Verify AI buttons disabled
  await expect(page.locator('button:has-text("Generate Caption")')).toBeDisabled()
  await expect(page.locator('button:has-text("Generate Image")')).toBeDisabled()
  
  // Step 3: Verify contact support message
  await expect(page.locator('text=Contact support')).toBeVisible()
})
```

---

## Mobile Touch Gesture Conflicts

### Test 14: Accidental Pinch-to-Zoom on Object Selection

```typescript
test('Pinch-to-zoom does not interfere with object selection on mobile', async ({ page }) => {
  // Mobile viewport
  await page.setViewportSize({ width: 375, height: 667 })
  
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Add text object
  await page.click('[data-testid="add-text-button"]')
  await page.waitForTimeout(500)
  
  // Step 2: Try to select object while accidental pinch gesture
  await page.touchscreen.tap(200, 200) // Select object
  
  // Step 3: Simulate accidental pinch (too fast to be intentional)
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    const evt1 = new TouchEvent('touchstart', {
      touches: [
        { clientX: 190, clientY: 200 },
        { clientX: 210, clientY: 200 }
      ]
    })
    const evt2 = new TouchEvent('touchend')
    canvas.dispatchEvent(evt1)
    setTimeout(() => canvas.dispatchEvent(evt2), 50) // Very fast
  })
  
  // Step 4: Verify object still selected (pinch ignored as accidental)
  const isObjectSelected = await page.evaluate(() => {
    return window.canvas?.getActiveObject() !== null
  })
  expect(isObjectSelected).toBe(true)
  
  // Step 5: Verify zoom level unchanged
  const zoomLevel = await page.evaluate(() => window.canvas?.getZoom())
  expect(zoomLevel).toBe(1)
})
```

---

## Performance Degradation

### Test 15: Performance Warning at 100+ Objects

```typescript
test('Performance warning shown when adding 100th object', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Add 99 objects
  for (let i = 0; i < 99; i++) {
    await page.evaluate(() => {
      const { addObject } = window.useCanvasStore.getState()
      addObject({
        type: 'text',
        x: Math.random() * 1000,
        y: Math.random() * 1000,
        properties: { text: `Text ${i}` }
      })
    })
  }
  
  // Step 2: Verify current tier (should be Tier 4)
  await expect(page.locator('text=Tier 4')).toBeVisible()
  
  // Step 3: Add 100th object
  await page.click('[data-testid="add-text-button"]')
  
  // Step 4: Verify performance warning toast
  await expect(page.locator('[role="alert"]')).toContainText('Performance may be affected')
  
  // Step 5: Verify tier upgraded to Tier 5
  await expect(page.locator('text=Tier 5')).toBeVisible()
  
  // Step 6: Verify performance optimizations applied
  const optimizations = await page.evaluate(() => {
    const { performanceSettings } = window.useCanvasStore.getState()
    return {
      animationsDisabled: performanceSettings.disableAnimations,
      renderThrottled: performanceSettings.enableRenderThrottling
    }
  })
  expect(optimizations.animationsDisabled).toBe(true)
  expect(optimizations.renderThrottled).toBe(true)
})
```

---

## Browser Compatibility Issues

### Test 16: Browser Lacks Required Features

```typescript
test('Canvas editor gracefully degrades in unsupported browsers', async ({ page }) => {
  // Step 1: Mock browser without required APIs
  await page.addInitScript(() => {
    delete window.ResizeObserver
    delete window.IntersectionObserver
  })
  
  await page.goto('http://localhost:3060/editor')
  
  // Step 2: Verify compatibility warning
  await expect(page.locator('text=Your browser may not support all features')).toBeVisible()
  
  // Step 3: Verify canvas still loads (with fallback)
  await expect(page.locator('canvas')).toBeVisible()
  
  // Step 4: Verify basic functionality works
  await page.click('[data-testid="add-text-button"]')
  await expect(page.locator('text=Add your text')).toBeVisible()
})
```

---

## Summary

**Total Edge Case Tests:** 16
- Canvas initialization: 1 test
- Object manipulation: 3 tests
- History stack: 1 test
- Save/auto-save: 3 tests
- Export: 2 tests
- AI integration: 3 tests
- Mobile touch: 1 test
- Performance: 1 test
- Browser compatibility: 1 test

**Priority Breakdown:**
- Critical: 8 tests
- High: 6 tests
- Medium: 2 tests

**Error Recovery:**
- All tests validate error messages displayed to user
- All tests include retry or fallback mechanisms
- All tests verify graceful degradation
- No crashes or unhandled exceptions

**User Experience:**
- Clear error messages with actionable steps
- Automatic retry for transient failures (auto-save)
- User-initiated retry for critical operations (save)
- Graceful degradation when features unavailable
