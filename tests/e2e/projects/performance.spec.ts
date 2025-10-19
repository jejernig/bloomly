/**
 * @file tests/e2e/projects/performance.spec.ts
 * @description E2E performance tests for project management
 * @tags @performance @load-time @scalability
 * @covers FR-019 (Project Management - Performance Requirements)
 */

import { test, expect, type Page } from '@playwright/test'

test.describe('Project Performance', () => {
  test.beforeEach(async ({ page }) => {
    // Sign in before each test
    await page.goto('http://localhost:3060/auth/signin')
    
    const emailInput = page.locator('input[type="email"]')
    const passwordInput = page.locator('input[type="password"]')
    const signInButton = page.locator('button:has-text("Sign In")')

    if (await emailInput.count() > 0) {
      await emailInput.fill('test@example.com')
      await passwordInput.fill('password123')
      await signInButton.click()
      await page.waitForURL(/\/(dashboard|projects)/, { timeout: 10000 })
    }
  })

  test.describe('Dashboard Load Performance', () => {
    test('@performance should load dashboard in under 2 seconds', async ({ page }) => {
      const startTime = Date.now()
      
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')
      
      const endTime = Date.now()
      const loadTime = endTime - startTime

      console.log(`Dashboard load time: ${loadTime}ms`)
      
      // Should load in under 2000ms (2 seconds)
      expect(loadTime).toBeLessThan(2000)
    })

    test('@performance should load projects list efficiently', async ({ page }) => {
      await page.goto('http://localhost:3060/projects')
      
      const startTime = Date.now()
      
      // Wait for project cards to be visible
      await page.waitForSelector('[data-testid^="project-card-"], text=/no projects/i', { 
        timeout: 5000 
      })
      
      const endTime = Date.now()
      const renderTime = endTime - startTime

      console.log(`Projects list render time: ${renderTime}ms`)
      
      // Should render in under 1000ms (1 second)
      expect(renderTime).toBeLessThan(1000)
    })

    test('@performance should measure Web Vitals metrics', async ({ page }) => {
      // Navigate to projects page
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      // Measure Core Web Vitals
      const metrics = await page.evaluate(() => {
        return new Promise((resolve) => {
          const webVitals: Record<string, number> = {}

          // LCP (Largest Contentful Paint)
          new PerformanceObserver((entryList) => {
            const entries = entryList.getEntries()
            const lastEntry = entries[entries.length - 1]
            webVitals.lcp = lastEntry.startTime
          }).observe({ type: 'largest-contentful-paint', buffered: true })

          // FID (First Input Delay) - not always available in automated tests
          new PerformanceObserver((entryList) => {
            const entries = entryList.getEntries()
            entries.forEach((entry: any) => {
              webVitals.fid = entry.processingStart - entry.startTime
            })
          }).observe({ type: 'first-input', buffered: true })

          // CLS (Cumulative Layout Shift)
          new PerformanceObserver((entryList) => {
            let cls = 0
            entryList.getEntries().forEach((entry: any) => {
              if (!entry.hadRecentInput) {
                cls += entry.value
              }
            })
            webVitals.cls = cls
          }).observe({ type: 'layout-shift', buffered: true })

          // FCP (First Contentful Paint)
          const paintEntries = performance.getEntriesByType('paint')
          const fcpEntry = paintEntries.find((entry) => entry.name === 'first-contentful-paint')
          if (fcpEntry) {
            webVitals.fcp = fcpEntry.startTime
          }

          // TTFB (Time to First Byte)
          const navigationEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
          if (navigationEntry) {
            webVitals.ttfb = navigationEntry.responseStart - navigationEntry.requestStart
          }

          setTimeout(() => resolve(webVitals), 2000)
        })
      })

      console.log('Web Vitals:', metrics)

      // Performance targets based on industry standards
      if (metrics.lcp !== undefined) {
        expect(metrics.lcp).toBeLessThan(2500) // LCP should be < 2.5s (Good)
        console.log(`LCP: ${metrics.lcp.toFixed(2)}ms`)
      }

      if (metrics.fcp !== undefined) {
        expect(metrics.fcp).toBeLessThan(1800) // FCP should be < 1.8s (Good)
        console.log(`FCP: ${metrics.fcp.toFixed(2)}ms`)
      }

      if (metrics.cls !== undefined) {
        expect(metrics.cls).toBeLessThan(0.1) // CLS should be < 0.1 (Good)
        console.log(`CLS: ${metrics.cls.toFixed(4)}`)
      }

      if (metrics.ttfb !== undefined) {
        expect(metrics.ttfb).toBeLessThan(600) // TTFB should be < 600ms (Good)
        console.log(`TTFB: ${metrics.ttfb.toFixed(2)}ms`)
      }
    })
  })

  test.describe('Large Dataset Performance', () => {
    test('@performance should handle 100+ projects efficiently', async ({ page }) => {
      // This test assumes you have a way to create bulk projects for testing
      // You might need a test utility endpoint or manual setup
      
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      const projectCount = await page.locator('[data-testid^="project-card-"]').count()
      
      if (projectCount < 20) {
        console.log(`Test requires 100+ projects, found ${projectCount}. Skipping large dataset test.`)
        test.skip()
      }

      const startTime = Date.now()
      
      // Scroll through paginated list
      const nextPageButton = page.locator('button[aria-label*="next" i], button:has-text("Next")')
      let pagesScrolled = 0
      
      while (await nextPageButton.count() > 0 && await nextPageButton.isEnabled() && pagesScrolled < 10) {
        await nextPageButton.click()
        await page.waitForTimeout(300)
        pagesScrolled++
      }
      
      const endTime = Date.now()
      const totalTime = endTime - startTime

      console.log(`Scrolled through ${pagesScrolled} pages in ${totalTime}ms`)
      console.log(`Average time per page: ${(totalTime / pagesScrolled).toFixed(2)}ms`)
      
      // Should handle pagination efficiently
      expect(totalTime / pagesScrolled).toBeLessThan(500) // < 500ms per page
    })

    test('@performance should render grid view efficiently', async ({ page }) => {
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      const gridButton = page.locator('button[aria-label*="grid" i]')
      
      if (await gridButton.count() > 0) {
        const startTime = Date.now()
        
        await gridButton.first().click()
        await page.waitForSelector('[data-testid^="project-card-"]', { timeout: 5000 })
        
        const endTime = Date.now()
        const switchTime = endTime - startTime

        console.log(`Grid view switch time: ${switchTime}ms`)
        
        // View switch should be fast
        expect(switchTime).toBeLessThan(500)
      }
    })

    test('@performance should render list view efficiently', async ({ page }) => {
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      const listButton = page.locator('button[aria-label*="list" i]')
      
      if (await listButton.count() > 0) {
        const startTime = Date.now()
        
        await listButton.first().click()
        await page.waitForSelector('[data-testid^="project-card-"]', { timeout: 5000 })
        
        const endTime = Date.now()
        const switchTime = endTime - startTime

        console.log(`List view switch time: ${switchTime}ms`)
        
        // View switch should be fast
        expect(switchTime).toBeLessThan(500)
      }
    })
  })

  test.describe('Search and Filter Performance', () => {
    test('@performance should search projects quickly', async ({ page }) => {
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      const searchInput = page.locator('input[placeholder*="search" i]')
      
      if (await searchInput.count() > 0) {
        const measurements: number[] = []

        // Perform multiple searches
        const searchTerms = ['Fashion', 'Spring', 'Sale', 'Test', 'Project']

        for (const term of searchTerms) {
          const startTime = Date.now()
          
          await searchInput.fill(term)
          await page.waitForTimeout(500) // Debounce time
          await page.waitForSelector('[data-testid^="project-card-"], text=/no.*found/i', { 
            timeout: 3000 
          })
          
          const endTime = Date.now()
          const searchTime = endTime - startTime
          measurements.push(searchTime)

          console.log(`Search for "${term}": ${searchTime}ms`)
        }

        const avgSearchTime = measurements.reduce((a, b) => a + b, 0) / measurements.length
        console.log(`Average search time: ${avgSearchTime.toFixed(2)}ms`)

        // Average search should be under 1 second
        expect(avgSearchTime).toBeLessThan(1000)

        // No individual search should take more than 2 seconds
        measurements.forEach((time) => {
          expect(time).toBeLessThan(2000)
        })
      }
    })

    test('@performance should filter by status quickly', async ({ page }) => {
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      const statusFilter = page.locator('select:has(option:has-text("Published"))')
      
      if (await statusFilter.count() > 0) {
        const measurements: number[] = []
        const statuses = ['All', 'Published', 'Draft', 'Scheduled']

        for (const status of statuses) {
          const startTime = Date.now()
          
          await statusFilter.selectOption({ label: new RegExp(status, 'i') })
          await page.waitForTimeout(300)
          await page.waitForSelector('[data-testid^="project-card-"], text=/no projects/i', { 
            timeout: 3000 
          })
          
          const endTime = Date.now()
          const filterTime = endTime - startTime
          measurements.push(filterTime)

          console.log(`Filter by ${status}: ${filterTime}ms`)
        }

        const avgFilterTime = measurements.reduce((a, b) => a + b, 0) / measurements.length
        console.log(`Average filter time: ${avgFilterTime.toFixed(2)}ms`)

        // Filtering should be very fast
        expect(avgFilterTime).toBeLessThan(500)
      }
    })

    test('@performance should sort projects quickly', async ({ page }) => {
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      const sortSelect = page.locator('select:has(option:has-text("Name"))')
      
      if (await sortSelect.count() > 0) {
        const measurements: number[] = []
        const sortOptions = ['Name', 'Date', 'Status']

        for (const option of sortOptions) {
          const startTime = Date.now()
          
          await sortSelect.selectOption({ label: new RegExp(option, 'i') })
          await page.waitForTimeout(300)
          await page.waitForSelector('[data-testid^="project-card-"]', { timeout: 3000 })
          
          const endTime = Date.now()
          const sortTime = endTime - startTime
          measurements.push(sortTime)

          console.log(`Sort by ${option}: ${sortTime}ms`)
        }

        const avgSortTime = measurements.reduce((a, b) => a + b, 0) / measurements.length
        console.log(`Average sort time: ${avgSortTime.toFixed(2)}ms`)

        // Sorting should be very fast
        expect(avgSortTime).toBeLessThan(500)
      }
    })

    test('@performance should handle combined filters efficiently', async ({ page }) => {
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      const searchInput = page.locator('input[placeholder*="search" i]')
      const statusFilter = page.locator('select:has(option:has-text("Published"))')
      const sortSelect = page.locator('select:has(option:has-text("Name"))')

      if (await searchInput.count() > 0 && await statusFilter.count() > 0 && await sortSelect.count() > 0) {
        const startTime = Date.now()

        // Apply all filters
        await searchInput.fill('Fashion')
        await statusFilter.selectOption({ label: /published/i })
        await sortSelect.selectOption({ label: /name/i })
        
        await page.waitForTimeout(500)
        await page.waitForSelector('[data-testid^="project-card-"], text=/no.*found/i', { 
          timeout: 3000 
        })

        const endTime = Date.now()
        const totalTime = endTime - startTime

        console.log(`Combined filter time: ${totalTime}ms`)

        // Combined filters should still be fast
        expect(totalTime).toBeLessThan(1500)
      }
    })
  })

  test.describe('Canvas Load Performance', () => {
    test('@performance should load canvas editor quickly', async ({ page }) => {
      const startTime = Date.now()

      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })
      await page.waitForLoadState('networkidle')

      const endTime = Date.now()
      const loadTime = endTime - startTime

      console.log(`Canvas editor load time: ${loadTime}ms`)

      // Canvas should load in under 3 seconds
      expect(loadTime).toBeLessThan(3000)
    })

    test('@performance should load existing project canvas quickly', async ({ page }) => {
      // First, ensure we have a project to load
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      const firstProject = page.locator('[data-testid^="project-card-"]').first()
      
      if (await firstProject.count() > 0) {
        await firstProject.click()
        
        const startTime = Date.now()
        
        await page.waitForSelector('canvas', { timeout: 10000 })
        await page.waitForLoadState('networkidle')
        
        const endTime = Date.now()
        const loadTime = endTime - startTime

        console.log(`Existing project canvas load time: ${loadTime}ms`)

        // Existing project should load in under 2 seconds
        expect(loadTime).toBeLessThan(2000)
      }
    })

    test('@performance should handle canvas with many objects', async ({ page }) => {
      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const textButton = page.locator('button:has-text("Text"), [aria-label*="text" i]')
      
      if (await textButton.count() > 0) {
        const canvas = page.locator('canvas').first()
        const addObjectTimes: number[] = []

        // Add 20 objects and measure each
        for (let i = 0; i < 20; i++) {
          const startTime = Date.now()
          
          await textButton.first().click()
          await page.waitForTimeout(100)
          await canvas.click({ position: { x: 50 + i * 15, y: 50 + i * 15 } })
          await page.waitForTimeout(100)
          
          const endTime = Date.now()
          const addTime = endTime - startTime
          addObjectTimes.push(addTime)
        }

        const avgAddTime = addObjectTimes.reduce((a, b) => a + b, 0) / addObjectTimes.length
        console.log(`Average time to add object: ${avgAddTime.toFixed(2)}ms`)

        // Adding objects should remain fast even with many objects
        expect(avgAddTime).toBeLessThan(300)

        // Performance shouldn't degrade significantly
        const firstFiveAvg = addObjectTimes.slice(0, 5).reduce((a, b) => a + b, 0) / 5
        const lastFiveAvg = addObjectTimes.slice(-5).reduce((a, b) => a + b, 0) / 5
        const degradation = lastFiveAvg - firstFiveAvg

        console.log(`Performance degradation: ${degradation.toFixed(2)}ms`)
        
        // Degradation should be minimal (< 100ms)
        expect(degradation).toBeLessThan(100)
      }
    })
  })

  test.describe('Memory and Resource Usage', () => {
    test('@performance should not cause memory leaks', async ({ page }) => {
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      // Get initial memory usage
      const initialMemory = await page.evaluate(() => {
        if (performance.memory) {
          return performance.memory.usedJSHeapSize
        }
        return 0
      })

      // Perform actions that could cause memory leaks
      for (let i = 0; i < 10; i++) {
        await page.reload()
        await page.waitForLoadState('networkidle')
        await page.waitForTimeout(500)
      }

      // Get final memory usage
      const finalMemory = await page.evaluate(() => {
        if (performance.memory) {
          return performance.memory.usedJSHeapSize
        }
        return 0
      })

      if (initialMemory > 0 && finalMemory > 0) {
        const memoryIncrease = finalMemory - initialMemory
        const percentageIncrease = (memoryIncrease / initialMemory) * 100

        console.log(`Initial memory: ${(initialMemory / 1024 / 1024).toFixed(2)}MB`)
        console.log(`Final memory: ${(finalMemory / 1024 / 1024).toFixed(2)}MB`)
        console.log(`Memory increase: ${(memoryIncrease / 1024 / 1024).toFixed(2)}MB (${percentageIncrease.toFixed(2)}%)`)

        // Memory increase should be reasonable (< 50%)
        expect(percentageIncrease).toBeLessThan(50)
      }
    })

    test('@performance should handle rapid navigation without issues', async ({ page }) => {
      const pages = [
        'http://localhost:3060/projects',
        'http://localhost:3060/dashboard',
        'http://localhost:3060/templates',
        'http://localhost:3060/settings'
      ]

      const navigationTimes: number[] = []

      for (let i = 0; i < 3; i++) {
        for (const url of pages) {
          const startTime = Date.now()
          
          await page.goto(url)
          await page.waitForLoadState('networkidle')
          
          const endTime = Date.now()
          const navTime = endTime - startTime
          navigationTimes.push(navTime)

          console.log(`Navigation to ${url}: ${navTime}ms`)
        }
      }

      const avgNavTime = navigationTimes.reduce((a, b) => a + b, 0) / navigationTimes.length
      console.log(`Average navigation time: ${avgNavTime.toFixed(2)}ms`)

      // Rapid navigation should be handled efficiently
      expect(avgNavTime).toBeLessThan(2000)

      // No navigation should take more than 5 seconds
      navigationTimes.forEach((time) => {
        expect(time).toBeLessThan(5000)
      })
    })
  })
})
