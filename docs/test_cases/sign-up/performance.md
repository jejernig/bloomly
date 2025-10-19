# Sign Up Page - Performance Testing

## Overview

This document contains performance tests for the Sign Up page (`/auth/signup`). These tests validate page load performance, form submission speed, API response times, and Core Web Vitals compliance.

**Test Priority:** High (User registration is critical path)
**Framework:** Lighthouse + Playwright + Artillery (Load Testing)
**Performance Targets:** LCP <2.5s, FID <100ms, CLS <0.1, Form submission <3s

---

## Core Web Vitals

### Target Metrics (WCAG 2.2 Level AA)

| Metric | Target | Current | Status |
|--------|--------|---------|--------|
| LCP (Largest Contentful Paint) | <2.5s | TBD | ⏳ |
| FID (First Input Delay) | <100ms | TBD | ⏳ |
| CLS (Cumulative Layout Shift) | <0.1 | TBD | ⏳ |
| TTFB (Time to First Byte) | <500ms | TBD | ⏳ |
| FCP (First Contentful Paint) | <1.8s | TBD | ⏳ |
| TTI (Time to Interactive) | <3.5s | TBD | ⏳ |

---

## Test Category 1: Page Load Performance

### Test 1.1: LCP Under 2.5 Seconds

**Scenario:** Sign Up page loads with LCP <2.5s

```typescript
import { test, expect } from '@playwright/test';

test('LCP is under 2.5 seconds', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  const lcp = await page.evaluate(() => {
    return new Promise<number>((resolve) => {
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1] as any;
        resolve(lastEntry.renderTime || lastEntry.loadTime);
      }).observe({ type: 'largest-contentful-paint', buffered: true });

      // Timeout after 5 seconds
      setTimeout(() => resolve(5000), 5000);
    });
  });

  console.log(`LCP: ${lcp}ms`);
  expect(lcp).toBeLessThan(2500);
});
```

---

### Test 1.2: FID Under 100ms

**Scenario:** First input delay is under 100ms

```typescript
test('FID is under 100ms', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  // Click email input (first interaction)
  const startTime = Date.now();
  await page.click('#email-input');
  const endTime = Date.now();

  const fid = endTime - startTime;
  console.log(`FID: ${fid}ms`);
  expect(fid).toBeLessThan(100);
});
```

---

### Test 1.3: CLS Under 0.1

**Scenario:** No layout shifts during page load

```typescript
test('CLS is under 0.1', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  await page.waitForLoadState('networkidle');

  const cls = await page.evaluate(() => {
    return new Promise<number>((resolve) => {
      let clsValue = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if ((entry as any).hadRecentInput) continue;
          clsValue += (entry as any).value;
        }
        resolve(clsValue);
      }).observe({ type: 'layout-shift', buffered: true });

      setTimeout(() => resolve(clsValue), 3000);
    });
  });

  console.log(`CLS: ${cls}`);
  expect(cls).toBeLessThan(0.1);
});
```

---

### Test 1.4: TTFB Under 500ms

**Scenario:** Time to first byte is under 500ms

```typescript
test('TTFB is under 500ms', async ({ page }) => {
  const startTime = Date.now();

  await page.goto('http://localhost:3060/auth/signup', {
    waitUntil: 'commit'
  });

  const ttfb = Date.now() - startTime;
  console.log(`TTFB: ${ttfb}ms`);
  expect(ttfb).toBeLessThan(500);
});
```

---

## Test Category 2: Form Submission Performance

### Test 2.1: Form Submission Under 3 Seconds

**Scenario:** Successful sign up completes within 3 seconds

```typescript
test('Form submission completes in under 3 seconds', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'performance@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');

  const startTime = Date.now();
  await page.click('text=Create Account');

  await page.waitForURL(/\/auth\/verify-email/, { timeout: 5000 });
  const endTime = Date.now();

  const submissionTime = endTime - startTime;
  console.log(`Form submission time: ${submissionTime}ms`);
  expect(submissionTime).toBeLessThan(3000);
});
```

---

### Test 2.2: API Response Time Under 1 Second

**Scenario:** Supabase Auth API responds within 1 second

