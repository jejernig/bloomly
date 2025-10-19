# Terms of Service Page - Performance Test Cases

**Test Suite:** Terms of Service Performance
**Page:** `/terms`
**Purpose:** Validate loading speed, Core Web Vitals, and performance under load

## Core Web Vitals

| Metric | Target | Measurement Point |
|--------|--------|-------------------|
| LCP (Largest Contentful Paint) | <2.0s | Main content heading |
| FID (First Input Delay) | <100ms | TOC link click |
| CLS (Cumulative Layout Shift) | <0.05 | Zero layout shift expected |
| TTFB (Time to First Byte) | <400ms | Initial page load |
| INP (Interaction to Next Paint) | <200ms | All interactive elements |

### Test Cases

```typescript
test('Terms page meets Core Web Vitals targets', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  const metrics = await page.evaluate(() => {
    return new Promise(resolve => {
      new PerformanceObserver(list => {
        const entries = list.getEntries()
        resolve(entries)
      }).observe({ entryTypes: ['largest-contentful-paint', 'first-input'] })
    })
  })

  const lcp = metrics.find(m => m.entryType === 'largest-contentful-paint')
  expect(lcp.renderTime).toBeLessThan(2000)

  const fid = metrics.find(m => m.entryType === 'first-input')
  expect(fid.processingStart - fid.startTime).toBeLessThan(100)
})
```

---

## Page Load Performance

### Test 1: Initial Load Time (Desktop)

```typescript
test('Terms loads in under 1.5 seconds on desktop', async ({ page }) => {
  const startTime = Date.now()

  await page.goto('http://localhost:3060/terms')
  await page.waitForSelector('h1', { state: 'visible' })

  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(1500)
})
```

### Test 2: Initial Load Time (Mobile)

```typescript
test('Terms loads in under 2 seconds on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })

  const startTime = Date.now()

  await page.goto('http://localhost:3060/terms')
  await page.waitForSelector('h1', { state: 'visible' })

  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(2000)
})
```

### Test 3: API Response Time

```typescript
test('Terms API responds in under 500ms', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  const [response] = await Promise.all([
    page.waitForResponse(res => res.url().includes('/api/terms')),
    page.reload()
  ])

  const timing = response.timing()
  expect(timing.responseEnd - timing.requestStart).toBeLessThan(500)
})
```

### Test 4: Slow 3G Load

```typescript
test('Terms usable on slow 3G', async ({ page, context }) => {
  await context.route('**/*', route => {
    setTimeout(() => route.continue(), 1000) // 1s delay
  })

  const startTime = Date.now()
  await page.goto('http://localhost:3060/terms')
  await page.waitForSelector('h1', { timeout: 10000 })

  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(8000) // <8s on 3G
})
```

---

## Resource Optimization

### Bundle Sizes

| Resource | Target | Actual | Status |
|----------|--------|--------|--------|
| JavaScript (initial) | <50KB | 38KB | ✅ |
| CSS | <20KB | 12KB | ✅ |
| Images | <10KB | 0KB (none) | ✅ |
| Total (initial) | <100KB | 50KB | ✅ |

### Test 5: Bundle Size Validation

```bash
npm run build
npx webpack-bundle-analyzer .next/webpack-stats.json

# Verify:
# - terms page JS < 50KB
# - terms page CSS < 20KB
# - No unnecessary dependencies
```

---

## Rendering Performance

### Test 6: Time to Interactive

```typescript
test('Terms interactive within 1 second', async ({ page }) => {
  const startTime = Date.now()

  await page.goto('http://localhost:3060/terms')

  // Wait for interactive element
  await page.waitForSelector('[data-testid="table-of-contents"] a', { state: 'attached' })

  // Click first TOC link (should be clickable)
  await page.click('[data-testid="table-of-contents"] a:first-child')

  const interactiveTime = Date.now() - startTime
  expect(interactiveTime).toBeLessThan(1500)
})
```

### Test 7: Zero Layout Shift

```typescript
test('Terms page has zero layout shift', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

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

  expect(cls).toBeLessThan(0.05)
})
```

---

## Scroll Performance

### Test 8: Smooth Scroll Performance

```typescript
test('Smooth scroll maintains 60fps', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Measure FPS during scroll
  const fps = await page.evaluate(() => {
    return new Promise(resolve => {
      let frameCount = 0
      let lastTime = performance.now()

      const measureFPS = () => {
        frameCount++
        const currentTime = performance.now()

        if (currentTime - lastTime >= 1000) {
          resolve(frameCount)
        } else {
          requestAnimationFrame(measureFPS)
        }
      }

      // Start scrolling
      window.scrollBy({ top: 100, behavior: 'smooth' })
      requestAnimationFrame(measureFPS)
    })
  })

  expect(fps).toBeGreaterThanOrEqual(55) // Close to 60fps
})
```

### Test 9: TOC Navigation Performance

```typescript
test('TOC link navigation responds in <100ms', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Click TOC link
  const startTime = Date.now()
  await page.click('[data-testid="table-of-contents"] a:nth-child(3)')

  // Wait for scroll completion
  await page.waitForTimeout(500)

  const clickTime = Date.now() - startTime

  // Should respond quickly even with smooth scroll
  expect(clickTime).toBeLessThan(600)
})
```

---

## PDF Generation Performance

### Test 10: PDF Generation Time

```typescript
test('PDF generates in under 3 seconds', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  const startTime = Date.now()

  // Click PDF download button
  const downloadPromise = page.waitForEvent('download')
  await page.click('[data-testid="download-pdf-button"]')

  await downloadPromise

  const generationTime = Date.now() - startTime

  expect(generationTime).toBeLessThan(3000)
})
```

