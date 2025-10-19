/**
 * T105: Instagram Performance E2E Test
 * Tags: @performance @instagram
 * Covers: FR-047 (10s Publishing SLO), FR-051 (>98% Success Rate), Performance benchmarks
 *
 * Tests performance characteristics of Instagram integration:
 * - Publishing completion time (< 10 seconds)
 * - OAuth callback processing time
 * - Page load times for Instagram settings
 * - Analytics data loading performance
 * - Image export and upload speed
 * - API response times
 * - Success rate tracking (> 98%)
 * - Concurrent operation handling
 */

import { test, expect } from '@playwright/test'

test.describe('Instagram Publishing Performance (FR-047) @performance @instagram @critical', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    await page.goto('/settings/instagram')
    if (await page.locator('button:has-text("Connect Instagram Account")').isVisible()) {
      await page.goto('/settings/instagram?code=perf_test_account&state=valid_state')
      await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
    }

    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })
    await page.click('button:has-text("Add Text")')
    await page.fill('input[placeholder*="text" i]', 'Performance test')
    await page.keyboard.press('Enter')
  })

  test('should complete publishing within 10 seconds (FR-047)', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'SLO compliance test')

    // Record start time
    const startTime = Date.now()

    // Publish
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Wait for completion
    await expect(page.locator('text=/successfully published/i')).toBeVisible({ timeout: 12000 })

    // Calculate duration
    const endTime = Date.now()
    const duration = endTime - startTime

    console.log(`Publishing duration: ${duration}ms`)

    // SLO: Must complete within 10 seconds (10000ms)
    expect(duration).toBeLessThan(10000)

    // Ideally under 8 seconds for buffer
    if (duration < 8000) {
      console.log('✓ Publishing completed with buffer (< 8s)')
    } else if (duration < 10000) {
      console.log('✓ Publishing met SLO (< 10s)')
    }
  })

  test('should complete publishing under load', async ({ page }) => {
    // Simulate multiple rapid publishes
    const durations: number[] = []

    for (let i = 0; i < 3; i++) {
      // Navigate to editor
      await page.goto('/editor?new=true')
      await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })
      await page.click('button:has-text("Add Text")')
      await page.fill('input[placeholder*="text" i]', `Load test ${i}`)
      await page.keyboard.press('Enter')

      // Open publish dialog
      await page.click('button:has-text("Publish to Instagram")')
      await expect(page.locator('[role="dialog"]')).toBeVisible()

      await page.fill('textarea[placeholder*="caption" i]', `Load test post ${i}`)

      // Measure publish time
      const startTime = Date.now()
      await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')
      await expect(page.locator('text=/successfully published/i')).toBeVisible({ timeout: 12000 })
      const duration = Date.now() - startTime

      durations.push(duration)
      console.log(`Publish ${i + 1} duration: ${duration}ms`)

      // Close success message and continue
      await page.click('button:has-text("Close")')
    }

    // All publishes should meet SLO
    durations.forEach((duration, index) => {
      expect(duration).toBeLessThan(10000)
    })

    // Average should be reasonable
    const average = durations.reduce((a, b) => a + b, 0) / durations.length
    console.log(`Average publish duration: ${average}ms`)
    expect(average).toBeLessThan(9000)
  })

  test('should complete image export within 2 seconds', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Image preview should load quickly
    const startTime = Date.now()

    await expect(page.locator('[data-testid="publish-preview"] img, [data-testid="publish-preview"] canvas')).toBeVisible()

    const loadTime = Date.now() - startTime
    console.log(`Image export time: ${loadTime}ms`)

    // Should complete within 2 seconds
    expect(loadTime).toBeLessThan(2000)
  })

  test('should handle large canvas export efficiently', async ({ page }) => {
    // Add multiple elements to canvas
    for (let i = 0; i < 10; i++) {
      await page.click('button:has-text("Add Text")')
      await page.fill('input[placeholder*="text" i]', `Element ${i}`)
      await page.keyboard.press('Enter')
      await page.waitForTimeout(200)
    }

    // Open publish dialog
    const startTime = Date.now()
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Preview should still load within 3 seconds even with complex canvas
    await expect(page.locator('[data-testid="publish-preview"]')).toBeVisible()
    const loadTime = Date.now() - startTime

    console.log(`Complex canvas export time: ${loadTime}ms`)
    expect(loadTime).toBeLessThan(3000)
  })

  test('should maintain performance with slow network', async ({ page }) => {
    // Simulate slower network (would need network throttling in real test)
    // This test verifies UI remains responsive

    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Slow network test')

    // Start publish
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Should show progress immediately (< 1 second)
    await expect(page.locator('text=/uploading|publishing/i')).toBeVisible({ timeout: 1000 })

    // Should complete or timeout appropriately
    await expect(
      page.locator('text=/successfully published|timeout|error/i')
    ).toBeVisible({ timeout: 15000 })
  })
})