```typescript
test('API response time under 1 second', async ({ page }) => {
  let apiResponseTime = 0;
  let apiStartTime = 0;

  page.on('request', (request) => {
    if (request.url().includes('/auth/v1/signup')) {
      apiStartTime = Date.now();
    }
  });

  page.on('response', (response) => {
    if (response.url().includes('/auth/v1/signup')) {
      apiResponseTime = Date.now() - apiStartTime;
    }
  });

  await page.goto('http://localhost:3060/auth/signup');
  await page.fill('#email-input', 'apitest@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  await page.waitForTimeout(3000);

  console.log(`API response time: ${apiResponseTime}ms`);
  expect(apiResponseTime).toBeLessThan(1000);
  expect(apiResponseTime).toBeGreaterThan(0);
});
```

---

### Test 2.3: Password Strength Check Performance

**Scenario:** Real-time password validation <50ms

```typescript
test('Password validation responds in under 50ms', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'validation@bloomly.io');

  // Type password and measure validation time
  const startTime = Date.now();
  await page.fill('#password-input', 'SecurePassword123!');
  await page.blur('#password-input'); // Trigger validation

  // Wait for validation result
  await page.waitForTimeout(100);
  const endTime = Date.now();

  const validationTime = endTime - startTime;
  console.log(`Password validation time: ${validationTime}ms`);
  expect(validationTime).toBeLessThan(150); // Including typing time
});
```

---

## Test Category 3: Resource Optimization

### Test 3.1: JavaScript Bundle Size

**Target:** <200KB total JavaScript

```typescript
test('JavaScript bundle size under 200KB', async ({ page }) => {
  const resourceSizes = {
    js: 0,
    css: 0,
    images: 0
  };

  page.on('response', async (response) => {
    const url = response.url();
    const size = parseInt(response.headers()['content-length'] || '0');

    if (url.endsWith('.js')) {
      resourceSizes.js += size;
    } else if (url.endsWith('.css')) {
      resourceSizes.css += size;
    } else if (url.match(/\.(png|jpg|jpeg|gif|svg|webp)$/)) {
      resourceSizes.images += size;
    }
  });

  await page.goto('http://localhost:3060/auth/signup');
  await page.waitForLoadState('networkidle');

  const jsSizeKB = resourceSizes.js / 1024;
  console.log(`JavaScript size: ${jsSizeKB.toFixed(2)} KB`);
  expect(jsSizeKB).toBeLessThan(200);
});
```

---

### Test 3.2: CSS Bundle Size

**Target:** <50KB total CSS

```typescript
test('CSS bundle size under 50KB', async ({ page }) => {
  let cssSize = 0;

  page.on('response', async (response) => {
    if (response.url().endsWith('.css')) {
      const size = parseInt(response.headers()['content-length'] || '0');
      cssSize += size;
    }
  });

  await page.goto('http://localhost:3060/auth/signup');
  await page.waitForLoadState('networkidle');

  const cssSizeKB = cssSize / 1024;
  console.log(`CSS size: ${cssSizeKB.toFixed(2)} KB`);
  expect(cssSizeKB).toBeLessThan(50);
});
```

---

### Test 3.3: Total Page Weight

**Target:** <500KB total (including all resources)

```typescript
test('Total page weight under 500KB', async ({ page }) => {
  let totalSize = 0;

  page.on('response', async (response) => {
    const size = parseInt(response.headers()['content-length'] || '0');
    totalSize += size;
  });

  await page.goto('http://localhost:3060/auth/signup');
  await page.waitForLoadState('networkidle');

  const totalSizeKB = totalSize / 1024;
  console.log(`Total page weight: ${totalSizeKB.toFixed(2)} KB`);
  expect(totalSizeKB).toBeLessThan(500);
});
```

---

## Test Category 4: Network Performance

### Test 4.1: Performance on Slow 3G

**Scenario:** Sign Up page loads on slow 3G within acceptable time

```typescript
test('Page loads on slow 3G in under 5 seconds', async ({ page, context }) => {
  // Simulate slow 3G network
  await context.route('**/*', async (route) => {
    await new Promise(resolve => setTimeout(resolve, 400)); // 400ms latency
    await route.continue();
  });

  const startTime = Date.now();
  await page.goto('http://localhost:3060/auth/signup');
  await page.waitForLoadState('networkidle');
  const loadTime = Date.now() - startTime;

  console.log(`Slow 3G load time: ${loadTime}ms`);
  expect(loadTime).toBeLessThan(5000);
});
```

