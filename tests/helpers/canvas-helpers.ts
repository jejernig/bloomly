/**
 * Canvas Test Helpers
 * Utilities for testing Fabric.js canvas operations and state validation
 */

import type { Page } from '@playwright/test'

/**
 * Canvas object types
 */
export type CanvasObjectType = 'text' | 'image' | 'rect' | 'circle' | 'line' | 'path'

/**
 * Canvas state structure
 */
export interface CanvasState {
  objects: CanvasObject[]
  version: string
  width?: number
  height?: number
}

/**
 * Canvas object structure
 */
export interface CanvasObject {
  id: string
  type: CanvasObjectType
  x: number
  y: number
  width: number
  height: number
  rotation?: number
  opacity?: number
  locked?: boolean
  visible?: boolean
  properties?: Record<string, any>
}

/**
 * Get canvas state from page
 * Uses page.evaluate to extract Fabric.js canvas state
 */
export async function getCanvasState(page: Page): Promise<CanvasState> {
  return await page.evaluate(() => {
    // @ts-ignore - Access window.fabric from browser context
    const canvas = window.__fabricCanvas

    if (!canvas) {
      throw new Error('Fabric.js canvas not found on window.__fabricCanvas')
    }

    return {
      objects: canvas.getObjects().map((obj: any) => ({
        id: obj.id || obj.__id,
        type: obj.type,
        x: obj.left,
        y: obj.top,
        width: obj.width * (obj.scaleX || 1),
        height: obj.height * (obj.scaleY || 1),
        rotation: obj.angle || 0,
        opacity: obj.opacity || 1,
        locked: obj.lockMovementX || obj.lockMovementY || false,
        visible: obj.visible !== false,
        properties: obj.toObject ? obj.toObject() : {},
      })),
      version: canvas.version || '6.0.2',
      width: canvas.width,
      height: canvas.height,
    }
  })
}

/**
 * Add canvas object via page evaluation
 * Adds object to Fabric.js canvas in browser context
 */
export async function addCanvasObject(
  page: Page,
  object: Partial<CanvasObject>
): Promise<void> {
  await page.evaluate((objData) => {
    // @ts-ignore - Access window.fabric from browser context
    const canvas = window.__fabricCanvas
    const fabric = window.fabric

    if (!canvas || !fabric) {
      throw new Error('Fabric.js not initialized')
    }

    let fabricObject

    switch (objData.type) {
      case 'text':
        fabricObject = new fabric.Text(objData.properties?.text || 'Text', {
          left: objData.x,
          top: objData.y,
          fontSize: objData.properties?.fontSize || 24,
          fill: objData.properties?.color || '#000000',
        })
        break

      case 'rect':
        fabricObject = new fabric.Rect({
          left: objData.x,
          top: objData.y,
          width: objData.width || 100,
          height: objData.height || 100,
          fill: objData.properties?.fill || '#000000',
        })
        break

      case 'circle':
        fabricObject = new fabric.Circle({
          left: objData.x,
          top: objData.y,
          radius: objData.properties?.radius || 50,
          fill: objData.properties?.fill || '#000000',
        })
        break

      default:
        throw new Error(`Unsupported object type: ${objData.type}`)
    }

    if (fabricObject) {
      fabricObject.id = objData.id || `obj-${Date.now()}`
      canvas.add(fabricObject)
      canvas.renderAll()
    }
  }, object)
}

/**
 * Validate canvas state matches expected state
 * Compares actual canvas state with expected state
 */