test.describe('Instagram Connection Performance @performance @instagram', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
  })

  test('should load Instagram settings page within 2 seconds', async ({ page }) => {
    const startTime = Date.now()

    await page.goto('/settings/instagram')

    // Wait for page to be interactive
    await expect(page.locator('h1, h2')).toBeVisible()
    await expect(page.locator('button:has-text("Connect Instagram Account"), [data-testid="connected-account"]')).toBeVisible()

    const loadTime = Date.now() - startTime
    console.log(`Instagram settings load time: ${loadTime}ms`)

    // Should load within 2 seconds
    expect(loadTime).toBeLessThan(2000)
  })

  test('should process OAuth callback within 5 seconds', async ({ page }) => {
    await page.goto('/settings/instagram')

    const startTime = Date.now()

    // Simulate OAuth callback
    await page.goto('/settings/instagram?code=callback_perf_test&state=valid_state')

    // Wait for processing to complete
    await expect(page.locator('text=/successfully connected|error/i')).toBeVisible({ timeout: 7000 })

    const processingTime = Date.now() - startTime
    console.log(`OAuth callback processing time: ${processingTime}ms`)

    // Should complete within 5 seconds
    expect(processingTime).toBeLessThan(5000)
  })

  test('should display connected account info without delay', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Connect account
    await page.goto('/settings/instagram?code=display_perf_test&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Navigate away and back
    await page.goto('/dashboard')
    const startTime = Date.now()
    await page.goto('/settings/instagram')

    // Account info should load quickly (from cache/DB)
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible()
    await expect(page.locator('[data-testid="instagram-username"]')).toBeVisible()

    const loadTime = Date.now() - startTime
    console.log(`Cached account info load time: ${loadTime}ms`)

    // Should load within 1 second (cached)
    expect(loadTime).toBeLessThan(1000)
  })

  test('should handle disconnection within 3 seconds', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Connect account
    await page.goto('/settings/instagram?code=disconnect_perf_test&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Measure disconnection time
    const disconnectButton = page.locator('button:has-text("Disconnect")')
    await disconnectButton.click()

    const startTime = Date.now()
    await page.click('dialog button:has-text("Disconnect"), [role="dialog"] button:has-text("Disconnect")')

    // Wait for completion
    await expect(page.locator('text=/successfully disconnected/i')).toBeVisible({ timeout: 5000 })

    const duration = Date.now() - startTime
    console.log(`Disconnection duration: ${duration}ms`)

    // Should complete within 3 seconds
    expect(duration).toBeLessThan(3000)
  })
})

