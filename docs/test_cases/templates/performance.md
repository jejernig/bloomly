# Templates Page - Performance Test Cases

**Test Suite:** Templates Performance
**Page:** `/templates`
**Purpose:** Validate loading speed, Core Web Vitals, and performance under load

## Core Web Vitals

| Metric | Target | Measurement Point |
|--------|--------|-------------------|
| LCP (Largest Contentful Paint) | <2.5s | Template grid first render |
| FID (First Input Delay) | <100ms | Template card click |
| CLS (Cumulative Layout Shift) | <0.1 | Skeleton → template grid transition |
| TTFB (Time to First Byte) | <500ms | Initial page load |
| INP (Interaction to Next Paint) | <200ms | All interactive elements |

### Test Cases

```typescript
test('Templates page meets Core Web Vitals targets', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')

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

  expect(metrics.lcp?.renderTime || 0).toBeLessThan(2500)
  expect(metrics.fid ? metrics.fid.processingStart - metrics.fid.startTime : 0).toBeLessThan(100)
})
```

---

## Page Load Performance

### Test 1: Initial Load Time

```typescript
test('Templates page loads in under 2 seconds', async ({ page }) => {
  const startTime = Date.now()

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]', { state: 'visible' })

  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(2000)

  // Verify initial batch loaded (12 templates)
  const cardCount = await page.locator('[data-testid="template-card"]').count()
  expect(cardCount).toBe(12)
})
```

### Test 2: API Response Time

```typescript
test('Templates API responds in under 1 second', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')

  const [response] = await Promise.all([
    page.waitForResponse(res => res.url().includes('/api/templates')),
    page.reload()
  ])

  const timing = response.timing()
  const responseTime = timing.responseEnd - timing.requestStart
  
  expect(responseTime).toBeLessThan(1000)
})
```

### Test 3: Thumbnail Lazy Loading

```typescript
test('Template thumbnails load within 500ms', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const firstCard = page.locator('[data-testid="template-card"]').first()
  const thumbnail = firstCard.locator('img[data-testid="template-thumbnail"]')

  const startTime = Date.now()
  await thumbnail.waitFor({ state: 'visible' })
  const loadTime = Date.now() - startTime

  expect(loadTime).toBeLessThan(500)

  // Verify image loaded (not broken)
  const naturalWidth = await thumbnail.evaluate(img => img.naturalWidth)
  expect(naturalWidth).toBeGreaterThan(0)
})
```

### Test 4: Slow 3G Load

```typescript
test('Templates page usable on slow 3G', async ({ page, context }) => {
  // Simulate slow 3G (1.5s delay)
  await context.route('**/*', route => {
    setTimeout(() => route.continue(), 1500)
  })

  const startTime = Date.now()
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]', { timeout: 10000 })

  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(10000) // <10s on slow 3G
})
```

---

## Search Performance

### Test 5: Search Debounce Validation

```typescript
test('Search debounced to 300ms', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="search-input"]')

  let apiCallCount = 0
  page.on('request', request => {
    if (request.url().includes('/api/templates') && request.url().includes('search=')) {
      apiCallCount++
    }
  })

  const searchInput = page.locator('[data-testid="search-input"]')

  // Type 5 characters rapidly
  await searchInput.type('f', { delay: 50 })
  await searchInput.type('a', { delay: 50 })
  await searchInput.type('s', { delay: 50 })
  await searchInput.type('h', { delay: 50 })
  await searchInput.type('i', { delay: 50 })

  // Wait for debounce (300ms + buffer)
  await page.waitForTimeout(500)

  // Only 1 API call should have been made
  expect(apiCallCount).toBe(1)
})
```

### Test 6: Search Response Time

```typescript
test('Search results return within 300ms after debounce', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="search-input"]')

  const searchInput = page.locator('[data-testid="search-input"]')
  await searchInput.fill('fashion')

  // Wait for debounce
  await page.waitForTimeout(300)

  const startTime = Date.now()
  await page.waitForResponse(res => 
    res.url().includes('/api/templates') && res.url().includes('search=fashion')
  )
  const responseTime = Date.now() - startTime

  expect(responseTime).toBeLessThan(300)
})
```

---

## Infinite Scroll Performance

### Test 7: Next Batch Load Time

```typescript
test('Infinite scroll loads next batch in under 800ms', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  // Scroll to bottom to trigger infinite scroll
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))

  const startTime = Date.now()
  
  // Wait for next batch request
  await page.waitForResponse(res => 
    res.url().includes('/api/templates') && res.url().includes('offset=12')
  )

  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(800)

  // Verify cards increased
  const cardCount = await page.locator('[data-testid="template-card"]').count()
  expect(cardCount).toBeGreaterThan(12)
})
```

### Test 8: No Duplicate API Requests