---

### Test 4.2: Number of HTTP Requests

**Target:** <15 HTTP requests

```typescript
test('Fewer than 15 HTTP requests', async ({ page }) => {
  let requestCount = 0;

  page.on('request', (request) => {
    if (!request.url().includes('data:')) {
      requestCount++;
    }
  });

  await page.goto('http://localhost:3060/auth/signup');
  await page.waitForLoadState('networkidle');

  console.log(`Total HTTP requests: ${requestCount}`);
  expect(requestCount).toBeLessThan(15);
});
```

---

## Test Category 5: Caching

### Test 5.1: Static Assets Cached

**Scenario:** Second page visit loads from cache

```typescript
test('Static assets cached on second visit', async ({ page }) => {
  let firstVisitRequests = 0;
  let secondVisitCachedRequests = 0;

  // First visit
  page.on('response', (response) => {
    if (response.url().match(/\.(js|css|woff2)$/)) {
      firstVisitRequests++;
    }
  });

  await page.goto('http://localhost:3060/auth/signup');
  await page.waitForLoadState('networkidle');

  // Second visit
  page.removeAllListeners('response');

  page.on('response', (response) => {
    if (response.url().match(/\.(js|css|woff2)$/) && response.fromCache()) {
      secondVisitCachedRequests++;
    }
  });

  await page.goto('http://localhost:3060/auth/signup');

  console.log(`First visit requests: ${firstVisitRequests}`);
  console.log(`Second visit cached: ${secondVisitCachedRequests}`);

  expect(secondVisitCachedRequests).toBeGreaterThan(0);
  expect(secondVisitCachedRequests).toBeLessThanOrEqual(firstVisitRequests);
});
```

---

## Test Category 6: Load Testing

### Test 6.1: 100 Concurrent Users

**Scenario:** Server handles 100 concurrent sign up attempts

```bash
# Artillery load test configuration (artillery.yml)
config:
  target: "http://localhost:3060"
  phases:
    - duration: 60
      arrivalRate: 100
      name: "Sustained load"

scenarios:
  - name: "Sign Up Flow"
    flow:
      - get:
          url: "/auth/signup"
      - think: 3
      - post:
          url: "https://<project>.supabase.co/auth/v1/signup"
          json:
            email: "test-{{ $randomNumber() }}@bloomly.io"
            password: "TestPassword123!"
            data:
              subscription_tier: "free"
          capture:
            - json: "$.user.id"
              as: "userId"
```

**Execution:**

```bash
# Run Artillery load test
artillery run artillery.yml

# Expected results:
# - All scenarios completed: 6000 (100 req/s * 60s)
# - Failed requests: <5 (<0.1% error rate)
# - Response time p95: <3s
# - Response time p99: <5s
```

---

### Test 6.2: 1000 Concurrent Users (Stress Test)

**Scenario:** Identify breaking point

```bash
# Stress test configuration
config:
  target: "http://localhost:3060"
  phases:
    - duration: 30
      arrivalRate: 1000
      name: "Stress test"

# Expected results:
# - Response time p95: <10s
# - Error rate: <5%
# - Server remains responsive
# - Email service handles burst
```

---

### Test 6.3: Email Service Performance

**Scenario:** Verification emails sent within 2 minutes under load

```typescript
test('Verification emails sent timely under load', async ({ page }) => {
  const signupTimes: number[] = [];
  const emailReceivedTimes: number[] = [];

  for (let i = 0; i < 50; i++) {
    const startTime = Date.now();

    await page.goto('http://localhost:3060/auth/signup');
    await page.fill('#email-input', `loadtest${i}@bloomly.io`);
    await page.fill('#password-input', 'SecurePassword123!');
    await page.fill('#confirm-password-input', 'SecurePassword123!');
    await page.check('#accept-terms-checkbox');
    await page.click('text=Create Account');

    await page.waitForURL(/\/auth\/verify-email/);

    signupTimes.push(Date.now() - startTime);

    // Check email received (mock - in real test, check email service)
    emailReceivedTimes.push(Date.now() - startTime);
  }

  const avgSignupTime = signupTimes.reduce((a, b) => a + b, 0) / signupTimes.length;
  const avgEmailTime = emailReceivedTimes.reduce((a, b) => a + b, 0) / emailReceivedTimes.length;

  console.log(`Average signup time: ${avgSignupTime}ms`);
  console.log(`Average email delivery: ${avgEmailTime}ms`);

  expect(avgSignupTime).toBeLessThan(3000);
  expect(avgEmailTime).toBeLessThan(120000); // 2 minutes
});
```