export function validateCanvasState(
  actual: CanvasState,
  expected: Partial<CanvasState>
): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  // Validate object count
  if (expected.objects) {
    if (actual.objects.length !== expected.objects.length) {
      errors.push(
        `Object count mismatch: expected ${expected.objects.length}, got ${actual.objects.length}`
      )
    }

    // Validate each object
    expected.objects.forEach((expectedObj, index) => {
      const actualObj = actual.objects.find(obj => obj.id === expectedObj.id)

      if (!actualObj) {
        errors.push(`Object ${expectedObj.id} not found in canvas`)
        return
      }

      // Validate object type
      if (actualObj.type !== expectedObj.type) {
        errors.push(
          `Object ${expectedObj.id} type mismatch: expected ${expectedObj.type}, got ${actualObj.type}`
        )
      }

      // Validate position (with tolerance for floating point)
      const tolerance = 1
      if (Math.abs(actualObj.x - expectedObj.x) > tolerance) {
        errors.push(
          `Object ${expectedObj.id} x position mismatch: expected ${expectedObj.x}, got ${actualObj.x}`
        )
      }
      if (Math.abs(actualObj.y - expectedObj.y) > tolerance) {
        errors.push(
          `Object ${expectedObj.id} y position mismatch: expected ${expectedObj.y}, got ${actualObj.y}`
        )
      }
    })
  }

  // Validate canvas dimensions
  if (expected.width && actual.width !== expected.width) {
    errors.push(`Canvas width mismatch: expected ${expected.width}, got ${actual.width}`)
  }
  if (expected.height && actual.height !== expected.height) {
    errors.push(`Canvas height mismatch: expected ${expected.height}, got ${actual.height}`)
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Wait for canvas to be ready
 * Waits for Fabric.js canvas to be initialized
 */
export async function waitForCanvasReady(page: Page, timeout = 10000): Promise<void> {
  await page.waitForFunction(
    () => {
      // @ts-ignore
      return window.__fabricCanvas !== undefined
    },
    { timeout }
  )
}

/**
 * Get canvas object count
 */
export async function getCanvasObjectCount(page: Page): Promise<number> {
  return await page.evaluate(() => {
    // @ts-ignore
    const canvas = window.__fabricCanvas
    return canvas ? canvas.getObjects().length : 0
  })
}

/**
 * Clear canvas (remove all objects)
 */
export async function clearCanvas(page: Page): Promise<void> {
  await page.evaluate(() => {
    // @ts-ignore
    const canvas = window.__fabricCanvas
    if (canvas) {
      canvas.clear()
      canvas.renderAll()
    }
  })
}

/**
 * Select canvas object by ID
 */
export async function selectCanvasObject(page: Page, objectId: string): Promise<void> {
  await page.evaluate((id) => {
    // @ts-ignore
    const canvas = window.__fabricCanvas
    if (!canvas) return

    const obj = canvas.getObjects().find((o: any) => o.id === id)
    if (obj) {
      canvas.setActiveObject(obj)
      canvas.renderAll()
    }
  }, objectId)
}

/**
 * Delete canvas object by ID
 */
export async function deleteCanvasObject(page: Page, objectId: string): Promise<void> {
  await page.evaluate((id) => {
    // @ts-ignore
    const canvas = window.__fabricCanvas
    if (!canvas) return

    const obj = canvas.getObjects().find((o: any) => o.id === id)
    if (obj) {
      canvas.remove(obj)
      canvas.renderAll()
    }
  }, objectId)
}

/**
 * Measure canvas rendering performance
 */
export async function measureCanvasPerformance(page: Page): Promise<{
  fps: number
  renderTime: number
}> {
  return await page.evaluate(() => {
    // @ts-ignore
    const canvas = window.__fabricCanvas
    if (!canvas) {
      return { fps: 0, renderTime: 0 }
    }

    const startTime = performance.now()
    canvas.renderAll()
    const renderTime = performance.now() - startTime

    // Estimate FPS based on render time
    const fps = Math.min(60, Math.floor(1000 / renderTime))

    return { fps, renderTime }
  })
}

/**
 * Validate canvas performance meets targets
 */
export function validateCanvasPerformance(
  actual: { fps: number; renderTime: number },
  targets: { minFps?: number; maxRenderTime?: number }
): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  if (targets.minFps && actual.fps < targets.minFps) {
    errors.push(`FPS below target: ${actual.fps} fps (target: ${targets.minFps} fps)`)
  }

  if (targets.maxRenderTime && actual.renderTime > targets.maxRenderTime) {
    errors.push(
      `Render time above target: ${actual.renderTime.toFixed(2)}ms (target: ${targets.maxRenderTime}ms)`
    )
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Export canvas helpers
 */
export const canvasHelpers = {
  getState: getCanvasState,
  addObject: addCanvasObject,
  validateState: validateCanvasState,
  waitForReady: waitForCanvasReady,
  getObjectCount: getCanvasObjectCount,
  clear: clearCanvas,
  selectObject: selectCanvasObject,
  deleteObject: deleteCanvasObject,
  measurePerformance: measureCanvasPerformance,
  validatePerformance: validateCanvasPerformance,
}
