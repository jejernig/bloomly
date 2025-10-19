# Canvas Editor Page - Green Path Test Cases

**Test Suite:** Canvas Editor Happy Paths
**Page:** `/editor`
**Purpose:** Validate successful canvas operations, object manipulation, and core workflows

## Test 1: Initialize Empty Canvas (Smoke Test)

**Priority:** Critical
**Tags:** `@smoke` `@critical`

```yaml
# Maestro YAML
appId: com.bloomly.app
---
- launchApp
- tapOn: "Dashboard"
- tapOn: "Create with AI"
- assertVisible: "Canvas Editor"
- assertVisible: "Toolbar"
- assertVisible: "Canvas"
- assertVisible: "Properties Panel"
```

```typescript
// Playwright
test('User creates new blank canvas from dashboard', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')
  
  // Step 1: Click "Create with AI" Quick Action
  await page.click('text=Create with AI')
  
  // Step 2: Verify redirect to editor
  await page.waitForURL(/\/editor/)
  
  // Step 3: Verify canvas initialized
  await expect(page.locator('canvas')).toBeVisible()
  await expect(page.locator('[data-testid="toolbar"]')).toBeVisible()
  
  // Step 4: Verify empty canvas state
  const objectCount = await page.evaluate(() => {
    return window.canvas?.getObjects().length || 0
  })
  expect(objectCount).toBe(0)
  
  // Step 5: Verify performance tier (should be Tier 1 for empty canvas)
  await expect(page.locator('text=Tier 1')).toBeVisible()
})
```

---

## Test 2: Add Text Object to Canvas (Smoke Test)

**Priority:** Critical
**Tags:** `@smoke` `@critical`

```yaml
# Maestro
appId: com.bloomly.app
---
- launchApp
- tapOn: "Editor"
- tapOn: "Add Text"
- inputText: "Summer Sale 50% Off"
- assertVisible: "Summer Sale 50% Off"
```

```typescript
test('User adds text object to canvas', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Click "Add Text" button
  await page.click('[data-testid="add-text-button"]')
  
  // Step 2: Verify text object added
  await expect(page.locator('text=Add your text')).toBeVisible()
  
  // Step 3: Edit text via properties panel
  await page.click('[data-testid="text-content-input"]')
  await page.fill('[data-testid="text-content-input"]', 'Summer Sale 50% Off')
  await page.press('[data-testid="text-content-input"]', 'Enter')
  
  // Step 4: Verify text updated on canvas
  const textContent = await page.evaluate(() => {
    const canvas = window.canvas
    const textObj = canvas?.getObjects().find(obj => obj.type === 'text')
    return textObj?.text
  })
  expect(textContent).toBe('Summer Sale 50% Off')
  
  // Step 5: Verify object count increased
  const objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBe(1)
})
```

---

## Test 3: Upload and Add Image to Canvas

**Priority:** Critical
**Tags:** `@critical`

```typescript
test('User uploads image and adds to canvas', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Click "Add Image" button
  await page.click('[data-testid="add-image-button"]')
  
  // Step 2: Upload image file
  const fileInput = await page.locator('input[type="file"]')
  await fileInput.setInputFiles('tests/fixtures/sample-image.jpg')
  
  // Step 3: Wait for image to load
  await page.waitForSelector('[data-testid="canvas-image"]', { timeout: 10000 })
  
  // Step 4: Verify image added to canvas
  const imageCount = await page.evaluate(() => {
    const canvas = window.canvas
    return canvas?.getObjects().filter(obj => obj.type === 'image').length
  })
  expect(imageCount).toBe(1)
  
  // Step 5: Verify image dimensions set
  const imageDimensions = await page.evaluate(() => {
    const canvas = window.canvas
    const imageObj = canvas?.getObjects().find(obj => obj.type === 'image')
    return { width: imageObj?.width, height: imageObj?.height }
  })
  expect(imageDimensions.width).toBeGreaterThan(0)
  expect(imageDimensions.height).toBeGreaterThan(0)
})
```

---

## Test 4: Transform Object (Move, Resize, Rotate)

**Priority:** High
**Tags:** `@critical`

