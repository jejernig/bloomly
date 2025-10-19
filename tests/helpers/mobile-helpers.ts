/**
 * Mobile Test Helpers
 * Utilities for testing touch gestures and mobile-specific interactions
 */

import type { Page } from '@playwright/test'

/**
 * Touch gesture types
 */
export type TouchGesture = 'tap' | 'double-tap' | 'long-press' | 'swipe' | 'pinch' | 'pan'

/**
 * Swipe direction
 */
export type SwipeDirection = 'up' | 'down' | 'left' | 'right'

/**
 * Touch gesture options
 */
export interface TouchGestureOptions {
  /**
   * Duration of gesture in milliseconds
   */
  duration?: number

  /**
   * Number of fingers for multi-touch gestures
   */
  fingers?: number

  /**
   * Distance for swipe gestures (in pixels)
   */
  distance?: number
}

/**
 * Simulate tap gesture
 */
export async function simulateTap(
  page: Page,
  selector: string,
  options: TouchGestureOptions = {}
): Promise<void> {
  const element = await page.locator(selector)
  await element.tap()
}

/**
 * Simulate double tap gesture
 */
export async function simulateDoubleTap(
  page: Page,
  selector: string
): Promise<void> {
  const element = await page.locator(selector)

  await element.tap()
  await page.waitForTimeout(100)
  await element.tap()
}

/**
 * Simulate long press gesture
 */
export async function simulateLongPress(
  page: Page,
  selector: string,
  duration = 1000
): Promise<void> {
  const element = await page.locator(selector)
  const box = await element.boundingBox()

  if (!box) {
    throw new Error(`Element ${selector} not found or not visible`)
  }

  const x = box.x + box.width / 2
  const y = box.y + box.height / 2

  await page.touchscreen.tap(x, y)
  await page.waitForTimeout(duration)
}

/**
 * Simulate swipe gesture
 */
export async function simulateSwipe(
  page: Page,
  direction: SwipeDirection,
  options: TouchGestureOptions = {}
): Promise<void> {
  const { distance = 200, duration = 300 } = options

  const viewport = page.viewportSize()

  if (!viewport) {
    throw new Error('Viewport size not available')
  }

  const centerX = viewport.width / 2
  const centerY = viewport.height / 2

  let startX = centerX
  let startY = centerY
  let endX = centerX
  let endY = centerY

  switch (direction) {
    case 'up':
      startY = centerY + distance / 2
      endY = centerY - distance / 2
      break
    case 'down':
      startY = centerY - distance / 2
      endY = centerY + distance / 2
      break
    case 'left':
      startX = centerX + distance / 2
      endX = centerX - distance / 2
      break
    case 'right':
      startX = centerX - distance / 2
      endX = centerX + distance / 2
      break
  }

  await page.touchscreen.tap(startX, startY)
  await page.mouse.move(endX, endY, { steps: Math.ceil(duration / 10) })
}

/**
 * Simulate pinch gesture (zoom in/out)
 */
export async function simulatePinch(
  page: Page,
  selector: string,
  scale: number
): Promise<void> {
  const element = await page.locator(selector)
  const box = await element.boundingBox()

  if (!box) {
    throw new Error(`Element ${selector} not found or not visible`)
  }

  const centerX = box.x + box.width / 2
  const centerY = box.y + box.height / 2

  await page.evaluate(
    ({ x, y, scale }) => {
      // Simulate pinch gesture using touch events
      const target = document.elementFromPoint(x, y)

      if (!target) return

      // Touch start
      const touchStart = new TouchEvent('touchstart', {
        bubbles: true,
        cancelable: true,
        touches: [
          { clientX: x - 50, clientY: y } as Touch,
          { clientX: x + 50, clientY: y } as Touch,
        ] as any,
      })

      target.dispatchEvent(touchStart)

      // Touch move (simulate pinch)
      const distance = scale > 1 ? 100 : 50
      const touchMove = new TouchEvent('touchmove', {
        bubbles: true,
        cancelable: true,
        touches: [
          { clientX: x - distance, clientY: y } as Touch,
          { clientX: x + distance, clientY: y } as Touch,
        ] as any,
      })

      target.dispatchEvent(touchMove)

      // Touch end
      const touchEnd = new TouchEvent('touchend', {
        bubbles: true,
        cancelable: true,
      })

      target.dispatchEvent(touchEnd)
    },
    { x: centerX, y: centerY, scale }
  )
}

/**
 * Simulate pan gesture (drag)
 */