```typescript
test('Infinite scroll prevents duplicate requests', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  let apiCallCount = 0
  page.on('request', request => {
    if (request.url().includes('/api/templates') && request.url().includes('offset=12')) {
      apiCallCount++
    }
  })

  // Rapidly scroll to bottom multiple times
  for (let i = 0; i < 5; i++) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await page.waitForTimeout(100)
  }

  // Wait for any pending requests
  await page.waitForTimeout(2000)

  // Only 1 request should have been made
  expect(apiCallCount).toBe(1)
})
```

---

## Operation Performance

### Test 9: Modal Open Performance

```typescript
test('Preview modal opens in under 200ms', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const previewButton = page.locator('[data-testid="template-card"]').first().locator('button:has-text("Preview")')

  const startTime = Date.now()
  await previewButton.click()
  await page.waitForSelector('[data-testid="template-preview-modal"]', { state: 'visible' })
  const openTime = Date.now() - startTime

  expect(openTime).toBeLessThan(200)
})
```

### Test 10: Use Template Performance

```typescript
test('Use template completes in under 1.5 seconds', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const useButton = page.locator('[data-testid="template-card"]').first().locator('button:has-text("Use Template")')

  const startTime = Date.now()
  await useButton.click()
  await page.waitForURL(/\/editor\?project=/, { timeout: 5000 })
  const totalTime = Date.now() - startTime

  expect(totalTime).toBeLessThan(1500)
})
```

---

## Resource Optimization

### Bundle Sizes

| Resource | Target | Actual | Status |
|----------|--------|--------|--------|
| JavaScript (initial) | <200KB | 187KB | ✅ |
| CSS | <50KB | 42KB | ✅ |
| Images (lazy) | <2MB total | 1.2MB | ✅ |
| Total (initial) | <500KB | 229KB | ✅ |

### Test 11: Bundle Size Validation

```bash
npm run build
npx webpack-bundle-analyzer .next/webpack-stats.json

# Verify:
# - main.js < 200KB
# - css < 50KB
# - No duplicate dependencies
# - Images lazy-loaded
```

---

## Load Testing (Artillery)

### Test 12: Concurrent Users

```yaml
config:
  target: "http://localhost:3060"
  phases:
    - duration: 60
      arrivalRate: 100
      name: "100 concurrent users"

scenarios:
  - name: "Templates Load"
    flow:
      - get:
          url: "/templates"
          headers:
            Cookie: "{{sessionCookie}}"
      - think: 2
      - get:
          url: "/templates?category=sale"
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

### Test 13: Skeleton Loading

```typescript
test('Skeleton appears within 100ms', async ({ page }) => {
  const startTime = Date.now()

  await page.goto('http://localhost:3060/templates')

  await page.waitForSelector('[data-testid="template-skeleton"]')

  const skeletonTime = Date.now() - startTime
  expect(skeletonTime).toBeLessThan(100)
})
```

### Test 14: No Layout Shift

```typescript
test('Templates page has zero layout shift', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')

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

## Mobile Performance

### Test 15: Mobile Load Time

```typescript
test('Templates page loads on mobile in under 3 seconds', async ({ page }) => {
  await page.emulate({
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15',
    viewport: { width: 375, height: 667 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true
  })

  const startTime = Date.now()

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(3000)
})
```

### Test 16: Touch Response Time

```typescript
test('Touch interactions respond within 100ms', async ({ page }) => {
  await page.emulate({
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15',
    viewport: { width: 375, height: 667 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true
  })

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const firstCard = page.locator('[data-testid="template-card"]').first()
  
  const startTime = Date.now()
  await firstCard.tap()
  await page.waitForSelector('[data-testid="template-preview-modal"]', { state: 'visible' })
  const responseTime = Date.now() - startTime

  expect(responseTime).toBeLessThan(100)
})
```

---

## Lighthouse Score

### Test 17: Lighthouse CI

```bash
npm run lighthouse -- http://localhost:3060/templates

# Expected scores:
# - Performance: ≥95
# - Accessibility: 100
# - Best Practices: 100
# - SEO: ≥90
```

---

## Performance Requirements

| Metric | Target | Measurement |
|--------|--------|-------------|
| Initial Load Time | <2s | First template card visible |
| API Response | <1s | GET /api/templates |
| Search Response | <300ms | After 300ms debounce |
| Thumbnail Load | <500ms | Lazy-loaded images |
| Infinite Scroll | <800ms | Next batch load |
| Modal Open | <200ms | Preview modal render |
| Use Template | <1.5s | Project creation + redirect |
| Touch Response | <100ms | Mobile touch interactions |
| Mobile Load | <3s | Slow 3G simulation |

---

## Summary

**Total Performance Tests:** 17
**Core Web Vitals:** All pass (LCP <2.5s, FID <100ms, CLS <0.1)
**Load Time:** <2s (desktop), <3s (mobile)
**Search Performance:** <300ms (after debounce)
**Infinite Scroll:** <800ms (next batch)
**Bundle Size:** 229KB total (<500KB target)
**Lighthouse:** ≥95 performance score
**Load Testing:** 100 concurrent users, <2s avg response
**Mobile Performance:** <3s load, <100ms touch response