```typescript
test('User transforms canvas object', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Add text object
  await page.click('[data-testid="add-text-button"]')
  await page.waitForSelector('text=Add your text')
  
  // Step 2: Select object
  await page.click('canvas', { position: { x: 100, y: 100 } })
  
  // Step 3: Move object via properties panel
  await page.fill('[data-testid="position-x-input"]', '200')
  await page.fill('[data-testid="position-y-input"]', '200')
  
  // Step 4: Verify object moved
  const position = await page.evaluate(() => {
    const canvas = window.canvas
    const obj = canvas?.getActiveObject()
    return { x: obj?.left, y: obj?.top }
  })
  expect(position.x).toBe(200)
  expect(position.y).toBe(200)
  
  // Step 5: Resize object
  await page.fill('[data-testid="width-input"]', '300')
  await page.fill('[data-testid="height-input"]', '100')
  
  // Step 6: Verify object resized
  const dimensions = await page.evaluate(() => {
    const canvas = window.canvas
    const obj = canvas?.getActiveObject()
    return { width: obj?.width, height: obj?.height }
  })
  expect(dimensions.width).toBe(300)
  expect(dimensions.height).toBe(100)
  
  // Step 7: Rotate object
  await page.fill('[data-testid="rotation-input"]', '45')
  
  // Step 8: Verify object rotated
  const rotation = await page.evaluate(() => {
    const canvas = window.canvas
    const obj = canvas?.getActiveObject()
    return obj?.angle
  })
  expect(rotation).toBe(45)
})
```

---

## Test 5: Undo and Redo Operations (Smoke Test)

**Priority:** Critical
**Tags:** `@smoke` `@critical`

```yaml
# Maestro
appId: com.bloomly.app
---
- launchApp
- tapOn: "Editor"
- tapOn: "Add Text"
- assertVisible: "Add your text"
- tapOn: "Undo"
- assertNotVisible: "Add your text"
- tapOn: "Redo"
- assertVisible: "Add your text"
```

```typescript
test('User undoes and redoes canvas changes', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Add text object
  await page.click('[data-testid="add-text-button"]')
  await page.waitForSelector('text=Add your text')
  
  // Step 2: Verify 1 object on canvas
  let objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBe(1)
  
  // Step 3: Click Undo button
  await page.click('[data-testid="undo-button"]')
  
  // Step 4: Verify object removed
  objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBe(0)
  
  // Step 5: Verify undo button disabled
  await expect(page.locator('[data-testid="undo-button"]')).toBeDisabled()
  
  // Step 6: Click Redo button
  await page.click('[data-testid="redo-button"]')
  
  // Step 7: Verify object restored
  objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBe(1)
  
  // Step 8: Verify redo button disabled
  await expect(page.locator('[data-testid="redo-button"]')).toBeDisabled()
})
```

---

## Test 6: Save Canvas Project

**Priority:** Critical
**Tags:** `@critical`

```typescript
test('User saves canvas project successfully', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Add objects to canvas
  await page.click('[data-testid="add-text-button"]')
  await page.fill('[data-testid="text-content-input"]', 'Fashion Sale')
  
  // Step 2: Click Save button
  await page.click('[data-testid="save-button"]')
  
  // Step 3: Fill project details modal
  await page.fill('[data-testid="project-title-input"]', 'Summer Sale Post')
  await page.fill('[data-testid="project-description-input"]', 'Instagram post for summer sale')
  
  // Step 4: Click Save in modal
  await page.click('button:has-text("Save Project")')
  
  // Step 5: Wait for success toast
  await expect(page.locator('[role="alert"]')).toContainText('saved successfully')
  
  // Step 6: Verify URL updated with project ID
  await page.waitForURL(/\/editor\?project=/)
  
  // Step 7: Verify project ID in URL
  const url = page.url()
  expect(url).toMatch(/project=[a-f0-9-]{36}/)
})
```

---

## Test 7: Auto-Save Functionality

**Priority:** High
**Tags:** `@critical`

```typescript
test('Canvas auto-saves every 30 seconds', async ({ page }) => {
  await page.goto('http://localhost:3060/editor?project=test-project-id')
  await page.waitForSelector('canvas')
  
  // Step 1: Add text object
  await page.click('[data-testid="add-text-button"]')
  await page.fill('[data-testid="text-content-input"]', 'Auto-save test')
  
  // Step 2: Wait for auto-save indicator
  await page.waitForSelector('[data-testid="auto-save-indicator"]', { timeout: 35000 })
  
  // Step 3: Verify "Saving..." indicator appears
  await expect(page.locator('text=Saving...')).toBeVisible()
  
  // Step 4: Wait for "Saved" confirmation
  await expect(page.locator('text=Saved')).toBeVisible({ timeout: 5000 })
  
  // Step 5: Verify last saved timestamp updated
  const lastSaved = await page.locator('[data-testid="last-saved-time"]').textContent()
  expect(lastSaved).toMatch(/seconds ago|just now/)
})
```

---

## Test 8: Export Canvas as PNG

**Priority:** Critical
**Tags:** `@critical`