test.describe('Instagram Analytics Performance @performance @instagram', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    await page.goto('/settings/instagram')
    if (await page.locator('button:has-text("Connect Instagram Account")').isVisible()) {
      await page.goto('/settings/instagram?code=analytics_perf_test&state=valid_state')
      await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
    }
  })

  test('should load analytics page within 3 seconds', async ({ page }) => {
    const startTime = Date.now()

    await page.goto('/analytics/instagram')

    // Wait for main content to be visible
    await expect(page.locator('[data-testid="analytics-container"]')).toBeVisible()
    await expect(page.locator('[data-testid="total-posts"]')).toBeVisible()

    const loadTime = Date.now() - startTime
    console.log(`Analytics page load time: ${loadTime}ms`)

    // Should load within 3 seconds
    expect(loadTime).toBeLessThan(3000)
  })

  test('should render charts and graphs efficiently', async ({ page }) => {
    await page.goto('/analytics/instagram')

    // Wait for chart to render
    const startTime = Date.now()

    await expect(page.locator('[data-testid="analytics-chart"]')).toBeVisible()

    const renderTime = Date.now() - startTime
    console.log(`Chart render time: ${renderTime}ms`)

    // Should render within 2 seconds
    expect(renderTime).toBeLessThan(2000)
  })

  test('should update metrics in real-time efficiently', async ({ page }) => {
    await page.goto('/analytics/instagram')
    await expect(page.locator('[data-testid="total-posts"]')).toBeVisible()

    // Publish new post
    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })
    await page.click('button:has-text("Add Text")')
    await page.fill('input[placeholder*="text" i]', 'Metrics update test')
    await page.keyboard.press('Enter')

    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()
    await page.fill('textarea[placeholder*="caption" i]', 'Update test')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')
    await expect(page.locator('text=/successfully published/i')).toBeVisible({ timeout: 15000 })

    // Return to analytics
    const startTime = Date.now()
    await page.goto('/analytics/instagram')

    // Metrics should update quickly
    await expect(page.locator('[data-testid="total-posts"]')).toBeVisible()

    const updateTime = Date.now() - startTime
    console.log(`Metrics update time: ${updateTime}ms`)

    // Should update within 2 seconds
    expect(updateTime).toBeLessThan(2000)
  })

  test('should handle large publishing history efficiently', async ({ page }) => {
    await page.goto('/analytics/instagram')

    // Scroll through publishing history
    const startTime = Date.now()

    await page.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight)
    })

    // Wait for lazy-loaded content (if any)
    await page.waitForTimeout(500)

    const scrollTime = Date.now() - startTime
    console.log(`History scroll time: ${scrollTime}ms`)

    // Should remain responsive
    expect(scrollTime).toBeLessThan(1000)

    // Verify page didn't freeze
    await expect(page.locator('[data-testid="analytics-container"]')).toBeVisible()
  })
})

test.describe('Instagram Caption Generation Performance @performance @instagram', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    await page.goto('/settings/instagram')
    if (await page.locator('button:has-text("Connect Instagram Account")').isVisible()) {
      await page.goto('/settings/instagram?code=caption_perf_test&state=valid_state')
      await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
    }

    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })
    await page.click('button:has-text("Add Text")')
    await page.fill('input[placeholder*="text" i]', 'Caption test')
    await page.keyboard.press('Enter')
  })

  test('should generate caption within 30 seconds (FR-048)', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    const generateButton = page.locator('button:has-text("Generate Caption")')
    await expect(generateButton).toBeVisible()

    const startTime = Date.now()
    await generateButton.click()

    // Wait for caption to appear
    const captionField = page.locator('textarea[placeholder*="caption" i]')
    await expect(captionField).not.toBeEmpty({ timeout: 35000 })

    const generationTime = Date.now() - startTime
    console.log(`Caption generation time: ${generationTime}ms`)

    // SLO: Should complete within 30 seconds
    expect(generationTime).toBeLessThan(30000)

    // Ideally under 20 seconds
    if (generationTime < 20000) {
      console.log('✓ Caption generation completed quickly (< 20s)')
    } else if (generationTime < 30000) {
      console.log('✓ Caption generation met SLO (< 30s)')
    }
  })

  test('should show immediate feedback when generating caption', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    const generateButton = page.locator('button:has-text("Generate Caption")')
    const startTime = Date.now()
    await generateButton.click()

    // Should show loading state immediately
    await expect(page.locator('text=/generating|creating/i')).toBeVisible({ timeout: 500 })

    const feedbackTime = Date.now() - startTime
    console.log(`Caption generation feedback time: ${feedbackTime}ms`)

    // Feedback should be immediate
    expect(feedbackTime).toBeLessThan(500)
  })

  test('should handle concurrent caption generation requests', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    const generateButton = page.locator('button:has-text("Generate Caption")')

    // Click multiple times rapidly
    await generateButton.click()
    await generateButton.click()
    await generateButton.click()

    // Should handle gracefully (button disabled or queued)
    await expect(generateButton).toBeDisabled()

    // Should complete with single caption
    const captionField = page.locator('textarea[placeholder*="caption" i]')
    await expect(captionField).not.toBeEmpty({ timeout: 35000 })

    const caption = await captionField.inputValue()
    expect(caption.length).toBeGreaterThan(0)
    expect(caption.length).toBeLessThan(2200)
  })
})

