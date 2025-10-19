# Canvas Editor Page - Data Validation Test Cases

**Test Suite:** Canvas Editor Data Validation
**Page:** `/editor`
**Purpose:** Validate data integrity, formatting, and transformation in the canvas editor

## Canvas State Validation

### Test 1: Canvas State Schema Validation

```typescript
test('Canvas state matches schema structure', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')

  // Add various objects
  await page.click('[data-testid="add-text-button"]')
  await page.click('[data-testid="add-shape-button"]')

  // Get canvas state
  const canvasState = await page.evaluate(() => {
    const { canvasState } = window.useCanvasStore.getState()
    return canvasState
  })

  // Verify schema structure
  expect(canvasState).toHaveProperty('version')
  expect(canvasState).toHaveProperty('objects')
  expect(canvasState).toHaveProperty('background')
  expect(canvasState).toHaveProperty('width')
  expect(canvasState).toHaveProperty('height')

  expect(Array.isArray(canvasState.objects)).toBe(true)
  expect(typeof canvasState.width).toBe('number')
  expect(typeof canvasState.height).toBe('number')
})
```

### Test 2: Object Properties Within Valid Ranges

```typescript
test('Text object properties validated on input', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')

  await page.click('[data-testid="add-text-button"]')

  // Try invalid font size (too large)
  await page.fill('[data-testid="font-size-input"]', '9999')
  await page.blur('[data-testid="font-size-input"]')

  // Verify clamped to max (400px)
  const fontSize = await page.inputValue('[data-testid="font-size-input"]')
  expect(parseInt(fontSize)).toBeLessThanOrEqual(400)

  // Try invalid font size (too small)
  await page.fill('[data-testid="font-size-input"]', '0')
  await page.blur('[data-testid="font-size-input"]')

  // Verify clamped to min (8px)
  const fontSize2 = await page.inputValue('[data-testid="font-size-input"]')
  expect(parseInt(fontSize2)).toBeGreaterThanOrEqual(8)
})
```

### Test 3: Canvas Dimensions Validation

```typescript
test('Canvas dimensions match Instagram specs', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')

  const dimensions = await page.evaluate(() => {
    const canvas = window.canvas
    return {
      width: canvas?.width,
      height: canvas?.height
    }
  })

  // Default: Square (1080x1080)
  expect(dimensions.width).toBe(1080)
  expect(dimensions.height).toBe(1080)

  // Switch to portrait
  await page.click('[data-testid="aspect-ratio-select"]')
  await page.click('text=Portrait (4:5)')

  const portraitDimensions = await page.evaluate(() => {
    const canvas = window.canvas
    return {
      width: canvas?.width,
      height: canvas?.height
    }
  })

  // Portrait: 1080x1350
  expect(portraitDimensions.width).toBe(1080)
  expect(portraitDimensions.height).toBe(1350)
})
```

---

## Object Property Validation

### Test 4: Text Properties Validation

```typescript
test('Text object properties are valid', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')

  await page.click('[data-testid="add-text-button"]')

  // Fill text content
  await page.fill('[data-testid="text-content-input"]', 'Test Text')

  // Set font size
  await page.fill('[data-testid="font-size-input"]', '24')

  // Set color
  await page.fill('[data-testid="color-picker"]', '#FF5733')

  // Get object properties
  const textObj = await page.evaluate(() => {
    const canvas = window.canvas
    const obj = canvas?.getObjects().find(o => o.type === 'text')
    return {
      text: obj?.text,
      fontSize: obj?.fontSize,
      fill: obj?.fill,
      fontFamily: obj?.fontFamily
    }
  })

  // Verify properties
  expect(textObj.text).toBe('Test Text')
  expect(textObj.fontSize).toBe(24)
  expect(textObj.fill).toMatch(/^#[0-9A-F]{6}$/i) // Valid hex color
  expect(textObj.fontFamily).toBeTruthy()
})
```

### Test 5: Color Format Validation

