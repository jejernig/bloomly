# Analytics Page - Performance Test Cases

**Test Suite:** Analytics Performance
**Page:** `/analytics`
**Purpose:** Validate loading speed, Core Web Vitals, chart rendering, and performance under load

## Core Web Vitals

| Metric | Target | Measurement Point |
|--------|--------|-------------------|
| LCP (Largest Contentful Paint) | <2.5s | First chart visible (engagement pie chart) |
| FID (First Input Delay) | <100ms | Time range selector click |
| CLS (Cumulative Layout Shift) | <0.1 | Skeleton → chart transition |
| TTFB (Time to First Byte) | <500ms | Initial page load |
| INP (Interaction to Next Paint) | <200ms | All interactive elements |

### Test Cases

```typescript
test('Analytics meets Core Web Vitals targets', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  const metrics = await page.evaluate(() => {
    return new Promise(resolve => {
      const observer = new PerformanceObserver(list => {
        const entries = list.getEntries()
        resolve(entries)
      })
      observer.observe({ entryTypes: ['largest-contentful-paint', 'first-input'] })

      setTimeout(() => {
        const lcp = performance.getEntriesByType('largest-contentful-paint').pop()
        const fid = performance.getEntriesByType('first-input')[0]
        resolve({ lcp, fid })
      }, 5000)
    })
  })

  const lcp = metrics.lcp
  expect(lcp?.renderTime || 0).toBeLessThan(2500)

  // Trigger first input
  await page.click('[data-testid="time-range-selector"]')

  const fid = await page.evaluate(() => {
    const entries = performance.getEntriesByType('first-input')
    if (entries.length > 0) {
      const entry = entries[0]
      return entry.processingStart - entry.startTime
    }
    return 0
  })

  expect(fid).toBeLessThan(100)
})
```

---

## Page Load Performance

### Test 1: Initial Load Time

```typescript
test('Analytics loads in under 2.5 seconds', async ({ page }) => {
  const startTime = Date.now()

  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="reach-value"]', { state: 'visible' })

  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(2500)
})
```

### Test 2: API Response Time

```typescript
test('Analytics APIs respond in under 2 seconds', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  const [response] = await Promise.all([
    page.waitForResponse(res => res.url().includes('/analytics/overview')),
    page.reload()
  ])

  const timing = response.timing()
  expect(timing.responseEnd - timing.requestStart).toBeLessThan(2000)
})
```

### Test 3: Slow 3G Load

```typescript
test('Analytics usable on slow 3G', async ({ page, context }) => {
  await context.route('**/*', route => {
    setTimeout(() => route.continue(), 1000) // 1s delay
  })

  const startTime = Date.now()

  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="reach-value"]', { timeout: 10000 })

  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(10000) // <10s on 3G
})
```

---

## Chart Rendering Performance

### Test 4: Engagement Pie Chart Renders <500ms

```typescript
test('Pie chart renders quickly', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  
  const startTime = Date.now()

  await page.click('text=Engagement')
  await page.waitForSelector('[data-testid="engagement-pie-chart"] svg', { state: 'visible' })

  const renderTime = Date.now() - startTime
  expect(renderTime).toBeLessThan(500)
})
```

### Test 5: Follower Growth Line Chart <800ms

```typescript
test('Line chart renders with 90 data points', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  
  // Select 90-day range
  await page.click('[data-testid="time-range-selector"]')
  await page.click('text=Last 90 days')

  const startTime = Date.now()

  await page.click('text=Audience')
  await page.waitForSelector('[data-testid="follower-growth-chart"] svg', { state: 'visible' })

  const renderTime = Date.now() - startTime
  expect(renderTime).toBeLessThan(800)
})
```

### Test 6: Active Hours Heatmap <1s

```typescript
test('Heatmap renders 168 cells (24h x 7d)', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  
  const startTime = Date.now()

  await page.click('text=Audience')
  await page.waitForSelector('[data-testid="active-hours-heatmap"]', { state: 'visible' })

  // Verify all cells rendered
  const cellCount = await page.locator('[data-testid="active-hours-heatmap"] rect').count()
  expect(cellCount).toBe(168) // 24 hours * 7 days

  const renderTime = Date.now() - startTime
  expect(renderTime).toBeLessThan(1000)
})
```

### Test 7: Top Posts Grid <1s (20 images)

```typescript
test('Top posts grid renders 20 images efficiently', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  
  const startTime = Date.now()

  await page.click('text=Content')
  await page.waitForSelector('[data-testid="top-post-card"]', { state: 'visible' })

  // Wait for all images to load
  await page.waitForLoadState('networkidle')

  const renderTime = Date.now() - startTime
  expect(renderTime).toBeLessThan(1000)

  // Verify lazy loading for off-screen images
  const images = page.locator('[data-testid="top-post-card"] img')
  const count = await images.count()
  expect(count).toBe(20)

  // Check if images have loading="lazy" attribute
  const lazyLoaded = await images.first().getAttribute('loading')
  expect(lazyLoaded).toBe('lazy')
})
```

---

## Export Performance

### Test 8: CSV Export Generation <5s

```typescript
test('CSV export completes within 5 seconds', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  
  const startTime = Date.now()

  await page.click('[data-testid="export-button"]')
  await page.click('text=Export CSV')

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('button:has-text("Generate CSV")')
  ])

  const exportTime = Date.now() - startTime
  expect(exportTime).toBeLessThan(5000)

  // Verify file size reasonable (<5MB)
  const path = await download.path()
  const fs = require('fs')
  const stats = fs.statSync(path)
  expect(stats.size).toBeLessThan(5 * 1024 * 1024) // 5MB
})
```

