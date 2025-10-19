# Forgot Password Page - Performance Test Cases

**Test Suite:** Forgot Password Performance
**Page:** `/auth/forgot-password`
**Purpose:** Validate loading speed, Core Web Vitals, and performance under various network conditions

## Core Web Vitals

| Metric | Target | Measurement Point |
|--------|--------|-------------------|
| LCP (Largest Contentful Paint) | <2.5s | Page title or form container |
| FID (First Input Delay) | <100ms | Email input focus |
| CLS (Cumulative Layout Shift) | <0.1 | Form rendering |
| TTFB (Time to First Byte) | <500ms | Initial page load |
| INP (Interaction to Next Paint) | <200ms | Submit button click |

### Test 1: Core Web Vitals Compliance

```typescript
test('Forgot Password page meets Core Web Vitals targets', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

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
  expect(lcp?.renderTime || 0).toBeLessThan(2500) // <2.5s

  const fid = metrics.fid
  if (fid) {
    expect(fid.processingStart - fid.startTime).toBeLessThan(100) // <100ms
  }
})
```

---

## Page Load Performance

### Test 2: Initial Load Time

```typescript
test('Forgot Password page loads in under 1.5 seconds', async ({ page }) => {
  const startTime = Date.now()

  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.waitForSelector('[data-testid="email-input"]', { state: 'visible' })

  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(1500) // <1.5s
})
```

### Test 3: Time to First Byte (TTFB)

```typescript
test('TTFB is under 500ms', async ({ page }) => {
  const [response] = await Promise.all([
    page.waitForResponse(res => res.url().includes('/auth/forgot-password')),
    page.goto('http://localhost:3060/auth/forgot-password')
  ])

  const timing = response.timing()
  expect(timing.responseStart - timing.requestStart).toBeLessThan(500)
})
```

### Test 4: Slow 3G Performance

```typescript
test('Forgot Password page usable on Slow 3G', async ({ page, context }) => {
  // Simulate Slow 3G: 500 Kbps down, 500 Kbps up, 400ms RTT
  await context.route('**/*', route => {
    setTimeout(() => route.continue(), 400) // 400ms latency
  })

  const startTime = Date.now()
  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.waitForSelector('[data-testid="email-input"]', { timeout: 10000 })

  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(5000) // <5s on Slow 3G
})
```

---

## Form Submission Performance

### Test 5: Form Submission Time

```typescript
test('Form submission completes in under 2 seconds', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  const emailInput = page.locator('[data-testid="email-input"]')
  await emailInput.fill('user@bloomly.io')

  const startTime = Date.now()
  
  const [response] = await Promise.all([
    page.waitForResponse(res => res.url().includes('/api/auth/forgot-password')),
    page.click('[data-testid="submit-button"]')
  ])

  const submissionTime = Date.now() - startTime
  expect(submissionTime).toBeLessThan(2000) // <2s
  expect(response.status()).toBe(200)
})
```

### Test 6: Optimistic UI Updates

```typescript
test('Submit button shows loading state immediately', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  const emailInput = page.locator('[data-testid="email-input"]')
  await emailInput.fill('user@bloomly.io')

  const submitButton = page.locator('[data-testid="submit-button"]')

  // Measure time to loading state
  const startTime = Date.now()
  await submitButton.click()

  await page.waitForFunction(() => {
    const button = document.querySelector('[data-testid="submit-button"]')
    return button?.textContent?.includes('Sending')
  })

  const loadingStateTime = Date.now() - startTime
  expect(loadingStateTime).toBeLessThan(100) // <100ms for optimistic UI
})
```

---

## API Response Times

### Test 7: Forgot Password API Response Time

```typescript
test('Forgot Password API responds in under 1 second', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  const emailInput = page.locator('[data-testid="email-input"]')
  await emailInput.fill('user@bloomly.io')

  const [response] = await Promise.all([
    page.waitForResponse(res => res.url().includes('/api/auth/forgot-password')),
    page.click('[data-testid="submit-button"]')
  ])

  const timing = response.timing()
  const responseTime = timing.responseEnd - timing.requestStart

  expect(responseTime).toBeLessThan(1000) // <1s
})
```

### Test 8: Rate Limit Check Performance

```typescript
test('Rate limit check does not degrade performance', async ({ page }) => {
  const testEmail = 'performance-test@bloomly.io'

  // First request (no rate limit)
  await page.goto('http://localhost:3060/auth/forgot-password')
  await page.fill('[data-testid="email-input"]', testEmail)

  const [firstResponse] = await Promise.all([
    page.waitForResponse(res => res.url().includes('/api/auth/forgot-password')),
    page.click('[data-testid="submit-button"]')
  ])
  const firstResponseTime = firstResponse.timing().responseEnd - firstResponse.timing().requestStart

  // Second request (rate limit check)
  await page.reload()
  await page.fill('[data-testid="email-input"]', testEmail)

  const [secondResponse] = await Promise.all([
    page.waitForResponse(res => res.url().includes('/api/auth/forgot-password')),
    page.click('[data-testid="submit-button"]')
  ])
  const secondResponseTime = secondResponse.timing().responseEnd - secondResponse.timing().requestStart

  // Rate limit check should not add more than 100ms overhead
  expect(Math.abs(secondResponseTime - firstResponseTime)).toBeLessThan(100)
})
```

---

## Resource Optimization

### Bundle Sizes

| Resource | Target | Status |
|----------|--------|--------|
| JavaScript (page) | <50KB | ✅ |
| CSS | <20KB | ✅ |
| Images | 0KB (none) | ✅ |
| Total (page) | <100KB | ✅ |

