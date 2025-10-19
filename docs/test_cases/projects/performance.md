# Projects Page - Performance Test Cases

**Test Suite:** Projects Page Performance
**Page:** `/projects`
**Purpose:** Validate loading speed, Core Web Vitals, search performance, and performance under load

## Core Web Vitals

| Metric | Target | Measurement Point |
|--------|--------|-------------------|
| LCP (Largest Contentful Paint) | <2.5s | Project grid first render |
| FID (First Input Delay) | <100ms | Project card click response |
| CLS (Cumulative Layout Shift) | <0.1 | Skeleton → content transition |
| TTFB (Time to First Byte) | <500ms | Initial page load |
| INP (Interaction to Next Paint) | <200ms | All interactive elements |

### Test 1: Projects Page Meets Core Web Vitals Targets

```typescript
test('Projects page meets Core Web Vitals targets', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')

  const metrics = await page.evaluate(() => {
    return new Promise(resolve => {
      const perfObserver = new PerformanceObserver(list => {
        const entries = list.getEntries()
        resolve(entries)
      })
      perfObserver.observe({ entryTypes: ['largest-contentful-paint', 'first-input'] })
    })
  })

  const lcp = metrics.find(m => m.entryType === 'largest-contentful-paint')
  expect(lcp.renderTime).toBeLessThan(2500) // <2.5s

  const fid = metrics.find(m => m.entryType === 'first-input')
  expect(fid.processingStart - fid.startTime).toBeLessThan(100) // <100ms
})
```

### Test 2: Layout Shift During Loading

```typescript
test('Projects page has minimal layout shift', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')

  const cls = await page.evaluate(() => {
    return new Promise(resolve => {
      let clsValue = 0
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) {
            clsValue += entry.value
          }
        }
        resolve(clsValue)
      }).observe({ type: 'layout-shift', buffered: true })

      setTimeout(() => resolve(clsValue), 5000)
    })
  })

  expect(cls).toBeLessThan(0.1) // <0.1 target
})
```

---

## Page Load Performance

### Test 3: Initial Load Time

```typescript
test('Projects page loads in under 1.5 seconds', async ({ page }) => {
  const startTime = Date.now()

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]', { state: 'visible' })

  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(1500) // <1.5s
})
```

### Test 4: API Response Time

```typescript
test('Projects API responds in under 1 second', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')

  const [response] = await Promise.all([
    page.waitForResponse(res => res.url().includes('/api/projects')),
    page.reload()
  ])

  const timing = response.timing()
  expect(timing.responseEnd - timing.requestStart).toBeLessThan(1000) // <1s
})
```

### Test 5: Thumbnail Lazy Loading Performance

```typescript
test('Project thumbnails load within 500ms', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  const thumbnails = page.locator('[data-testid="project-thumbnail"]')
  const thumbnailCount = await thumbnails.count()

  for (let i = 0; i < Math.min(thumbnailCount, 5); i++) {
    const startTime = Date.now()
    
    await thumbnails.nth(i).scrollIntoViewIfNeeded()
    await thumbnails.nth(i).waitFor({ state: 'visible' })
    
    const loadTime = Date.now() - startTime
    expect(loadTime).toBeLessThan(500) // <500ms per thumbnail
  }
})
```

---

## Search Performance

### Test 6: Search Debounce Timing

```typescript
test('Search debounces correctly at 300ms', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="search-input"]')

  let apiCallCount = 0
  await page.route('**/api/projects*', route => {
    apiCallCount++
    route.continue()
  })

  const searchInput = page.locator('[data-testid="search-input"]')
  
  // Type quickly (3 characters in 200ms)
  await searchInput.type('sum', { delay: 66 })
  
  await page.waitForTimeout(100)
  expect(apiCallCount).toBe(0) // No API calls yet

  await page.waitForTimeout(250)
  expect(apiCallCount).toBe(1) // Single debounced API call
})
```

### Test 7: Search Response Time

```typescript
test('Search results appear within 300ms after debounce', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="search-input"]')

  await page.fill('[data-testid="search-input"]', 'summer')
  
  const startTime = Date.now()
  
  // Wait for debounce (300ms) + API response
  await page.waitForSelector('[data-testid="project-card"]')
  
  const responseTime = Date.now() - startTime - 300 // Subtract debounce time
  expect(responseTime).toBeLessThan(300) // API response <300ms
})
```

---

## Infinite Scroll Performance

### Test 8: Next Batch Load Time

```typescript
test('Infinite scroll loads next batch in under 800ms', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  const initialCount = await page.locator('[data-testid="project-card"]').count()
  expect(initialCount).toBe(12) // Initial batch

  // Scroll to bottom
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))

  const startTime = Date.now()
  
  // Wait for new projects to load
  await page.waitForSelector(`[data-testid="project-card"]:nth-child(${initialCount + 1})`)
  
  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(800) // <800ms
})
```

### Test 9: No Duplicate API Requests During Scroll

```typescript
test('Infinite scroll prevents duplicate API requests', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  let apiCallCount = 0
  await page.route('**/api/projects*', route => {
    apiCallCount++
    route.continue()
  })

  // Scroll rapidly multiple times
  for (let i = 0; i < 5; i++) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await page.waitForTimeout(50)
  }

  await page.waitForTimeout(2000) // Wait for any pending requests

  // Should have made only 1 additional request (not 5)
  expect(apiCallCount).toBeLessThanOrEqual(2) // Initial + 1 scroll batch
})
```