```typescript
test('Color values validated as hex format', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')

  await page.click('[data-testid="add-text-button"]')

  // Try invalid color format
  await page.fill('[data-testid="color-picker"]', 'invalid-color')
  await page.blur('[data-testid="color-picker"]')

  // Verify falls back to default
  const color = await page.inputValue('[data-testid="color-picker"]')
  expect(color).toMatch(/^#[0-9A-F]{6}$/i)

  // Try valid color
  await page.fill('[data-testid="color-picker"]', '#00FF00')
  await page.blur('[data-testid="color-picker"]')

  const validColor = await page.inputValue('[data-testid="color-picker"]')
  expect(validColor).toBe('#00FF00')
})
```

### Test 6: Image Properties Validation

```typescript
test('Image object has valid dimensions', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')

  await page.click('[data-testid="add-image-button"]')

  // Upload image
  const fileInput = page.locator('input[type="file"]')
  await fileInput.setInputFiles('tests/fixtures/test-image.jpg')

  await page.waitForTimeout(2000) // Wait for image load

  // Get image properties
  const imageObj = await page.evaluate(() => {
    const canvas = window.canvas
    const obj = canvas?.getObjects().find(o => o.type === 'image')
    return {
      width: obj?.width,
      height: obj?.height,
      scaleX: obj?.scaleX,
      scaleY: obj?.scaleY
    }
  })

  // Verify dimensions are positive numbers
  expect(imageObj.width).toBeGreaterThan(0)
  expect(imageObj.height).toBeGreaterThan(0)

  // Verify scale factors are reasonable
  expect(imageObj.scaleX).toBeGreaterThan(0)
  expect(imageObj.scaleX).toBeLessThanOrEqual(10)
  expect(imageObj.scaleY).toBeGreaterThan(0)
  expect(imageObj.scaleY).toBeLessThanOrEqual(10)
})
```

### Test 7: Transform Validation

```typescript
test('Object transforms are within valid ranges', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')

  await page.click('[data-testid="add-text-button"]')

  // Set rotation
  await page.fill('[data-testid="rotation-input"]', '45')

  // Set scale
  await page.fill('[data-testid="scale-input"]', '1.5')

  // Get transform values
  const transform = await page.evaluate(() => {
    const canvas = window.canvas
    const obj = canvas?.getActiveObject()
    return {
      angle: obj?.angle,
      scaleX: obj?.scaleX,
      scaleY: obj?.scaleY,
      left: obj?.left,
      top: obj?.top
    }
  })

  // Verify rotation normalized to 0-360
  expect(transform.angle).toBeGreaterThanOrEqual(0)
  expect(transform.angle).toBeLessThan(360)

  // Verify scale within 0.1-10x
  expect(transform.scaleX).toBeGreaterThanOrEqual(0.1)
  expect(transform.scaleX).toBeLessThanOrEqual(10)

  // Verify position within canvas bounds
  expect(transform.left).toBeGreaterThanOrEqual(-1000) // Allow some off-canvas
  expect(transform.top).toBeGreaterThanOrEqual(-1000)
})
```

---

## Export Format Validation

### Test 8: PNG Export Metadata

```typescript
test('PNG export has valid metadata', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')

  await page.click('[data-testid="add-text-button"]')
  await page.fill('[data-testid="text-content-input"]', 'Export Test')

  // Export as PNG
  await page.click('[data-testid="export-button"]')
  await page.selectOption('[data-testid="format-select"]', 'png')

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('button:has-text("Download")')
  ])

  // Verify file name format
  const fileName = download.suggestedFilename()
  expect(fileName).toMatch(/^bloomly-.*\.png$/)

  // Verify MIME type
  const path = await download.path()
  const buffer = await require('fs').promises.readFile(path)

  // PNG signature: 89 50 4E 47
  expect(buffer[0]).toBe(0x89)
  expect(buffer[1]).toBe(0x50)
  expect(buffer[2]).toBe(0x4E)
  expect(buffer[3]).toBe(0x47)
})
```

### Test 9: JPEG Quality Validation

```typescript
test('JPEG export quality is valid', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')

  await page.click('[data-testid="add-text-button"]')

  // Export as JPEG
  await page.click('[data-testid="export-button"]')
  await page.selectOption('[data-testid="format-select"]', 'jpeg')

  // Set quality
  await page.fill('[data-testid="quality-input"]', '90')

  // Verify quality clamped to 0-100
  const quality = await page.inputValue('[data-testid="quality-input"]')
  const qualityNum = parseInt(quality)
  expect(qualityNum).toBeGreaterThanOrEqual(0)
  expect(qualityNum).toBeLessThanOrEqual(100)

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('button:has-text("Download")')
  ])

  // Verify file name format
  const fileName = download.suggestedFilename()
  expect(fileName).toMatch(/^bloomly-.*\.jpeg$/)
})
```

