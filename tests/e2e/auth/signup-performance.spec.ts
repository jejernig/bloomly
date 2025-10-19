/**
 * T046: Sign-up performance E2E test
 * Tags: @performance
 * Covers: FR-074 (Core Web Vitals), FR-075 (page load <2s)
 */

import { test, expect } from '@playwright/test'

test.describe('Sign-up Performance @performance', () => {
  test('should load page in under 2 seconds', async ({ page }) => {
    const startTime = Date.now()
    await page.goto('/auth/signup')

    // Wait for page to be fully loaded
    await page.waitForLoadState('networkidle')
    const loadTime = Date.now() - startTime

    // Page load should be under 2 seconds (FR-075)
    expect(loadTime).toBeLessThan(2000)
  })

  test('should have acceptable Core Web Vitals - LCP', async ({ page }) => {
    await page.goto('/auth/signup')

    // Measure Largest Contentful Paint (LCP)
    const lcp = await page.evaluate(() => {
      return new Promise<number>((resolve) => {
        new PerformanceObserver((list) => {
          const entries = list.getEntries()
          const lastEntry = entries[entries.length - 1] as PerformanceEntry
          resolve(lastEntry.startTime)
        }).observe({ type: 'largest-contentful-paint', buffered: true })

        // Timeout after 5 seconds
        setTimeout(() => resolve(5000), 5000)
      })
    })

    // LCP should be under 2.5s (FR-074)
    expect(lcp).toBeLessThan(2500)
  })

  test('should have acceptable Core Web Vitals - FID', async ({ page }) => {
    await page.goto('/auth/signup')

    // Measure First Input Delay (FID) by clicking on first input
    const fidStart = Date.now()
    await page.click('input[name="fullName"]')
    const fidEnd = Date.now()
    const fid = fidEnd - fidStart

    // FID should be under 100ms (FR-074)
    expect(fid).toBeLessThan(100)
  })

  test('should have acceptable Core Web Vitals - CLS', async ({ page }) => {
    await page.goto('/auth/signup')

    // Measure Cumulative Layout Shift (CLS)
    await page.waitForLoadState('networkidle')

    const cls = await page.evaluate(() => {
      return new Promise<number>((resolve) => {
        let clsScore = 0

        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!(entry as any).hadRecentInput) {
              clsScore += (entry as any).value
            }
          }
        }).observe({ type: 'layout-shift', buffered: true })

        // Wait 2 seconds to capture layout shifts
        setTimeout(() => resolve(clsScore), 2000)
      })
    })

    // CLS should be under 0.1 (FR-074)
    expect(cls).toBeLessThan(0.1)
  })

  test('should have fast Time to First Byte (TTFB)', async ({ page }) => {
    const startTime = Date.now()
    const response = await page.goto('/auth/signup')
    const ttfb = Date.now() - startTime

    // TTFB should be under 400ms
    expect(ttfb).toBeLessThan(400)
    expect(response?.status()).toBe(200)
  })

  test('should submit form in under 500ms', async ({ page }) => {
    await page.goto('/auth/signup')

    // Fill form
    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[type="email"]', `test${Date.now()}@example.com`)
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.fill('input[name="confirmPassword"]', 'ValidPass123')
    await page.check('input[type="checkbox"]')

    // Measure form submission time
    const submitStart = Date.now()
    await page.click('button[type="submit"]')

    // Wait for either success message or redirect
    await Promise.race([
      page.waitForURL(/\/auth\/signin/, { timeout: 10000 }),
      page.waitForSelector('text=/account created successfully/i', { timeout: 10000 }),
    ])

    const submitTime = Date.now() - submitStart

    // Form submission should be under 500ms (FR-075)
    expect(submitTime).toBeLessThan(500)
  })

  test('should have minimal JavaScript bundle size', async ({ page }) => {
    await page.goto('/auth/signup')

    // Get all JavaScript resources
    const jsResources = await page.evaluate(() => {
      const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
      return resources
        .filter(r => r.initiatorType === 'script' || r.name.endsWith('.js'))
        .map(r => ({
          name: r.name,
          size: r.transferSize,
          duration: r.duration,
        }))
    })

    // Calculate total JS size
    const totalJsSize = jsResources.reduce((sum, r) => sum + r.size, 0)

    // Total JS should be under 500KB (compressed)
    expect(totalJsSize).toBeLessThan(500 * 1024)
  })

  test('should have optimized CSS delivery', async ({ page }) => {
    await page.goto('/auth/signup')

    // Get all CSS resources
    const cssResources = await page.evaluate(() => {
      const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
      return resources
        .filter(r => r.initiatorType === 'link' || r.name.endsWith('.css'))
        .map(r => ({
          name: r.name,
          size: r.transferSize,
          duration: r.duration,
        }))
    })

    // Calculate total CSS size
    const totalCssSize = cssResources.reduce((sum, r) => sum + r.size, 0)

    // Total CSS should be under 100KB
    expect(totalCssSize).toBeLessThan(100 * 1024)
  })

  test('should have minimal font loading time', async ({ page }) => {
    await page.goto('/auth/signup')

    // Get font resources
    const fontResources = await page.evaluate(() => {
      const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
      return resources
        .filter(r => r.initiatorType === 'css' && (
          r.name.includes('.woff') ||
          r.name.includes('.woff2') ||
          r.name.includes('.ttf')
        ))
        .map(r => ({
          name: r.name,
          duration: r.duration,
        }))
    })

    // Font loading should complete quickly
    fontResources.forEach(font => {
      expect(font.duration).toBeLessThan(1000)
    })
  })

  test('should not block rendering with synchronous scripts', async ({ page }) => {
    await page.goto('/auth/signup')

    // Check for blocking scripts
    const blockingScripts = await page.evaluate(() => {
      const scripts = document.querySelectorAll('script')
      const blocking: string[] = []

      scripts.forEach(script => {
        if (!script.async && !script.defer && script.src) {
          blocking.push(script.src)
        }
      })

      return blocking
    })

    // Should not have render-blocking scripts
    expect(blockingScripts.length).toBe(0)
  })

  test('should have optimized image loading', async ({ page }) => {
    await page.goto('/auth/signup')

    // Get image resources
    const imageResources = await page.evaluate(() => {
      const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
      return resources
        .filter(r => r.initiatorType === 'img' || r.name.match(/\.(jpg|jpeg|png|gif|svg|webp)$/i))
        .map(r => ({
          name: r.name,
          size: r.transferSize,
          duration: r.duration,
        }))
    })

    // Images should load efficiently
    imageResources.forEach(img => {
      expect(img.duration).toBeLessThan(2000)
      expect(img.size).toBeLessThan(500 * 1024) // 500KB per image
    })
  })

  test('should handle rapid user interactions without lag', async ({ page }) => {
    await page.goto('/auth/signup')

    // Rapid input typing
    const input = page.locator('input[name="fullName"]')
    const startTime = Date.now()

    await input.focus()
    await page.keyboard.type('TestUserRapidTyping')

    const typingTime = Date.now() - startTime

    // Should handle typing smoothly (under 200ms for 19 characters)
    expect(typingTime).toBeLessThan(200)
  })

  test('should have efficient form validation', async ({ page }) => {
    await page.goto('/auth/signup')

    // Measure validation response time
    const startTime = Date.now()
    await page.fill('input[type="email"]', 'invalid-email')
    await page.click('button[type="submit"]')

    // Wait for validation error
    await page.waitForSelector('text=/valid email/i')
    const validationTime = Date.now() - startTime

    // Validation should be near-instant (under 100ms)
    expect(validationTime).toBeLessThan(100)
  })

  test('should have minimal Time to Interactive (TTI)', async ({ page }) => {
    const startTime = Date.now()
    await page.goto('/auth/signup')

    // Wait for page to be fully interactive
    await page.waitForLoadState('networkidle')

    // Try to interact with form immediately
    await page.click('input[name="fullName"]')
    await page.keyboard.type('Test')

    const tti = Date.now() - startTime

    // TTI should be under 2 seconds
    expect(tti).toBeLessThan(2000)
  })

  test('should have efficient password strength calculation', async ({ page }) => {
    await page.goto('/auth/signup')

    const passwordInput = page.locator('input[name="password"]')

    // Measure password strength indicator response time
    const startTime = Date.now()
    await passwordInput.fill('weak')

    // Wait for strength indicator to appear
    await page.waitForSelector('text=/password strength/i', { timeout: 500 })
    const strengthTime = Date.now() - startTime

    // Strength calculation should be instant (under 100ms)
    expect(strengthTime).toBeLessThan(100)
  })

  test('should maintain 60fps during interactions', async ({ page }) => {
    await page.goto('/auth/signup')

    // Measure frame rate during interaction
    const frameData = await page.evaluate(() => {
      return new Promise<number[]>((resolve) => {
        const frames: number[] = []
        let lastTime = performance.now()

        function measureFrame() {
          const currentTime = performance.now()
          frames.push(currentTime - lastTime)
          lastTime = currentTime

          if (frames.length < 60) {
            requestAnimationFrame(measureFrame)
          } else {
            resolve(frames)
          }
        }

        requestAnimationFrame(measureFrame)
      })
    })

    // Calculate average frame time
    const avgFrameTime = frameData.reduce((sum, time) => sum + time, 0) / frameData.length

    // Should maintain 60fps (16.67ms per frame)
    expect(avgFrameTime).toBeLessThan(20) // Allow small margin
  })

  test('should have minimal memory usage', async ({ page }) => {
    await page.goto('/auth/signup')

    // Get memory usage (if available)
    const memoryUsage = await page.evaluate(() => {
      if ('memory' in performance && (performance as any).memory) {
        return {
          usedJSHeapSize: (performance as any).memory.usedJSHeapSize,
          totalJSHeapSize: (performance as any).memory.totalJSHeapSize,
        }
      }
      return null
    })

    if (memoryUsage) {
      // Used heap should be under 50MB
      const usedMB = memoryUsage.usedJSHeapSize / (1024 * 1024)
      expect(usedMB).toBeLessThan(50)
    }
  })

  test('should cache static assets efficiently', async ({ page }) => {
    // First visit
    await page.goto('/auth/signup')
    await page.waitForLoadState('networkidle')

    // Get resource timing for first load
    const firstLoadResources = await page.evaluate(() => {
      const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
      return resources.map(r => ({
        name: r.name,
        duration: r.duration,
      }))
    })

    // Second visit (should use cache)
    await page.goto('/auth/signup')
    await page.waitForLoadState('networkidle')

    const secondLoadResources = await page.evaluate(() => {
      const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
      return resources.map(r => ({
        name: r.name,
        duration: r.duration,
      }))
    })

    // Second load should be faster (cached assets)
    const firstLoadTime = firstLoadResources.reduce((sum, r) => sum + r.duration, 0)
    const secondLoadTime = secondLoadResources.reduce((sum, r) => sum + r.duration, 0)

    expect(secondLoadTime).toBeLessThan(firstLoadTime)
  })

  test('should have minimal DOM size', async ({ page }) => {
    await page.goto('/auth/signup')

    const domSize = await page.evaluate(() => {
      return document.querySelectorAll('*').length
    })

    // DOM should be reasonable size (under 1500 nodes)
    expect(domSize).toBeLessThan(1500)
  })

  test('should load critical CSS inline', async ({ page }) => {
    const response = await page.goto('/auth/signup')
    const html = await response?.text()

    // Check for inline critical CSS
    const hasInlineStyle = html?.includes('<style>') || html?.includes('style=')

    // Should have some inline styles for above-the-fold content
    expect(hasInlineStyle).toBe(true)
  })
})