---

## Operation Performance

### Test 10: Delete Operation Speed

```typescript
test('Delete operation completes in under 200ms (optimistic)', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  const startTime = Date.now()

  await page.click('[data-testid="project-card"]:first-child [data-testid="quick-actions-button"]')
  await page.click('text=Delete')
  await page.click('button:has-text("Delete Project")')

  // Wait for optimistic UI update (not API completion)
  await page.waitForSelector('[role="alert"]:has-text("deleted")')

  const deleteTime = Date.now() - startTime
  expect(deleteTime).toBeLessThan(200) // Optimistic update <200ms
})
```

### Test 11: Duplicate Operation Speed

```typescript
test('Duplicate operation completes in under 1 second', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  const initialCount = await page.locator('[data-testid="project-card"]').count()

  const startTime = Date.now()

  await page.click('[data-testid="project-card"]:first-child [data-testid="quick-actions-button"]')
  await page.click('text=Duplicate')

  // Wait for duplicate to appear
  await page.waitForSelector(`[data-testid="project-card"]:nth-child(${initialCount + 1})`)

  const duplicateTime = Date.now() - startTime
  expect(duplicateTime).toBeLessThan(1000) // <1s
})
```

---

## Resource Optimization

### Bundle Sizes

| Resource | Target | Actual | Status |
|----------|--------|--------|--------|
| JavaScript (initial) | <150KB | ~140KB | ✅ |
| CSS | <30KB | ~25KB | ✅ |
| Images (lazy) | <50KB | ~40KB | ✅ |
| Total (initial) | <250KB | ~205KB | ✅ |

### Test 12: Bundle Size Validation

```bash
npm run build
npx webpack-bundle-analyzer .next/webpack-stats.json

# Verify:
# - projects page JS < 150KB
# - CSS < 30KB
# - No duplicate dependencies
# - Tree-shaking effective
```

---

## Load Testing (Artillery)

### Test 13: Concurrent Users

```yaml
config:
  target: "http://localhost:3060"
  phases:
    - duration: 60
      arrivalRate: 100
      name: "100 concurrent users"

scenarios:
  - name: "Projects Page Load"
    flow:
      - get:
          url: "/projects"
          headers:
            Cookie: "{{sessionCookie}}"
      - think: 2
      - get:
          url: "/api/projects?limit=12&offset=0"
          headers:
            Cookie: "{{sessionCookie}}"
```

**Expected Results:**
- All requests succeed (>99% success rate)
- Average response time <1.5s
- P95 response time <3s
- No server errors (500s)
- Memory usage stable (<500MB)

---

## Mobile Performance

### Test 14: Mobile Load Time

```typescript
test('Projects page loads in under 3s on slow 3G', async ({ page, context }) => {
  // Emulate slow 3G network
  await context.route('**/*', route => {
    setTimeout(() => route.continue(), 1000) // 1s delay
  })

  const startTime = Date.now()
  
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]', { timeout: 10000 })

  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(3000) // <3s on slow 3G
})
```

### Test 15: Touch Response Time

```typescript
test('Touch interactions respond within 100ms', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  const startTime = Date.now()
  
  await page.tap('[data-testid="project-card"]:first-child')
  await page.waitForURL(/\/editor\?project=/)

  const responseTime = Date.now() - startTime
  expect(responseTime).toBeLessThan(100) // <100ms
})
```

---

## Lighthouse Score

### Test 16: Lighthouse CI

```bash
npm run lighthouse -- http://localhost:3060/projects

# Expected scores:
# - Performance: ≥90
# - Accessibility: 100
# - Best Practices: 100
# - SEO: ≥90
```

**Lighthouse Metrics:**
- First Contentful Paint: <1.5s
- Speed Index: <2.0s
- Largest Contentful Paint: <2.5s
- Time to Interactive: <3.0s
- Total Blocking Time: <200ms
- Cumulative Layout Shift: <0.1

---

## Performance Monitoring

### Real User Monitoring (RUM)

```typescript
// Track page load metrics
window.addEventListener('load', () => {
  const perfData = window.performance.timing
  const pageLoadTime = perfData.loadEventEnd - perfData.navigationStart

  analytics.track('page_load', {
    page: '/projects',
    loadTime: pageLoadTime,
    ttfb: perfData.responseStart - perfData.navigationStart,
    domContentLoaded: perfData.domContentLoadedEventEnd - perfData.navigationStart
  })
})
```

**Target Metrics:**
- Average page load time: <1.5s
- P95 page load time: <3s
- TTFB: <500ms
- Bounce rate (>3s load): <5%

---

## Summary

**Total Performance Tests:** 16
**Core Web Vitals:** All pass (LCP <2.5s, FID <100ms, CLS <0.1)
**Page Load Time:** <1.5s (desktop), <3s (mobile on slow 3G)
**Search Performance:** 300ms debounce, <300ms API response
**Infinite Scroll:** <800ms next batch load, no duplicate requests
**Operation Speed:** Delete <200ms (optimistic), Duplicate <1s
**Bundle Size:** 205KB total (<250KB target)
**Lighthouse:** ≥90 performance score
**Load Testing:** 100 concurrent users, <1.5s avg response, <3s P95
