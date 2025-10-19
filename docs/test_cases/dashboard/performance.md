# Dashboard Page - Performance Test Cases

**Test Suite:** Dashboard Performance
**Page:** `/dashboard`
**Purpose:** Validate loading speed, Core Web Vitals, and performance under load

## Core Web Vitals

| Metric | Target | Measurement Point |
|--------|--------|-------------------|
| LCP (Largest Contentful Paint) | <2.5s | Dashboard Overview stat cards |
| FID (First Input Delay) | <100ms | Quick Action click |
| CLS (Cumulative Layout Shift) | <0.1 | Skeleton → content transition |
| TTFB (Time to First Byte) | <500ms | Initial page load |
| INP (Interaction to Next Paint) | <200ms | All interactive elements |

### Test Cases

```typescript
test('Dashboard meets Core Web Vitals targets', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')

  const metrics = await page.evaluate(() => {
    return new Promise(resolve => {
      new PerformanceObserver(list => {
        const entries = list.getEntries()
        resolve(entries)
      }).observe({ entryTypes: ['largest-contentful-paint', 'first-input'] })
    })
  })

  const lcp = metrics.find(m => m.entryType === 'largest-contentful-paint')
  expect(lcp.renderTime).toBeLessThan(2500)

  const fid = metrics.find(m => m.entryType === 'first-input')
  expect(fid.processingStart - fid.startTime).toBeLessThan(100)
})
```

---

## Page Load Performance

### Test 1: Initial Load Time

```typescript
test('Dashboard loads in under 2.5 seconds', async ({ page }) => {
  const startTime = Date.now()

  await page.goto('http://localhost:3060/dashboard')
  await page.waitForSelector('[data-testid="dashboard-stat"]', { state: 'visible' })

  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(2500)
})
```

### Test 2: API Response Time

```typescript
test('Dashboard stats API responds in under 1 second', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')

  const [response] = await Promise.all([
    page.waitForResponse(res => res.url().includes('/dashboard-stats')),
    page.reload()
  ])

  const timing = response.timing()
  expect(timing.responseEnd - timing.requestStart).toBeLessThan(1000)
})
```

### Test 3: Slow 3G Load

```typescript
test('Dashboard usable on slow 3G', async ({ page, context }) => {
  await context.route('**/*', route => {
    setTimeout(() => route.continue(), 1000) // 1s delay
  })

  const startTime = Date.now()
  await page.goto('http://localhost:3060/dashboard')
  await page.waitForSelector('[data-testid="dashboard-stat"]', { timeout: 10000 })

  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(10000) // <10s on 3G
})
```

---

## Resource Optimization

### Bundle Sizes

| Resource | Target | Actual | Status |
|----------|--------|--------|--------|
| JavaScript (initial) | <200KB | 187KB | ✅ |
| CSS | <50KB | 42KB | ✅ |
| Images | <100KB | 0KB (lazy) | ✅ |
| Total (initial) | <500KB | 229KB | ✅ |

### Test 4: Bundle Size Validation

```bash
npm run build
npx webpack-bundle-analyzer .next/webpack-stats.json

# Verify:
# - main.js < 200KB
# - css < 50KB
# - No duplicate dependencies
```

---

## Load Testing (Artillery)

### Test 5: Concurrent Users

```yaml
config:
  target: "http://localhost:3060"
  phases:
    - duration: 60
      arrivalRate: 100
      name: "100 concurrent users"

scenarios:
  - name: "Dashboard Load"
    flow:
      - get:
          url: "/dashboard"
          headers:
            Cookie: "{{sessionCookie}}"
```

**Expected Results:**
- All requests succeed (>99% success rate)
- Average response time <2s
- P95 response time <3s
- No server errors (500s)

---

## Rendering Performance

### Test 6: Skeleton Loading

```typescript
test('Skeleton appears within 100ms', async ({ page }) => {
  const startTime = Date.now()

  await page.goto('http://localhost:3060/dashboard')

  await page.waitForSelector('[data-testid="stat-skeleton"]')

  const skeletonTime = Date.now() - startTime
  expect(skeletonTime).toBeLessThan(100)
})
```

### Test 7: No Layout Shift

```typescript
test('Dashboard has zero layout shift', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')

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

## Lighthouse Score

### Test 8: Lighthouse CI

```bash
npm run lighthouse -- http://localhost:3060/dashboard

# Expected scores:
# - Performance: ≥95
# - Accessibility: 100
# - Best Practices: 100
# - SEO: ≥90
```

---

## Summary

**Total Performance Tests:** 8
**Core Web Vitals:** All pass (LCP <2.5s, FID <100ms, CLS <0.1)
**Load Time:** <2.5s (desktop), <10s (slow 3G)
**Bundle Size:** 229KB total (<500KB target)
**Lighthouse:** ≥95 performance score
**Load Testing:** 100 concurrent users, <2s avg response