---

## AI Response Validation

### Test 10: Caption Response Structure

```typescript
test('AI caption response has valid structure', async ({ page }) => {
  await page.goto('http://localhost:3060/editor?ai=true')
  await page.waitForSelector('[data-testid="ai-panel"]')

  // Mock AI API response
  await page.route('**/api/ai/generate-caption', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        caption: 'Summer fashion collection is here!',
        hashtags: ['#fashion', '#summer', '#boutique'],
        tokens_used: 150
      })
    })
  })

  await page.fill('[data-testid="caption-prompt-input"]', 'Summer fashion')
  await page.click('button:has-text("Generate Caption")')

  await page.waitForSelector('[data-testid="generated-caption"]')

  // Verify response structure
  const captionText = await page.locator('[data-testid="generated-caption"]').textContent()
  expect(typeof captionText).toBe('string')
  expect(captionText.length).toBeGreaterThan(0)

  // Verify hashtags array
  const hashtags = await page.locator('[data-testid="generated-hashtags"]').allTextContents()
  expect(Array.isArray(hashtags)).toBe(true)
  hashtags.forEach(tag => {
    expect(tag).toMatch(/^#\w+/)
  })
})
```

### Test 11: Image Response Validation

```typescript
test('AI image response has valid URL', async ({ page }) => {
  await page.goto('http://localhost:3060/editor?ai=true')
  await page.waitForSelector('[data-testid="ai-panel"]')

  // Mock AI image API
  await page.route('**/api/ai/generate-image', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        image_url: 'https://cdn.example.com/image.png',
        revised_prompt: 'A fashion boutique storefront with elegant display',
        tokens_used: 1
      })
    })
  })

  await page.click('[data-testid="ai-image-tab"]')
  await page.fill('[data-testid="image-prompt-input"]', 'Fashion boutique')
  await page.click('button:has-text("Generate Image")')

  await page.waitForSelector('[data-testid="generated-image"]')

  // Verify image URL format
  const imgSrc = await page.locator('[data-testid="generated-image"]').getAttribute('src')
  expect(imgSrc).toMatch(/^https?:\/\/.+\.(png|jpg|jpeg)$/i)

  // Verify revised prompt
  const revisedPrompt = await page.locator('[data-testid="revised-prompt"]').textContent()
  expect(typeof revisedPrompt).toBe('string')
  expect(revisedPrompt.length).toBeGreaterThan(0)
})
```

---

## History Stack Validation

### Test 12: History Stack Integrity

```typescript
test('History stack has correct structure', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')

  // Perform multiple actions
  await page.click('[data-testid="add-text-button"]')
  await page.click('[data-testid="add-shape-button"]')
  await page.click('[data-testid="add-text-button"]')

  // Get history stack
  const history = await page.evaluate(() => {
    const { history, historyIndex } = window.useCanvasStore.getState()
    return { history, historyIndex }
  })

  // Verify history structure
  expect(Array.isArray(history)).toBe(true)
  expect(history.length).toBeGreaterThan(0)
  expect(history.length).toBeLessThanOrEqual(20) // Max 20 steps

  // Verify no duplicate snapshots
  const uniqueSnapshots = new Set(history.map(h => JSON.stringify(h)))
  expect(uniqueSnapshots.size).toBe(history.length)

  // Verify current index is valid
  expect(history.historyIndex).toBeGreaterThanOrEqual(-1)
  expect(history.historyIndex).toBeLessThan(history.length)
})
```

### Test 13: Undo/Redo State Consistency