```typescript
test('User exports canvas as PNG', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Add objects to canvas
  await page.click('[data-testid="add-text-button"]')
  await page.fill('[data-testid="text-content-input"]', 'Export Test')
  
  // Step 2: Click Export button
  await page.click('[data-testid="export-button"]')
  
  // Step 3: Select PNG format
  await page.click('[data-testid="export-format-png"]')
  
  // Step 4: Select Instagram square dimensions (1080x1080)
  await page.click('[data-testid="export-dimension-square"]')
  
  // Step 5: Click Export
  const downloadPromise = page.waitForEvent('download')
  await page.click('button:has-text("Export PNG")')
  
  // Step 6: Verify download started
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/\.png$/)
  
  // Step 7: Verify file downloaded
  const path = await download.path()
  expect(path).toBeTruthy()
  
  // Step 8: Verify success toast
  await expect(page.locator('[role="alert"]')).toContainText('exported successfully')
})
```

---

## Test 9: AI Caption Generation (GPT-4)

**Priority:** High
**Tags:** `@critical` `@ai`

```typescript
test('User generates AI caption', async ({ page }) => {
  await page.goto('http://localhost:3060/editor?ai=true')
  await page.waitForSelector('canvas')
  
  // Step 1: Verify AI panel opened
  await expect(page.locator('[data-testid="ai-panel"]')).toBeVisible()
  
  // Step 2: Fill caption prompt
  await page.fill('[data-testid="caption-prompt-input"]', 'Fashion boutique summer sale')
  
  // Step 3: Select tone
  await page.selectOption('[data-testid="caption-tone-select"]', 'casual')
  
  // Step 4: Select length
  await page.selectOption('[data-testid="caption-length-select"]', 'medium')
  
  // Step 5: Click Generate Caption
  await page.click('button:has-text("Generate Caption")')
  
  // Step 6: Wait for loading indicator
  await expect(page.locator('text=Generating...')).toBeVisible()
  
  // Step 7: Wait for caption result (max 30s)
  await expect(page.locator('[data-testid="generated-caption"]')).toBeVisible({ timeout: 30000 })
  
  // Step 8: Verify caption contains text
  const captionText = await page.locator('[data-testid="generated-caption"]').textContent()
  expect(captionText.length).toBeGreaterThan(10)
  
  // Step 9: Verify hashtags generated
  await expect(page.locator('[data-testid="generated-hashtags"]')).toBeVisible()
  
  // Step 10: Click "Add to Canvas" to insert caption
  await page.click('button:has-text("Add to Canvas")')
  
  // Step 11: Verify text object added with caption
  const textContent = await page.evaluate(() => {
    const canvas = window.canvas
    const textObj = canvas?.getObjects().find(obj => obj.type === 'text')
    return textObj?.text
  })
  expect(textContent).toBe(captionText)
})
```

---

## Test 10: AI Image Generation (DALL-E 3)

**Priority:** High
**Tags:** `@critical` `@ai`

```typescript
test('User generates AI image', async ({ page }) => {
  await page.goto('http://localhost:3060/editor?ai=true')
  await page.waitForSelector('canvas')
  
  // Step 1: Switch to Image Generation tab
  await page.click('[data-testid="ai-tab-image"]')
  
  // Step 2: Fill image prompt
  await page.fill('[data-testid="image-prompt-input"]', 'Fashion boutique storefront with summer decorations')
  
  // Step 3: Select size (1024x1024)
  await page.selectOption('[data-testid="image-size-select"]', '1024x1024')
  
  // Step 4: Select quality
  await page.selectOption('[data-testid="image-quality-select"]', 'standard')
  
  // Step 5: Click Generate Image
  await page.click('button:has-text("Generate Image")')
  
  // Step 6: Wait for loading indicator
  await expect(page.locator('text=Generating image...')).toBeVisible()
  
  // Step 7: Wait for image result (max 30s)
  await expect(page.locator('[data-testid="generated-image"]')).toBeVisible({ timeout: 30000 })
  
  // Step 8: Verify image displayed
  const imageSrc = await page.locator('[data-testid="generated-image"]').getAttribute('src')
  expect(imageSrc).toMatch(/^https:\/\//)
  
  // Step 9: Click "Add to Canvas"
  await page.click('button:has-text("Add to Canvas")')
  
  // Step 10: Verify image object added to canvas
  const imageCount = await page.evaluate(() => {
    const canvas = window.canvas
    return canvas?.getObjects().filter(obj => obj.type === 'image').length
  })
  expect(imageCount).toBe(1)
})
```

---

## Test 11: Mobile Touch - Pinch to Zoom (Mobile Only)