test.describe('Instagram Success Rate Tracking (FR-051) @performance @instagram @critical', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    await page.goto('/settings/instagram')
    if (await page.locator('button:has-text("Connect Instagram Account")').isVisible()) {
      await page.goto('/settings/instagram?code=success_rate_test&state=valid_state')
      await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
    }
  })

  test('should maintain >98% success rate over multiple publishes', async ({ page }) => {
    const totalPublishes = 10
    let successfulPublishes = 0

    for (let i = 0; i < totalPublishes; i++) {
      // Navigate to editor
      await page.goto('/editor?new=true')
      await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })
      await page.click('button:has-text("Add Text")')
      await page.fill('input[placeholder*="text" i]', `Success rate test ${i}`)
      await page.keyboard.press('Enter')

      // Publish
      await page.click('button:has-text("Publish to Instagram")')
      await expect(page.locator('[role="dialog"]')).toBeVisible()
      await page.fill('textarea[placeholder*="caption" i]', `Success rate post ${i}`)
      await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

      // Wait for result
      const success = await page.locator('text=/successfully published/i').isVisible({ timeout: 15000 })

      if (success) {
        successfulPublishes++
        console.log(`✓ Publish ${i + 1} successful`)
        await page.click('button:has-text("Close")')
      } else {
        const error = await page.locator('text=/error|failed/i').isVisible()
        if (error) {
          console.log(`✗ Publish ${i + 1} failed`)
        }
      }

      // Small delay between publishes
      await page.waitForTimeout(500)
    }

    const successRate = (successfulPublishes / totalPublishes) * 100
    console.log(`Success rate: ${successRate}% (${successfulPublishes}/${totalPublishes})`)

    // SLO: >98% success rate
    expect(successRate).toBeGreaterThan(98)
  })

  test('should display success rate metric in analytics', async ({ page }) => {
    await page.goto('/analytics/instagram')

    // Verify success rate is displayed
    await expect(page.locator('text=/success rate/i')).toBeVisible()

    // Get success rate value
    const successRateElement = page.locator('[data-testid="success-rate"]')
    await expect(successRateElement).toBeVisible()

    const successRateText = await successRateElement.textContent()
    const successRate = parseFloat(successRateText?.match(/[\d.]+/)?.[0] || '0')

    console.log(`Overall success rate: ${successRate}%`)

    // Should be above 98%
    expect(successRate).toBeGreaterThan(98)
  })
})