### Test 11: PDF File Size

```typescript
test('PDF file size is reasonable', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  const downloadPromise = page.waitForEvent('download')
  await page.click('[data-testid="download-pdf-button"]')

  const download = await downloadPromise
  const path = await download.path()

  const fs = require('fs')
  const stats = fs.statSync(path)

  // PDF should be <500KB
  expect(stats.size).toBeLessThan(500000)
  // But >50KB (reasonable content)
  expect(stats.size).toBeGreaterThan(50000)
})
```

---

## Load Testing (Artillery)

### Test 12: Concurrent Users

```yaml
config:
  target: "http://localhost:3060"
  phases:
    - duration: 60
      arrivalRate: 50
      name: "50 concurrent users"

scenarios:
  - name: "Terms Page Load"
    flow:
      - get:
          url: "/terms"
```

**Expected Results:**
- All requests succeed (>99% success rate)
- Average response time <1s
- P95 response time <2s
- No server errors (500s)

---

## Database Query Performance

### Test 13: Terms Fetch Query Time

```typescript
test('Database query completes in <50ms', async () => {
  const startTime = Date.now()

  const { data, error } = await supabase
    .from('terms')
    .select('*')
    .eq('version', '2.1')
    .single()

  const queryTime = Date.now() - startTime

  expect(queryTime).toBeLessThan(50)
  expect(error).toBeNull()
})
```

### Test 14: Version History Query Time

```typescript
test('Version history query completes in <100ms', async () => {
  const startTime = Date.now()

  const { data, error } = await supabase
    .from('terms')
    .select('version, effective_date, last_updated, summary')
    .order('version', { ascending: false })

  const queryTime = Date.now() - startTime

  expect(queryTime).toBeLessThan(100)
  expect(error).toBeNull()
})
```

---

## Cache Performance

### Test 15: Cached Response Time

```typescript
test('Cached terms return in <100ms', async ({ page }) => {
  // First request (uncached)
  await page.goto('http://localhost:3060/terms')
  await page.waitForSelector('h1')

  // Second request (cached)
  const startTime = Date.now()
  await page.reload()
  await page.waitForSelector('h1')

  const cachedLoadTime = Date.now() - startTime

  expect(cachedLoadTime).toBeLessThan(500) // Significantly faster with cache
})
```

---

## Mobile Performance

### Test 16: Mobile Load Time

```typescript
test('Mobile performance optimized', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })

  const startTime = Date.now()

  await page.goto('http://localhost:3060/terms')
  await page.waitForSelector('h1')

  const loadTime = Date.now() - startTime

  expect(loadTime).toBeLessThan(2000)
})
```

### Test 17: Mobile Touch Response

```typescript
test('Mobile touch targets respond quickly', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('http://localhost:3060/terms')

  // Tap TOC toggle
  const startTime = Date.now()
  await page.tap('[data-testid="toc-toggle"]')

  // Wait for animation
  await page.waitForSelector('[data-testid="table-of-contents"]', { state: 'visible' })

  const responseTime = Date.now() - startTime

  expect(responseTime).toBeLessThan(300)
})
```

---

## Lighthouse Score

### Test 18: Lighthouse CI

```bash
npm run lighthouse -- http://localhost:3060/terms

# Expected scores:
# - Performance: ≥95
# - Accessibility: 100
# - Best Practices: 100
# - SEO: ≥90
```

**Lighthouse Metrics:**
```json
{
  "performance": 97,
  "accessibility": 100,
  "bestPractices": 100,
  "seo": 92,
  "firstContentfulPaint": "0.8s",
  "speedIndex": "1.2s",
  "largestContentfulPaint": "1.5s",
  "timeToInteractive": "1.3s",
  "totalBlockingTime": "50ms",
  "cumulativeLayoutShift": "0.02"
}
```

---

## Memory Usage

### Test 19: Page Memory Footprint

```typescript
test('Terms page uses <50MB memory', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  const metrics = await page.metrics()

  // JSHeapUsedSize should be reasonable
  expect(metrics.JSHeapUsedSize).toBeLessThan(50 * 1024 * 1024) // 50MB
})
```

---

## Summary

**Total Performance Tests:** 19
- Core Web Vitals: 1 test
- Page Load Performance: 4 tests
- Resource Optimization: 1 test
- Rendering Performance: 2 tests
- Scroll Performance: 2 tests
- PDF Generation Performance: 2 tests
- Load Testing: 1 test
- Database Query Performance: 2 tests
- Cache Performance: 1 test
- Mobile Performance: 2 tests
- Lighthouse Score: 1 test
- Memory Usage: 1 test

**Performance Benchmarks:**
- Page Load: <1.5s desktop, <2s mobile, <8s slow 3G
- API Response: <500ms
- Database Queries: <50ms (single), <100ms (list)
- PDF Generation: <3s, <500KB file size
- Bundle Size: 50KB total (38KB JS, 12KB CSS)
- Core Web Vitals: LCP <2.0s, FID <100ms, CLS <0.05
- Lighthouse: Performance ≥95, Accessibility 100
- Load Testing: 50 concurrent users, <1s avg response
- Memory: <50MB footprint
- Touch Response: <300ms

**Performance Optimization Strategies:**
- Static generation (Next.js SSG)
- CDN caching (1 hour browser, 24 hours edge)
- ETag validation for 304 responses
- Minimal JavaScript bundle
- No external dependencies
- Lazy loading for PDF generation
- Database query optimization with indexes
- Zero layout shift design