**Priority:** High
**Tags:** `@mobile` `@critical`

```yaml
# Maestro
appId: com.bloomly.app
---
- launchApp
- tapOn: "Editor"
- assertVisible: "Canvas"
# Pinch to zoom in
- pinch:
    startDistance: 100
    endDistance: 300
    duration: 500ms
- assertVisible: "150%" # Zoom indicator
# Pinch to zoom out
- pinch:
    startDistance: 300
    endDistance: 100
    duration: 500ms
- assertVisible: "50%" # Zoom indicator
```

```typescript
test('User pinches to zoom on mobile canvas', async ({ page, context }) => {
  // Configure mobile viewport
  await context.newPage({ 
    viewport: { width: 375, height: 667 },
    isMobile: true 
  })
  
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Add object to canvas
  await page.click('[data-testid="add-text-button"]')
  
  // Step 2: Perform pinch-to-zoom gesture
  await page.touchscreen.tap(200, 200)
  await page.evaluate(() => {
    // Simulate pinch zoom via touch events
    const canvas = document.querySelector('canvas')
    const evt1 = new TouchEvent('touchstart', {
      touches: [
        { clientX: 150, clientY: 200 },
        { clientX: 250, clientY: 200 }
      ]
    })
    const evt2 = new TouchEvent('touchmove', {
      touches: [
        { clientX: 100, clientY: 200 },
        { clientX: 300, clientY: 200 }
      ]
    })
    canvas.dispatchEvent(evt1)
    canvas.dispatchEvent(evt2)
  })
  
  // Step 3: Verify zoom level increased
  const zoomLevel = await page.evaluate(() => {
    return window.canvas?.getZoom()
  })
  expect(zoomLevel).toBeGreaterThan(1)
  
  // Step 4: Verify zoom indicator displayed
  await expect(page.locator('[data-testid="zoom-indicator"]')).toContainText('%')
})
```

---

## Test 12: Mobile Touch - Pan Gesture (Mobile Only)

**Priority:** High
**Tags:** `@mobile` `@critical`

```yaml
# Maestro
appId: com.bloomly.app
---
- launchApp
- tapOn: "Editor"
- assertVisible: "Canvas"
# Pan gesture
- swipe:
    start: { x: 200, y: 300 }
    end: { x: 100, y: 150 }
    duration: 500ms
- assertVisible: "Canvas" # Verify canvas panned
```

```typescript
test('User pans canvas on mobile', async ({ page, context }) => {
  // Configure mobile viewport
  await context.newPage({ 
    viewport: { width: 375, height: 667 },
    isMobile: true 
  })
  
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Add object to canvas
  await page.click('[data-testid="add-text-button"]')
  
  // Step 2: Get initial viewport transform
  const initialTransform = await page.evaluate(() => {
    return window.canvas?.viewportTransform
  })
  
  // Step 3: Perform pan gesture
  await page.touchscreen.tap(200, 300)
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    const evt1 = new TouchEvent('touchstart', {
      touches: [{ clientX: 200, clientY: 300 }]
    })
    const evt2 = new TouchEvent('touchmove', {
      touches: [{ clientX: 100, clientY: 150 }]
    })
    const evt3 = new TouchEvent('touchend')
    canvas.dispatchEvent(evt1)
    canvas.dispatchEvent(evt2)
    canvas.dispatchEvent(evt3)
  })
  
  // Step 4: Verify viewport transform changed
  const finalTransform = await page.evaluate(() => {
    return window.canvas?.viewportTransform
  })
  
  expect(finalTransform[4]).not.toBe(initialTransform[4]) // X translation changed
  expect(finalTransform[5]).not.toBe(initialTransform[5]) // Y translation changed
})
```

---

## Summary

**Total Green Path Tests:** 12
- Canvas Initialization: 1 test
- Object Operations: 3 tests (text, image, transform)
- History Management: 1 test (undo/redo)
- Save Operations: 2 tests (manual save, auto-save)
- Export: 1 test (PNG export)
- AI Integration: 2 tests (caption, image generation)
- Mobile Touch: 2 tests (pinch-to-zoom, pan)

**Priority Breakdown:**
- Critical: 9 tests
- High: 3 tests

**Test Tags:**
- `@smoke`: 3 tests
- `@critical`: 10 tests
- `@ai`: 2 tests
- `@mobile`: 2 tests

**Test Tool Coverage:**
- Playwright: 12 tests
- Maestro: 5 tests (mobile-focused)

**Performance Expectations:**
- Canvas load: <2s
- AI generation: <30s
- Export: <5s
- Touch response: <100ms