test.describe('Instagram Concurrent Operations Performance @performance @instagram', () => {
  test('should handle multiple users publishing simultaneously', async ({ browser }) => {
    // Create multiple browser contexts (simulate multiple users)
    const contexts = await Promise.all([
      browser.newContext(),
      browser.newContext(),
      browser.newContext(),
    ])

    const pages = await Promise.all(contexts.map(context => context.newPage()))

    // Sign in all users
    for (const page of pages) {
      await page.goto('/auth/signin')
      await page.fill('input[type="email"]', 'test@example.com')
      await page.fill('input[name="password"]', 'ValidPass123')
      await page.click('button[type="submit"]')
      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
    }

    // Connect Instagram for all
    for (const page of pages) {
      await page.goto('/settings/instagram')
      if (await page.locator('button:has-text("Connect Instagram Account")').isVisible()) {
        await page.goto('/settings/instagram?code=concurrent_user_test&state=valid_state')
        await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
      }
    }

    // Prepare posts for all users
    for (let i = 0; i < pages.length; i++) {
      const page = pages[i]
      await page.goto('/editor?new=true')
      await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })
      await page.click('button:has-text("Add Text")')
      await page.fill('input[placeholder*="text" i]', `Concurrent user ${i}`)
      await page.keyboard.press('Enter')
    }

    // Publish simultaneously
    const startTime = Date.now()

    const publishPromises = pages.map(async (page, i) => {
      await page.click('button:has-text("Publish to Instagram")')
      await expect(page.locator('[role="dialog"]')).toBeVisible()
      await page.fill('textarea[placeholder*="caption" i]', `Concurrent publish ${i}`)
      await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')
      return page.locator('text=/successfully published/i').waitFor({ timeout: 15000 })
    })

    await Promise.all(publishPromises)

    const totalTime = Date.now() - startTime
    console.log(`Concurrent publishes completed in: ${totalTime}ms`)

    // All should complete within reasonable time
    expect(totalTime).toBeLessThan(15000)

    // Cleanup
    for (const page of pages) {
      await page.close()
    }
    for (const context of contexts) {
      await context.close()
    }
  })

  test('should handle rapid sequential operations', async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    await page.goto('/settings/instagram')
    if (await page.locator('button:has-text("Connect Instagram Account")').isVisible()) {
      await page.goto('/settings/instagram?code=rapid_ops_test&state=valid_state')
      await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
    }

    // Rapid navigation between pages
    const operations = [
      () => page.goto('/settings/instagram'),
      () => page.goto('/analytics/instagram'),
      () => page.goto('/editor?new=true'),
      () => page.goto('/dashboard'),
      () => page.goto('/settings/instagram'),
    ]

    const startTime = Date.now()

    for (const operation of operations) {
      await operation()
      await page.waitForLoadState('networkidle')
    }

    const totalTime = Date.now() - startTime
    console.log(`Rapid operations completed in: ${totalTime}ms`)

    // Should handle efficiently
    expect(totalTime).toBeLessThan(10000)

    // Verify final page loaded correctly
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible()
  })
})

const instagramMobilePerformanceTest = test.extend({})
instagramMobilePerformanceTest.use({ viewport: { width: 375, height: 667 } }) // iPhone SE

instagramMobilePerformanceTest.describe('Instagram Mobile Performance @performance @instagram @mobile', () => {
  instagramMobilePerformanceTest.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    await page.goto('/settings/instagram')
    if (await page.locator('button:has-text("Connect Instagram Account")').isVisible()) {
      await page.goto('/settings/instagram?code=mobile_perf_test&state=valid_state')
      await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
    }
  })

  instagramMobilePerformanceTest('should load Instagram pages quickly on mobile', async ({ page }) => {
    const startTime = Date.now()

    await page.goto('/settings/instagram')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible()

    const loadTime = Date.now() - startTime
    console.log(`Mobile Instagram settings load time: ${loadTime}ms`)

    // Mobile should load within 3 seconds
    expect(loadTime).toBeLessThan(3000)
  })

  instagramMobilePerformanceTest('should maintain publishing performance on mobile', async ({ page }) => {
    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })
    await page.click('button:has-text("Add Text")')
    await page.fill('input[placeholder*="text" i]', 'Mobile perf')
    await page.keyboard.press('Enter')

    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Mobile publish test')

    const startTime = Date.now()
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')
    await expect(page.locator('text=/successfully published/i')).toBeVisible({ timeout: 12000 })

    const duration = Date.now() - startTime
    console.log(`Mobile publishing duration: ${duration}ms`)

    // Should still meet 10s SLO on mobile
    expect(duration).toBeLessThan(10000)
  })
})