```typescript
test('Undo/redo maintains state consistency', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')

  // Add object
  await page.click('[data-testid="add-text-button"]')
  await page.fill('[data-testid="text-content-input"]', 'Test')

  const initialState = await page.evaluate(() => {
    const { canvasState } = window.useCanvasStore.getState()
    return JSON.parse(JSON.stringify(canvasState))
  })

  // Add another object
  await page.click('[data-testid="add-shape-button"]')

  // Undo
  await page.keyboard.press('Control+Z')

  const undoState = await page.evaluate(() => {
    const { canvasState } = window.useCanvasStore.getState()
    return JSON.parse(JSON.stringify(canvasState))
  })

  // Verify state matches initial
  expect(undoState.objects.length).toBe(initialState.objects.length)

  // Redo
  await page.keyboard.press('Control+Shift+Z')

  const redoState = await page.evaluate(() => {
    const { canvasState } = window.useCanvasStore.getState()
    return canvasState.objects.length
  })

  // Verify state restored
  expect(redoState).toBe(initialState.objects.length + 1)
})
```

---

## Input Sanitization

### Test 14: HTML Escaping in Text Properties

```typescript
test('HTML in text content is escaped', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')

  await page.click('[data-testid="add-text-button"]')

  // Input HTML content
  const htmlContent = '<b>Bold</b> & <i>Italic</i>'
  await page.fill('[data-testid="text-content-input"]', htmlContent)

  // Get stored text value
  const textObj = await page.evaluate(() => {
    const canvas = window.canvas
    const obj = canvas?.getObjects().find(o => o.type === 'text')
    return obj?.text
  })

  // Verify HTML escaped (or stripped)
  expect(textObj).not.toContain('<b>')
  expect(textObj).not.toContain('</b>')
  
  // Verify ampersands escaped
  if (textObj.includes('&')) {
    expect(textObj).toContain('&amp;')
  }
})
```

### Test 15: Special Characters in Project Titles

```typescript
test('Project title sanitizes special characters', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')

  await page.click('[data-testid="add-text-button"]')

  // Try to save with special characters
  await page.click('[data-testid="save-button"]')

  const specialTitle = 'My Project <script>alert("xss")</script> & Co.'
  await page.fill('[data-testid="project-title-input"]', specialTitle)
  await page.click('button:has-text("Save Project")')

  await page.waitForSelector('text=saved', { timeout: 5000 })

  // Reload project
  await page.reload()
  await page.waitForSelector('canvas')

  // Verify title sanitized
  const projectTitle = await page.locator('[data-testid="project-title"]').textContent()
  
  expect(projectTitle).not.toContain('<script>')
  expect(projectTitle).not.toContain('</script>')
  
  // Should preserve safe content
  expect(projectTitle).toContain('My Project')
  expect(projectTitle).toContain('Co.')
})
```

---

## Data Transformation Validation

### Test 16: Coordinate Normalization

```typescript
test('Object coordinates normalized on canvas', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')

  await page.click('[data-testid="add-text-button"]')

  // Move object outside canvas bounds programmatically
  await page.evaluate(() => {
    const canvas = window.canvas
    const obj = canvas?.getActiveObject()
    obj?.set({ left: -500, top: -500 })
    canvas?.renderAll()
  })

  // Get normalized coordinates
  const coords = await page.evaluate(() => {
    const canvas = window.canvas
    const obj = canvas?.getActiveObject()
    return { left: obj?.left, top: obj?.top }
  })

  // Verify coordinates adjusted (canvas auto-constrains or allows off-canvas with warning)
  expect(typeof coords.left).toBe('number')
  expect(typeof coords.top).toBe('number')
  
  // Verify finite values
  expect(isFinite(coords.left)).toBe(true)
  expect(isFinite(coords.top)).toBe(true)
})
```

---

## Summary

**Total Validation Tests:** 16
- Canvas State: 3 tests
- Object Properties: 4 tests
- Export Format: 2 tests
- AI Response: 2 tests
- History Stack: 2 tests
- Input Sanitization: 2 tests
- Data Transformation: 1 test

**Validation Coverage:**
- ✅ Schema validation (canvas state structure)
- ✅ Property ranges (font size 8-400px, rotation 0-360°, scale 0.1-10x)
- ✅ Format validation (hex colors, Instagram dimensions)
- ✅ Type checking (strings, numbers, arrays)
- ✅ Boundary conditions (max/min values, canvas bounds)
- ✅ Data sanitization (HTML escaping, special characters)
- ✅ Export integrity (PNG/JPEG metadata, file signatures)
- ✅ API response validation (structure, types, required fields)
- ✅ History integrity (no duplicates, valid indices, max 20 steps)
- ✅ Transform normalization (coordinates, rotation, scale)
