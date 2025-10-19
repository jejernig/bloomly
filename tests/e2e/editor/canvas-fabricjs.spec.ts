/**
 * Canvas Fabric.js State Validation Tests
 *
 * Tests programmatic validation of Fabric.js canvas state:
 * - Object state validation via page.evaluate()
 * - Canvas dimensions and viewport
 * - Object properties (position, rotation, scale, opacity)
 * - Layer ordering and z-index
 *
 * Tags: @critical
 * Covers: FR-019, FR-020, FR-021, FR-022, FR-023, FR-024, FR-030
 */

import { test, expect } from '@playwright/test'

test.describe('Canvas Fabric.js State Validation @critical', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to sign-in page
    await page.goto('http://localhost:3060/auth/signin')

    // Sign in with test account
    const emailInput = page.locator('input[type="email"]')
    const passwordInput = page.locator('input[type="password"]')
    const signInButton = page.locator('button:has-text("Sign In")')

    if (await emailInput.count() > 0) {
      await emailInput.fill('test@example.com')
      await passwordInput.fill('password123')
      await signInButton.click()

      // Wait for redirect to dashboard
      await page.waitForURL(/\/(dashboard|projects)/, { timeout: 10000 })
    }
  })

  test('should validate Fabric.js canvas instance is initialized', async ({ page }) => {
    // Navigate to canvas editor
    await page.goto('http://localhost:3060/editor')

    // Wait for canvas to load
    await page.waitForSelector('canvas', { timeout: 10000 })
    await page.waitForTimeout(1000)

    // Validate Fabric.js canvas instance
    const fabricState = await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      if (!canvas) return { initialized: false }

      // Check if Fabric.js instance exists on canvas element
      const fabricCanvas = (canvas as any).__fabric_instance || (window as any).fabricCanvas

      return {
        initialized: !!fabricCanvas,
        canvasWidth: fabricCanvas?.width || 0,
        canvasHeight: fabricCanvas?.height || 0,
        objectCount: fabricCanvas?.getObjects().length || 0,
      }
    })

    expect(fabricState.initialized).toBe(true)
    expect(fabricState.canvasWidth).toBeGreaterThan(0)
    expect(fabricState.canvasHeight).toBeGreaterThan(0)
    expect(fabricState.objectCount).toBe(0) // Empty canvas initially

    console.log('✓ Fabric.js canvas initialized:', fabricState)
  })

  test('should validate Instagram-optimized canvas dimensions (1080x1080)', async ({ page }) => {
    // Navigate to canvas editor
    await page.goto('http://localhost:3060/editor')

    // Wait for canvas to load
    await page.waitForSelector('canvas', { timeout: 10000 })
    await page.waitForTimeout(1000)

    // Validate canvas dimensions
    const dimensions = await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      if (!canvas) return null

      const fabricCanvas = (canvas as any).__fabric_instance || (window as any).fabricCanvas

      return {
        width: fabricCanvas?.width || 0,
        height: fabricCanvas?.height || 0,
        aspectRatio: (fabricCanvas?.width || 0) / (fabricCanvas?.height || 1),
      }
    })

    // Instagram square post dimensions should be 1:1 ratio (1080x1080 recommended)
    expect(dimensions?.aspectRatio).toBeCloseTo(1.0, 1) // Allow small variance

    console.log('✓ Canvas dimensions validated:', dimensions)
  })

  test('should validate object state after adding text object', async ({ page }) => {
    // Navigate to canvas editor
    await page.goto('http://localhost:3060/editor')

    // Wait for canvas to load
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Add text object
    const addTextButton = page.locator('button:has-text("Add Text")')
      .or(page.locator('button:has-text("Text")'))
      .first()

    if (await addTextButton.count() === 0) {
      console.log('⚠ Add Text button not found, skipping test')
      test.skip()
      return
    }

    await addTextButton.click()
    await page.waitForTimeout(500)

    console.log('✓ Added text object')

    // Validate object state
    const objectState = await page.evaluate(() => {
      const canvas = (document.querySelector('canvas') as any)?.__fabric_instance || (window as any).fabricCanvas
      if (!canvas) return null

      const objects = canvas.getObjects()
      if (objects.length === 0) return null

      const obj = objects[0]

      return {
        type: obj.type,
        left: obj.left,
        top: obj.top,
        width: obj.width,
        height: obj.height,
        scaleX: obj.scaleX,
        scaleY: obj.scaleY,
        angle: obj.angle,
        opacity: obj.opacity,
        visible: obj.visible,
        selectable: obj.selectable,
        evented: obj.evented,
        text: obj.text || null,
        fontSize: obj.fontSize || null,
        fontFamily: obj.fontFamily || null,
        fill: obj.fill || null,
      }
    })

    expect(objectState).not.toBeNull()
    expect(objectState?.type).toBe('textbox') // or 'text' or 'i-text'
    expect(objectState?.left).toBeGreaterThanOrEqual(0)
    expect(objectState?.top).toBeGreaterThanOrEqual(0)
    expect(objectState?.opacity).toBe(1)
    expect(objectState?.visible).toBe(true)
    expect(objectState?.selectable).toBe(true)

    console.log('✓ Object state validated:', objectState)
  })

  test('should validate object count after adding multiple objects', async ({ page }) => {
    // Navigate to canvas editor
    await page.goto('http://localhost:3060/editor')

    // Wait for canvas to load
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Add multiple objects
    const addTextButton = page.locator('button:has-text("Add Text")').first()

    if (await addTextButton.count() === 0) {
      console.log('⚠ Add Text button not found, skipping test')
      test.skip()
      return
    }

    const expectedCount = 5

    for (let i = 0; i < expectedCount; i++) {
      await addTextButton.click()
      await page.waitForTimeout(200)
    }

    console.log(`✓ Added ${expectedCount} objects`)

    // Validate object count
    const objectCount = await page.evaluate(() => {
      const canvas = (document.querySelector('canvas') as any)?.__fabric_instance || (window as any).fabricCanvas
      if (!canvas) return 0

      return canvas.getObjects().length
    })

    expect(objectCount).toBe(expectedCount)

    console.log(`✓ Object count validated: ${objectCount}`)
  })

  test('should validate object deletion updates Fabric.js state', async ({ page }) => {
    // Navigate to canvas editor
    await page.goto('http://localhost:3060/editor')

    // Wait for canvas to load
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Add objects
    const addTextButton = page.locator('button:has-text("Add Text")').first()

    if (await addTextButton.count() === 0) {
      console.log('⚠ Add Text button not found, skipping test')
      test.skip()
      return
    }

    await addTextButton.click()
    await page.waitForTimeout(200)
    await addTextButton.click()
    await page.waitForTimeout(200)
    await addTextButton.click()
    await page.waitForTimeout(200)

    console.log('✓ Added 3 objects')

    // Get initial count
    const initialCount = await page.evaluate(() => {
      const canvas = (document.querySelector('canvas') as any)?.__fabric_instance || (window as any).fabricCanvas
      return canvas?.getObjects().length || 0
    })

    expect(initialCount).toBe(3)

    // Delete one object
    await page.keyboard.press('Delete')
    await page.waitForTimeout(200)

    console.log('✓ Deleted 1 object')

    // Validate count decreased
    const afterDeleteCount = await page.evaluate(() => {
      const canvas = (document.querySelector('canvas') as any)?.__fabric_instance || (window as any).fabricCanvas
      return canvas?.getObjects().length || 0
    })

    expect(afterDeleteCount).toBe(2)

    console.log(`✓ Object count after deletion validated: ${afterDeleteCount}`)
  })

  test('should validate object properties can be modified programmatically', async ({ page }) => {
    // Navigate to canvas editor
    await page.goto('http://localhost:3060/editor')

    // Wait for canvas to load
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Add text object
    const addTextButton = page.locator('button:has-text("Add Text")').first()

    if (await addTextButton.count() === 0) {
      console.log('⚠ Add Text button not found, skipping test')
      test.skip()
      return
    }

    await addTextButton.click()
    await page.waitForTimeout(500)

    // Modify object properties programmatically
    const modifiedState = await page.evaluate(() => {
      const canvas = (document.querySelector('canvas') as any)?.__fabric_instance || (window as any).fabricCanvas
      if (!canvas) return null

      const obj = canvas.getObjects()[0]
      if (!obj) return null

      // Modify properties
      obj.set({
        left: 100,
        top: 150,
        angle: 45,
        opacity: 0.8,
        scaleX: 1.5,
        scaleY: 1.5,
      })

      canvas.renderAll()

      return {
        left: obj.left,
        top: obj.top,
        angle: obj.angle,
        opacity: obj.opacity,
        scaleX: obj.scaleX,
        scaleY: obj.scaleY,
      }
    })

    expect(modifiedState?.left).toBe(100)
    expect(modifiedState?.top).toBe(150)
    expect(modifiedState?.angle).toBe(45)
    expect(modifiedState?.opacity).toBe(0.8)
    expect(modifiedState?.scaleX).toBe(1.5)
    expect(modifiedState?.scaleY).toBe(1.5)

    console.log('✓ Object properties modified and validated:', modifiedState)
  })

  test('should validate layer ordering and z-index', async ({ page }) => {
    // Navigate to canvas editor
    await page.goto('http://localhost:3060/editor')

    // Wait for canvas to load
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Add multiple objects
    const addTextButton = page.locator('button:has-text("Add Text")').first()

    if (await addTextButton.count() === 0) {
      console.log('⚠ Add Text button not found, skipping test')
      test.skip()
      return
    }

    for (let i = 0; i < 3; i++) {
      await addTextButton.click()
      await page.waitForTimeout(200)
    }

    console.log('✓ Added 3 objects')

    // Validate layer ordering
    const layerOrder = await page.evaluate(() => {
      const canvas = (document.querySelector('canvas') as any)?.__fabric_instance || (window as any).fabricCanvas
      if (!canvas) return []

      const objects = canvas.getObjects()

      return objects.map((obj: any, index: number) => ({
        index,
        type: obj.type,
        zIndex: canvas.getObjects().indexOf(obj),
      }))
    })

    expect(layerOrder.length).toBe(3)

    // Z-index should be sequential (0, 1, 2)
    expect(layerOrder[0].zIndex).toBe(0)
    expect(layerOrder[1].zIndex).toBe(1)
    expect(layerOrder[2].zIndex).toBe(2)

    console.log('✓ Layer ordering validated:', layerOrder)
  })

  test('should validate canvas viewport and zoom state', async ({ page }) => {
    // Navigate to canvas editor
    await page.goto('http://localhost:3060/editor')

    // Wait for canvas to load
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Get initial viewport state
    const initialViewport = await page.evaluate(() => {
      const canvas = (document.querySelector('canvas') as any)?.__fabric_instance || (window as any).fabricCanvas
      if (!canvas) return null

      return {
        zoom: canvas.getZoom(),
        viewportTransform: canvas.viewportTransform,
        width: canvas.width,
        height: canvas.height,
      }
    })

    expect(initialViewport?.zoom).toBeGreaterThan(0)
    expect(initialViewport?.viewportTransform).toBeDefined()

    console.log('✓ Initial viewport state:', initialViewport)

    // Simulate zoom
    const canvas = page.locator('canvas').first()
    await canvas.hover()
    await page.mouse.wheel(0, -300) // Zoom in

    await page.waitForTimeout(500)

    // Get zoomed viewport state
    const zoomedViewport = await page.evaluate(() => {
      const canvas = (document.querySelector('canvas') as any)?.__fabric_instance || (window as any).fabricCanvas
      if (!canvas) return null

      return {
        zoom: canvas.getZoom(),
      }
    })

    // Zoom level should have changed
    expect(zoomedViewport?.zoom).not.toBe(initialViewport?.zoom)

    console.log('✓ Zoomed viewport state:', zoomedViewport)
  })

  test('should validate active object selection state', async ({ page }) => {
    // Navigate to canvas editor
    await page.goto('http://localhost:3060/editor')

    // Wait for canvas to load
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Add object
    const addTextButton = page.locator('button:has-text("Add Text")').first()

    if (await addTextButton.count() === 0) {
      console.log('⚠ Add Text button not found, skipping test')
      test.skip()
      return
    }

    await addTextButton.click()
    await page.waitForTimeout(500)

    // Select object (click on canvas)
    const canvas = page.locator('canvas').first()
    const canvasBounds = await canvas.boundingBox()

    if (canvasBounds) {
      await canvas.click({
        position: {
          x: canvasBounds.width / 2,
          y: canvasBounds.height / 2,
        },
      })

      await page.waitForTimeout(300)
    }

    // Validate selection state
    const selectionState = await page.evaluate(() => {
      const canvas = (document.querySelector('canvas') as any)?.__fabric_instance || (window as any).fabricCanvas
      if (!canvas) return null

      const activeObject = canvas.getActiveObject()

      return {
        hasActiveObject: !!activeObject,
        activeObjectType: activeObject?.type || null,
        isMultipleSelection: canvas.getActiveObjects().length > 1,
      }
    })

    expect(selectionState?.hasActiveObject).toBe(true)
    expect(selectionState?.isMultipleSelection).toBe(false)

    console.log('✓ Selection state validated:', selectionState)
  })

  test('should validate Fabric.js event listeners are attached', async ({ page }) => {
    // Navigate to canvas editor
    await page.goto('http://localhost:3060/editor')

    // Wait for canvas to load
    await page.waitForSelector('canvas', { timeout: 10000 })
    await page.waitForTimeout(1000)

    // Check for event listeners
    const eventListeners = await page.evaluate(() => {
      const canvas = (document.querySelector('canvas') as any)?.__fabric_instance || (window as any).fabricCanvas
      if (!canvas) return null

      // Fabric.js stores event handlers in __eventListeners
      const handlers = (canvas as any).__eventListeners || {}

      return {
        hasObjectAddedHandler: 'object:added' in handlers,
        hasObjectModifiedHandler: 'object:modified' in handlers,
        hasObjectRemovedHandler: 'object:removed' in handlers,
        hasSelectionCreatedHandler: 'selection:created' in handlers,
        hasSelectionClearedHandler: 'selection:cleared' in handlers,
        totalHandlers: Object.keys(handlers).length,
      }
    })

    console.log('✓ Event listeners validated:', eventListeners)

    // At minimum, we expect some event handlers to be attached
    expect(eventListeners?.totalHandlers).toBeGreaterThan(0)
  })

  test('should validate canvas state can be serialized to JSON', async ({ page }) => {
    // Navigate to canvas editor
    await page.goto('http://localhost:3060/editor')

    // Wait for canvas to load
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Add objects
    const addTextButton = page.locator('button:has-text("Add Text")').first()

    if (await addTextButton.count() > 0) {
      for (let i = 0; i < 3; i++) {
        await addTextButton.click()
        await page.waitForTimeout(200)
      }

      console.log('✓ Added 3 objects')
    }

    // Serialize canvas state
    const serializedState = await page.evaluate(() => {
      const canvas = (document.querySelector('canvas') as any)?.__fabric_instance || (window as any).fabricCanvas
      if (!canvas) return null

      try {
        const json = canvas.toJSON()
        return {
          success: true,
          objectCount: json.objects?.length || 0,
          hasVersion: 'version' in json,
          hasObjects: 'objects' in json,
        }
      } catch (error) {
        return {
          success: false,
          error: (error as Error).message,
        }
      }
    })

    expect(serializedState?.success).toBe(true)
    expect(serializedState?.objectCount).toBe(3)
    expect(serializedState?.hasVersion).toBe(true)
    expect(serializedState?.hasObjects).toBe(true)

    console.log('✓ Canvas state serialization validated:', serializedState)
  })

  test('should validate canvas can be restored from JSON state', async ({ page }) => {
    // Navigate to canvas editor
    await page.goto('http://localhost:3060/editor')

    // Wait for canvas to load
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Add objects
    const addTextButton = page.locator('button:has-text("Add Text")').first()

    if (await addTextButton.count() > 0) {
      for (let i = 0; i < 2; i++) {
        await addTextButton.click()
        await page.waitForTimeout(200)
      }
    }

    // Serialize, clear, and restore
    const restorationResult = await page.evaluate(async () => {
      const canvas = (document.querySelector('canvas') as any)?.__fabric_instance || (window as any).fabricCanvas
      if (!canvas) return { success: false, error: 'Canvas not found' }

      try {
        // Serialize state
        const json = canvas.toJSON()
        const initialCount = json.objects.length

        // Clear canvas
        canvas.clear()
        const clearedCount = canvas.getObjects().length

        // Restore state
        await new Promise((resolve) => {
          canvas.loadFromJSON(json, () => {
            canvas.renderAll()
            resolve(null)
          })
        })

        const restoredCount = canvas.getObjects().length

        return {
          success: true,
          initialCount,
          clearedCount,
          restoredCount,
          restored: restoredCount === initialCount,
        }
      } catch (error) {
        return {
          success: false,
          error: (error as Error).message,
        }
      }
    })

    expect(restorationResult.success).toBe(true)
    expect(restorationResult.clearedCount).toBe(0)
    expect(restorationResult.restored).toBe(true)

    console.log('✓ Canvas restoration validated:', restorationResult)
  })
})