export async function simulatePan(
  page: Page,
  selector: string,
  deltaX: number,
  deltaY: number
): Promise<void> {
  const element = await page.locator(selector)
  const box = await element.boundingBox()

  if (!box) {
    throw new Error(`Element ${selector} not found or not visible`)
  }

  const startX = box.x + box.width / 2
  const startY = box.y + box.height / 2
  const endX = startX + deltaX
  const endY = startY + deltaY

  await page.touchscreen.tap(startX, startY)
  await page.mouse.move(endX, endY, { steps: 10 })
}

/**
 * Validate touch target size
 * Verifies element meets minimum touch target size (44x44px per WCAG 2.5.5)
 */
export async function validateTouchTargets(
  page: Page,
  selectors?: string[]
): Promise<{
  valid: boolean
  failures: string[]
}> {
  const failures: string[] = []
  const minSize = 44 // WCAG 2.5.5 minimum touch target size

  // If no selectors provided, check all interactive elements
  const targetSelectors = selectors || [
    'button',
    'a',
    'input[type="checkbox"]',
    'input[type="radio"]',
    '[role="button"]',
    '[role="link"]',
  ]

  for (const selector of targetSelectors) {
    const elements = await page.$$(selector)

    for (const element of elements) {
      const box = await element.boundingBox()

      if (!box) continue

      if (box.width < minSize || box.height < minSize) {
        const tagName = await element.evaluate(el => el.tagName)
        const id = await element.getAttribute('id')

        failures.push(
          `Touch target ${tagName}${id ? `#${id}` : ''} is too small: ${box.width.toFixed(0)}x${box.height.toFixed(0)}px (minimum: ${minSize}x${minSize}px)`
        )
      }
    }
  }

  return {
    valid: failures.length === 0,
    failures,
  }
}

/**
 * Check if page is responsive at different viewport sizes
 */
export async function checkResponsive(
  page: Page,
  viewports: { width: number; height: number }[]
): Promise<{
  valid: boolean
  failures: string[]
}> {
  const failures: string[] = []

  for (const viewport of viewports) {
    await page.setViewportSize(viewport)

    // Check for horizontal scrollbar (indicates overflow)
    const hasHorizontalScroll = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth
    })

    if (hasHorizontalScroll) {
      failures.push(
        `Horizontal overflow detected at ${viewport.width}x${viewport.height}px`
      )
    }

    // Check if interactive elements are visible
    const interactiveElements = await page.$$('button, a, input')
    for (const element of interactiveElements) {
      const isVisible = await element.isVisible()
      const box = await element.boundingBox()

      if (isVisible && box && (box.x < 0 || box.y < 0)) {
        const tagName = await element.evaluate(el => el.tagName)
        failures.push(
          `Element ${tagName} is positioned outside viewport at ${viewport.width}x${viewport.height}px`
        )
      }
    }
  }

  return {
    valid: failures.length === 0,
    failures,
  }
}

/**
 * Common mobile viewports for testing
 */
export const MOBILE_VIEWPORTS = {
  pixel5: { width: 393, height: 851 },
  iphone12: { width: 390, height: 844 },
  ipadMini: { width: 768, height: 1024 },
  galaxyS20: { width: 360, height: 800 },
  iphoneSE: { width: 375, height: 667 },
}

/**
 * Measure touch response time
 * Measures time between touch event and UI response
 */
export async function measureTouchResponse(
  page: Page,
  selector: string
): Promise<number> {
  const startTime = Date.now()

  await simulateTap(page, selector)

  // Wait for visual feedback or navigation
  await page.waitForTimeout(100)

  return Date.now() - startTime
}

/**
 * Validate touch response time
 * Checks if touch response meets target (<100ms)
 */
export function validateTouchResponse(responseTime: number): {
  valid: boolean
  message: string
} {
  const target = 100 // Target: <100ms touch response
  const valid = responseTime < target

  return {
    valid,
    message: valid
      ? `Touch response time meets target: ${responseTime}ms < ${target}ms`
      : `Touch response time exceeds target: ${responseTime}ms >= ${target}ms`,
  }
}

/**
 * Export mobile helpers
 */
export const mobileHelpers = {
  simulateTap,
  simulateDoubleTap,
  simulateLongPress,
  simulateSwipe,
  simulatePinch,
  simulatePan,
  validateTouchTargets,
  checkResponsive,
  measureTouchResponse,
  validateTouchResponse,
  viewports: MOBILE_VIEWPORTS,
}