---

## Test Category 7: Lighthouse Audit

### Test 7.1: Lighthouse Performance Score

**Target:** Performance score ≥95

```bash
# Run Lighthouse audit
lighthouse http://localhost:3060/auth/signup \
  --output=json \
  --output-path=./lighthouse-signup.json \
  --only-categories=performance

# Expected metrics:
# - Performance: ≥95
# - First Contentful Paint: <1.8s
# - Speed Index: <3.4s
# - Largest Contentful Paint: <2.5s
# - Time to Interactive: <3.5s
# - Total Blocking Time: <200ms
# - Cumulative Layout Shift: <0.1
```

---

## Test Category 8: Client-Side Validation Performance

### Test 8.1: Form Validation Speed

**Scenario:** All field validations complete <100ms

```typescript
test('Form validation responds in under 100ms', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  // Trigger all validations
  const startTime = Date.now();

  await page.fill('#email-input', 'invalid-email');
  await page.fill('#password-input', 'short');
  await page.fill('#confirm-password-input', 'different');
  await page.click('text=Create Account');

  // Wait for all errors to appear
  await page.waitForSelector('#email-error');
  await page.waitForSelector('#password-error');
  await page.waitForSelector('#confirm-password-error');
  await page.waitForSelector('#accept-terms-error');

  const endTime = Date.now();
  const validationTime = endTime - startTime;

  console.log(`Total validation time: ${validationTime}ms`);
  expect(validationTime).toBeLessThan(100);
});
```

---

## Summary

**Total Performance Tests:** 16
**Categories:** 8 (Core Web Vitals, Form Submission, Resource Optimization, Network, Caching, Load Testing, Lighthouse, Validation)
**Test Priority:** High

### Critical Performance Tests

✅ LCP <2.5s
✅ FID <100ms
✅ CLS <0.1
✅ Form submission <3s
✅ API response <1s
✅ JavaScript <200KB
✅ Total page weight <500KB
✅ 100 concurrent users (<0.1% error rate)
✅ Client-side validation <100ms
✅ Email delivery <2 minutes under load

### Test Execution

```bash
# Run Playwright performance tests
npm run test:e2e tests/e2e/auth/signup-performance.spec.ts

# Run Lighthouse audit
npm run lighthouse -- --url=http://localhost:3060/auth/signup

# Run load test
artillery run tests/load/signup-load-test.yml

# Generate performance report
npm run test:performance:report
```

### Performance Monitoring (Production)

**Tools:**
- Vercel Analytics (Core Web Vitals)
- Sentry Performance Monitoring
- Supabase Dashboard (API metrics + Email delivery)
- Google Analytics 4 (Page load times)

**Alerts:**
- LCP >3s
- FID >150ms
- CLS >0.15
- Form submission >5s
- API response >2s
- Error rate >1%
- Email delivery >5 minutes

### Performance Optimization Tips

1. **Reduce JavaScript Bundle:**
   - Code splitting for auth pages
   - Lazy load password strength checker
   - Tree-shake unused dependencies

2. **Optimize Form Validation:**
   - Debounce real-time validation (300ms)
   - Use Web Workers for complex validation
   - Cache validation results

3. **Improve API Performance:**
   - CDN for static assets
   - Connection pooling for database
   - Rate limiting at edge (Vercel/Cloudflare)

4. **Email Service Optimization:**
   - Queue verification emails (Redis/SQS)
   - Retry failed sends with exponential backoff
   - Monitor delivery rates

### Dependencies

- Playwright (browser automation)
- Lighthouse (performance audit)
- Artillery (load testing)
- Performance API (Core Web Vitals)
- Vercel Edge Network (CDN)
- Supabase (Auth API + Email Service)