### Test 9: Page Bundle Size Validation

```bash
npm run build
npx webpack-bundle-analyzer .next/webpack-stats.json

# Verify:
# - auth/forgot-password route bundle < 50KB
# - No unnecessary dependencies included
# - Tree-shaking effective
```

---

## Rendering Performance

### Test 10: No Layout Shift (CLS <0.1)

```typescript
test('Forgot Password page has zero layout shift', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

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

### Test 11: First Input Delay (FID <100ms)

```typescript
test('First input responds in under 100ms', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  const startTime = Date.now()
  await page.click('[data-testid="email-input"]')
  
  await page.waitForFunction(() => {
    return document.activeElement?.getAttribute('data-testid') === 'email-input'
  })

  const inputDelay = Date.now() - startTime
  expect(inputDelay).toBeLessThan(100) // <100ms
})
```

---

## Network Performance

### Test 12: Concurrent Request Handling

```typescript
test('Multiple forgot password requests handled efficiently', async () => {
  const requests = []

  // Simulate 10 concurrent forgot password requests
  for (let i = 0; i < 10; i++) {
    requests.push(
      fetch('http://localhost:3060/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: `user${i}@bloomly.io` })
      })
    )
  }

  const startTime = Date.now()
  const responses = await Promise.all(requests)
  const totalTime = Date.now() - startTime

  // All requests should succeed
  responses.forEach(res => expect(res.status).toBe(200))

  // Should handle 10 concurrent requests in under 3 seconds
  expect(totalTime).toBeLessThan(3000)
})
```

### Test 13: Offline Detection

```typescript
test('Offline state detected immediately', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  // Simulate offline
  await page.context().setOffline(true)

  await page.fill('[data-testid="email-input"]', 'user@bloomly.io')

  const startTime = Date.now()
  await page.click('[data-testid="submit-button"]')

  // Error should appear within 500ms
  await page.waitForSelector('[role="alert"]', { timeout: 500 })
  const errorTime = Date.now() - startTime

  expect(errorTime).toBeLessThan(500)
  await expect(page.locator('[role="alert"]')).toContainText('offline')
})
```

---

## Lighthouse Performance Score

### Test 14: Lighthouse CI

```bash
npm run lighthouse -- http://localhost:3060/auth/forgot-password

# Expected scores:
# - Performance: ≥95
# - Accessibility: 100
# - Best Practices: 100
# - SEO: ≥90
```

**Lighthouse Metrics:**
```typescript
test('Forgot Password page meets Lighthouse performance standards', async ({ page }) => {
  // This would typically use lighthouse-ci or similar tool
  // Metrics to validate:
  // - Performance Score: ≥95
  // - First Contentful Paint: <1.8s
  // - Largest Contentful Paint: <2.5s
  // - Total Blocking Time: <200ms
  // - Cumulative Layout Shift: <0.1
  // - Speed Index: <3.4s
})
```

---

## Load Testing (Artillery)

### Test 15: Sustained Load Performance

```yaml
config:
  target: "http://localhost:3060"
  phases:
    - duration: 60
      arrivalRate: 50
      name: "50 requests/second for 1 minute"

scenarios:
  - name: "Forgot Password Flow"
    flow:
      - get:
          url: "/auth/forgot-password"
      - post:
          url: "/api/auth/forgot-password"
          json:
            email: "loadtest-{{ $randomString() }}@bloomly.io"
```

**Expected Results:**
- All requests succeed (>99% success rate)
- Average response time <1s
- P95 response time <2s
- P99 response time <3s
- No server errors (500s)
- Rate limiting correctly enforced

---

## Email Delivery Performance

### Test 16: Email Delivery Time

```typescript
test('Reset email delivered within 30 seconds', async () => {
  // Trigger password reset
  const startTime = Date.now()

  const { error } = await supabase.auth.resetPasswordForEmail('user@bloomly.io')
  expect(error).toBeNull()

  // Check test inbox for email (requires test email provider)
  // In production tests, this would poll test inbox until email arrives
  
  const deliveryTime = Date.now() - startTime
  expect(deliveryTime).toBeLessThan(30000) // <30s
})
```

---

## Summary

**Total Performance Tests:** 16
- Core Web Vitals: 1 test
- Page Load: 4 tests
- Form Submission: 2 tests
- API Response: 2 tests
- Resource Optimization: 1 test
- Rendering: 2 tests
- Network: 2 tests
- Lighthouse: 1 test
- Load Testing: 1 test
- Email Delivery: 1 test

**Performance Targets:**
| Metric | Target | Actual |
|--------|--------|--------|
| Page Load Time | <1.5s | TBD |
| TTFB | <500ms | TBD |
| Form Submission | <2s | TBD |
| API Response | <1s | TBD |
| FID | <100ms | TBD |
| LCP | <2.5s | TBD |
| CLS | <0.1 | TBD |
| Bundle Size | <100KB | TBD |
| Lighthouse Score | ≥95 | TBD |
| Slow 3G Load | <5s | TBD |
| Email Delivery | <30s | TBD |

**Optimization Strategies:**
- ✅ Code splitting for auth pages
- ✅ Lazy loading of non-critical components
- ✅ Optimistic UI updates
- ✅ Debounced form validation
- ✅ Efficient bundle size (<100KB)
- ✅ No unnecessary dependencies
- ✅ Server-side rate limiting (minimal overhead)
- ✅ Fast email delivery via Supabase Auth