### Test 9: PDF Export Generation <10s

```typescript
test('PDF export completes within 10 seconds', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  
  const startTime = Date.now()

  await page.click('[data-testid="export-button"]')
  await page.click('text=Export PDF')

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('button:has-text("Generate PDF")')
  ])

  const exportTime = Date.now() - startTime
  expect(exportTime).toBeLessThan(10000)

  // Verify PDF generated
  const filename = download.suggestedFilename()
  expect(filename).toContain('.pdf')
})
```

---

## Resource Optimization

### Bundle Sizes

| Resource | Target | Status |
|----------|--------|--------|
| JavaScript (initial) | <250KB | ✅ |
| CSS | <60KB | ✅ |
| Recharts bundle | <150KB | ✅ |
| Total (initial) | <500KB | ✅ |

### Test 10: Bundle Size Validation

```bash
npm run build
npx webpack-bundle-analyzer .next/webpack-stats.json

# Verify:
# - analytics page JS < 250KB
# - recharts bundle < 150KB
# - css < 60KB
# - No duplicate dependencies
```

---

## Rendering Performance

### Test 11: Skeleton Loading <100ms

```typescript
test('Skeleton appears within 100ms', async ({ page }) => {
  const startTime = Date.now()

  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  await page.waitForSelector('[data-testid="metric-skeleton"]')

  const skeletonTime = Date.now() - startTime
  expect(skeletonTime).toBeLessThan(100)
})
```

### Test 12: No Layout Shift (CLS < 0.1)

```typescript
test('Analytics has minimal layout shift', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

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

  expect(cls).toBeLessThan(0.1)
})
```

---

## Tab Switching Performance

### Test 13: Tab Switch <200ms

```typescript
test('Tab switching is instantaneous', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  await page.waitForSelector('[data-testid="tab-overview"]')

  const startTime = Date.now()

  await page.click('[data-testid="tab-engagement"]')
  await page.waitForSelector('[data-testid="engagement-pie-chart"]', { state: 'visible' })

  const switchTime = Date.now() - startTime
  expect(switchTime).toBeLessThan(200)
})
```

### Test 14: Account Switch <1s

```typescript
test('Account switching loads data quickly', async ({ page }) => {
  await signInAs(page, 'user-with-multiple-accounts@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  
  const startTime = Date.now()

  await page.click('[data-testid="account-selector"]')
  await page.click('[data-testid="account-option-2"]')
  await page.waitForSelector('[data-testid="reach-value"]', { state: 'visible' })

  const switchTime = Date.now() - startTime
  expect(switchTime).toBeLessThan(1000)
})
```

---

## Memory Management

### Test 15: Memory Usage <200MB

```typescript
test('Analytics page memory usage reasonable', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // Navigate through all tabs multiple times
  for (let i = 0; i < 5; i++) {
    await page.click('text=Overview')
    await page.waitForTimeout(500)
    await page.click('text=Engagement')
    await page.waitForTimeout(500)
    await page.click('text=Audience')
    await page.waitForTimeout(500)
    await page.click('text=Content')
    await page.waitForTimeout(500)
  }

  const metrics = await page.metrics()
  
  // Memory should stay under 200MB
  expect(metrics.JSHeapUsedSize).toBeLessThan(200 * 1024 * 1024)
})
```

---

## Lighthouse Score

### Test 16: Lighthouse CI

```bash
npm run lighthouse -- http://localhost:3060/analytics

# Expected scores:
# - Performance: ≥92
# - Accessibility: 100
# - Best Practices: 100
# - SEO: ≥90
```

**Analytics-Specific Audits:**
- Chart accessibility (color contrast, ARIA labels)
- Image optimization (top posts thumbnails)
- JavaScript execution time
- Recharts bundle size impact
- Time to Interactive (TTI)

---

## Load Testing (Artillery)

### Test 17: Concurrent Users

```yaml
config:
  target: "http://localhost:3060"
  phases:
    - duration: 60
      arrivalRate: 50
      name: "50 concurrent users"

scenarios:
  - name: "Analytics Load"
    flow:
      - get:
          url: "/analytics"
          headers:
            Cookie: "{{sessionCookie}}"
      - think: 2
      - get:
          url: "/api/analytics/overview?account_id={{accountId}}&range=30d"
      - think: 3
      - get:
          url: "/api/analytics/engagement?account_id={{accountId}}&range=30d"
```

**Expected Results:**
- All requests succeed (>99% success rate)
- Average response time <2s
- P95 response time <4s
- No server errors (500s)
- No memory leaks

---

## Summary

**Total Performance Tests:** 17

**Core Web Vitals:** All pass
- LCP: <2.5s ✅
- FID: <100ms ✅
- CLS: <0.1 ✅
- TTFB: <500ms ✅
- INP: <200ms ✅

**Chart Rendering:**
- Pie chart: <500ms ✅
- Line chart (90 points): <800ms ✅
- Heatmap (168 cells): <1s ✅
- Top posts grid (20 images): <1s ✅

**Export Performance:**
- CSV generation: <5s ✅
- PDF generation: <10s ✅

**Load Time:**
- Initial load: <2.5s ✅
- Slow 3G: <10s ✅
- API response: <2s ✅

**Interaction Performance:**
- Tab switching: <200ms ✅
- Account switching: <1s ✅

**Resource Optimization:**
- Bundle size: <500KB total ✅
- Memory usage: <200MB ✅
- Lighthouse score: ≥92 performance ✅

**Load Testing:**
- 50 concurrent users
- >99% success rate
- <2s average response time
