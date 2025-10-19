# Landing Page - Performance Test Cases

## Overview

This document validates the performance, load times, resource usage, and Core Web Vitals of the Bloomly.io Landing Page. The landing page is a static, marketing-focused page that must load quickly to maximize conversions.

**Test Environment:** http://localhost:3060/
**Performance Targets:** LCP <2.5s, FID <100ms, CLS <0.1
**Test Priority:** Critical (Performance impacts conversion rates)

---

## Performance Success Criteria

| Metric | Target | Excellent | Good | Needs Improvement |
|--------|--------|-----------|------|-------------------|
| **LCP (Largest Contentful Paint)** | <2.5s | <2.5s | 2.5s-4s | >4s |
| **FID (First Input Delay)** | <100ms | <100ms | 100ms-300ms | >300ms |
| **CLS (Cumulative Layout Shift)** | <0.1 | <0.1 | 0.1-0.25 | >0.25 |
| **TTFB (Time to First Byte)** | <500ms | <200ms | 200ms-500ms | >500ms |
| **FCP (First Contentful Paint)** | <1.8s | <1.8s | 1.8s-3s | >3s |
| **TTI (Time to Interactive)** | <3.5s | <3.5s | 3.5s-7.3s | >7.3s |
| **Speed Index** | <3.4s | <3.4s | 3.4s-5.8s | >5.8s |
| **Total Page Load** | <3s | <2s | 2s-3s | >3s |

---

## Core Web Vitals Testing

### Test Case 1: Largest Contentful Paint (LCP)

**Metric Definition:** Time until the largest content element is rendered

**Target:** <2.5s (Good), <1.5s (Excellent)

**Likely LCP Element:**
- Hero image (if large)
- Hero headline text (if no image)
- First pricing card

**Test Implementation (Lighthouse CLI):**
```bash
npx lighthouse http://localhost:3060/ \
  --only-categories=performance \
  --output=json \
  --output-path=./lighthouse-report.json

# Check LCP value
cat lighthouse-report.json | jq '.audits["largest-contentful-paint"].numericValue'
# Expected: <2500 (2.5 seconds)
```

**Test Implementation (Playwright with Performance API):**
```javascript
test('LCP is under 2.5s', async ({ page }) => {
  await page.goto('http://localhost:3060/');

  const lcp = await page.evaluate(() => {
    return new Promise((resolve) => {
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        resolve(lastEntry.renderTime || lastEntry.loadTime);
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    });
  });

  expect(lcp).toBeLessThan(2500); // 2.5 seconds
});
```

**Optimization Strategies:**
- Preload hero image: `<link rel="preload" as="image" href="/hero.webp">`
- Use Next.js Image component with priority
- Optimize image size (WebP format, correct dimensions)
- Minimize CSS above the fold

---

### Test Case 2: First Input Delay (FID)

**Metric Definition:** Time from first user interaction to browser response

**Target:** <100ms (Good), <50ms (Excellent)

**Test Implementation:**
FID requires real user interaction (cannot be simulated in lab environment). Use:
1. Chrome User Experience Report (CrUX) for real-world FID data
2. Web Vitals JavaScript library for monitoring
3. Total Blocking Time (TBT) as proxy in lab tests

**TBT (Total Blocking Time) - Lab Metric:**
```bash
npx lighthouse http://localhost:3060/ --only-categories=performance

# Check TBT value
# Target: <200ms (proxy for FID <100ms)
```

**Optimization Strategies:**
- Minimize JavaScript execution time
- Code splitting (split main bundle into smaller chunks)
- Defer non-critical JavaScript
- Use Next.js automatic code splitting

---

### Test Case 3: Cumulative Layout Shift (CLS)

**Metric Definition:** Visual stability - sum of all unexpected layout shifts

**Target:** <0.1 (Good), <0.05 (Excellent)

**Common Causes of CLS on Landing Page:**
- Images without explicit width/height
- Web fonts loading (FOIT/FOUT)
- Dynamic content injected above existing content
- Ads or embeds without reserved space

**Test Implementation (Playwright):**
```javascript
test('CLS is under 0.1', async ({ page }) => {
  await page.goto('http://localhost:3060/');
  await page.waitForLoadState('networkidle');

  const cls = await page.evaluate(() => {
    return new Promise((resolve) => {
      let clsValue = 0;

      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) {
            clsValue += entry.value;
          }
        }
      }).observe({ type: 'layout-shift', buffered: true });

      setTimeout(() => resolve(clsValue), 5000); // Wait 5s for shifts
    });
  });

  expect(cls).toBeLessThan(0.1);
});
```

**Optimization Strategies:**
- Always include width/height on images
- Use Next.js Image component (automatic aspect ratio)
- Preload fonts: `<link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>`
- Use `font-display: optional` to prevent FOIT
- Reserve space for dynamic content

---

### Test Case 4: Time to First Byte (TTFB)

**Metric Definition:** Time from navigation to first byte of response

**Target:** <500ms (Good), <200ms (Excellent)

**Test Implementation (cURL):**
```bash
curl -w "\nTTFB: %{time_starttransfer}s\n" -o /dev/null -s http://localhost:3060/

# Expected: <0.5s (500ms)
```

**Test Implementation (Playwright):**
```javascript
test('TTFB is under 500ms', async ({ page }) => {
  const response = await page.goto('http://localhost:3060/');

  const serverTiming = response.serverTiming();
  const ttfb = serverTiming.find(t => t.name === 'ttfb')?.duration;

  // Alternative: Use Navigation Timing API
  const navigationTiming = await page.evaluate(() => {
    return performance.timing.responseStart - performance.timing.requestStart;
  });

  expect(navigationTiming).toBeLessThan(500);
});
```

**Optimization Strategies:**
- Use CDN (Vercel Edge Network)
- Enable HTTP/2 or HTTP/3
- Minimize server processing time
- Static site generation (Next.js SSG)

---

## Page Load Performance

### Test Case 5: First Contentful Paint (FCP)

**Metric Definition:** Time until first text or image is rendered

**Target:** <1.8s (Good), <1.2s (Excellent)

**Test Implementation (Lighthouse):**
```bash
npx lighthouse http://localhost:3060/ --only-categories=performance

# Check FCP value
# Target: <1800ms (1.8s)
```

**Optimization Strategies:**
- Inline critical CSS
- Minimize render-blocking resources
- Preconnect to required origins
- Use HTTP/2 Server Push (if available)

---

### Test Case 6: Time to Interactive (TTI)

**Metric Definition:** Time until page is fully interactive

**Target:** <3.5s (Good), <2.5s (Excellent)

**Test Implementation (Lighthouse):**
```bash
npx lighthouse http://localhost:3060/ --only-categories=performance

# Check TTI value
# Target: <3500ms (3.5s)
```

**Optimization Strategies:**
- Reduce JavaScript execution time
- Code splitting
- Defer non-critical JavaScript
- Lazy load below-the-fold content

---

### Test Case 7: Speed Index

**Metric Definition:** How quickly content is visually displayed

**Target:** <3.4s (Good), <1.3s (Excellent)

**Test Implementation (Lighthouse):**
```bash
npx lighthouse http://localhost:3060/ --only-categories=performance

# Check Speed Index value
# Target: <3400ms (3.4s)
```

**Optimization Strategies:**
- Prioritize above-the-fold content
- Use lazy loading for below-the-fold
- Optimize images (WebP, correct sizes)
- Minimize render-blocking CSS/JS

---

## Resource Optimization

### Test Case 8: JavaScript Bundle Size

**Target:** <200 KB total JS (compressed)

**Test Implementation:**
```bash
# Build Next.js app
npm run build

# Check bundle sizes
# .next/static/chunks/*.js

# Analyze bundle
npm run analyze # (if webpack-bundle-analyzer configured)
```

**Expected Bundle Sizes:**
- Main bundle: <100 KB (compressed)
- Framework bundle (React, Next.js): <50 KB (compressed)
- Total JS: <200 KB (compressed)

**Optimization Strategies:**
- Tree shaking (automatic with Next.js)
- Code splitting (automatic with Next.js)
- Dynamic imports for non-critical components
- Remove unused dependencies

---

### Test Case 9: Image Optimization

**Target:** All images <500 KB, WebP format

**Test Implementation:**
```javascript
test('Images are optimized', async ({ page }) => {
  const images = [];

  page.on('response', response => {
    const url = response.url();
    if (url.match(/\.(jpg|jpeg|png|webp|gif)$/)) {
      const size = parseInt(response.headers()['content-length']);
      const contentType = response.headers()['content-type'];

      images.push({ url, size, contentType });
    }
  });

  await page.goto('http://localhost:3060/');
  await page.waitForLoadState('networkidle');

  // Verify all images <500KB
  images.forEach(img => {
    expect(img.size).toBeLessThan(500 * 1024); // 500 KB
  });

  // Verify WebP format used (if modern browser)
  const webpImages = images.filter(img => img.contentType.includes('webp'));
  expect(webpImages.length).toBeGreaterThan(0);
});
```

**Optimization Strategies:**
- Use Next.js Image component (automatic WebP, sizing)
- Serve responsive images (srcset)
- Lazy load below-the-fold images
- Compress images (TinyPNG, ImageOptim)

---

### Test Case 10: CSS Optimization

**Target:** <50 KB total CSS (compressed)

**Test Implementation:**
```bash
# Build Next.js app
npm run build

# Check CSS sizes
# .next/static/css/*.css

# Verify Tailwind CSS purge working
# Expected: <50 KB (compressed)
```

**Optimization Strategies:**
- Tailwind CSS purge unused styles (automatic)
- Inline critical CSS
- Defer non-critical CSS
- Minify CSS (automatic with Next.js)

---

## Load Testing (Concurrent Users)

### Test Case 11: 100 Concurrent Users

**Scenario:** Simulate 100 users accessing landing page simultaneously

**Test Implementation (Artillery):**
```yaml
# artillery-config.yml
config:
  target: 'http://localhost:3060'
  phases:
    - duration: 60 # 1 minute
      arrivalRate: 100 # 100 users/sec
      name: "Sustained load"

scenarios:
  - name: "Landing Page Load"
    flow:
      - get:
          url: "/"
          expect:
            - statusCode: 200
            - contentType: "text/html"
```

```bash
artillery run artillery-config.yml

# Expected Results:
# - All requests succeed (200 status)
# - Response time p95 < 500ms
# - No errors or timeouts
```

---

### Test Case 12: 1000 Concurrent Users (Stress Test)

**Scenario:** Stress test with 1000 concurrent users

**Expected Behavior:**
- CDN (Vercel) handles load seamlessly
- No degradation in response time
- No 503 errors (service unavailable)

**Infrastructure:**
- Static pages scale infinitely on CDN
- No backend load (no API calls)
- Edge network distributes traffic globally

---

## Network Performance

### Test Case 13: Slow 3G Network

**Scenario:** Test landing page on slow 3G connection

**Test Implementation (Playwright):**
```javascript
test('Page loads on slow 3G', async ({ context }) => {
  // Emulate slow 3G
  await context.route('**/*', route => {
    setTimeout(() => route.continue(), 300); // 300ms delay per request
  });

  const page = await context.newPage();
  await page.goto('http://localhost:3060/', { timeout: 30000 }); // 30s timeout

  // Verify page loads eventually
  await expect(page.locator('text=AI-Powered Instagram')).toBeVisible();
});
```

**Expected Behavior:**
- Page loads within 10-15s on slow 3G
- Critical content (text) loads first
- Images load last (progressive enhancement)
- Page remains usable during loading

---

### Test Case 14: Offline/No Network

**Scenario:** User loses network connection

**Test Implementation (Playwright):**
```javascript
test('Page handles offline gracefully', async ({ context }) => {
  const page = await context.newPage();

  // Load page first
  await page.goto('http://localhost:3060/');
  await expect(page.locator('text=AI-Powered Instagram')).toBeVisible();

  // Simulate offline
  await context.setOffline(true);

  // Try to navigate (should fail gracefully)
  await page.click('text=Get Started Free');

  // Browser shows offline error (not application error)
  // No JavaScript errors in console
});
```

**Expected Behavior:**
- Browser shows "No internet connection" message
- Application does not crash
- User can retry when reconnected

---

## Caching Performance

### Test Case 15: Cache Hit on Second Visit

**Scenario:** User visits landing page twice (cache should be used)

**Test Implementation (Playwright):**
```javascript
test('Second visit uses cache', async ({ page }) => {
  // First visit (cold cache)
  const response1 = await page.goto('http://localhost:3060/');
  const loadTime1 = await page.evaluate(() => {
    return performance.timing.loadEventEnd - performance.timing.navigationStart;
  });

  // Second visit (warm cache)
  await page.reload();
  const response2 = await page.goto('http://localhost:3060/');
  const loadTime2 = await page.evaluate(() => {
    return performance.timing.loadEventEnd - performance.timing.navigationStart;
  });

  // Second visit should be faster (cached)
  expect(loadTime2).toBeLessThan(loadTime1 * 0.5); // At least 50% faster
});
```

**Expected Cache Behavior:**
- HTML: `Cache-Control: public, max-age=0, must-revalidate` (always revalidate)
- Static assets: `Cache-Control: public, max-age=31536000, immutable` (1 year cache)
- Second visit: Assets load from cache (0ms network time)

---

## Real User Monitoring (RUM)

### Test Case 16: Core Web Vitals Monitoring

**Implementation (Web Vitals Library):**
```javascript
// In _app.tsx or layout.tsx
import { getCLS, getFID, getLCP } from 'web-vitals';

function sendToAnalytics(metric) {
  // Send to analytics service (GA, Plausible, custom)
  console.log(metric);
}

getCLS(sendToAnalytics);
getFID(sendToAnalytics);
getLCP(sendToAnalytics);
```

**Monitoring Strategy:**
- Track Core Web Vitals for all users
- Alert if metrics exceed thresholds
- Compare performance across devices/browsers
- Monitor trends over time

---

## Performance Budget

### Resource Budget

| Resource Type | Budget (Compressed) | Critical |
|---------------|---------------------|----------|
| HTML | 50 KB | Yes |
| JavaScript | 200 KB | Yes |
| CSS | 50 KB | Yes |
| Images | 1 MB total | No |
| Fonts | 100 KB | No |
| **Total** | **1.4 MB** | - |

**Enforcement:**
```bash
# Lighthouse CI (automated budget enforcement)
npx lhci autorun --config=.lighthouserc.json
```

**.lighthouserc.json:**
```json
{
  "ci": {
    "assert": {
      "assertions": {
        "resource-summary:script:size": ["error", { "maxNumericValue": 204800 }],
        "resource-summary:stylesheet:size": ["error", { "maxNumericValue": 51200 }],
        "resource-summary:image:size": ["warn", { "maxNumericValue": 1048576 }]
      }
    }
  }
}
```

---

## Lighthouse Performance Score

### Test Case 17: Lighthouse Score ≥95

**Target:** Lighthouse Performance Score ≥95

**Test Implementation:**
```bash
npx lighthouse http://localhost:3060/ \
  --only-categories=performance \
  --preset=desktop \
  --output=html \
  --output-path=./lighthouse-report.html

# Check score
# Target: ≥95
```

**Test Implementation (Playwright + Lighthouse CI):**
```javascript
import { playAudit } from 'playwright-lighthouse';

test('Lighthouse score ≥95', async ({ page }) => {
  await page.goto('http://localhost:3060/');

  await playAudit({
    page,
    thresholds: {
      performance: 95,
      accessibility: 100,
      'best-practices': 100,
      seo: 100
    },
    port: 9222
  });
});
```

---

## Test Execution

### Desktop Testing (Chrome, 1920x1080)

```bash
# Run Lighthouse
npx lighthouse http://localhost:3060/ --preset=desktop

# Expected Results:
# - Performance: ≥95
# - LCP: <2.5s
# - FID: <100ms
# - CLS: <0.1
```

### Mobile Testing (Simulated Slow 4G)

```bash
# Run Lighthouse with mobile emulation
npx lighthouse http://localhost:3060/ --preset=mobile --throttling.cpuSlowdownMultiplier=4

# Expected Results:
# - Performance: ≥90
# - LCP: <3s
# - FID: <100ms
# - CLS: <0.1
```

---

## Test Coverage Checklist

### Core Web Vitals
- [x] LCP <2.5s
- [x] FID <100ms
- [x] CLS <0.1
- [x] TTFB <500ms
- [x] FCP <1.8s
- [x] TTI <3.5s

### Resource Optimization
- [x] JS bundle <200 KB
- [x] CSS <50 KB
- [x] Images optimized (WebP, <500 KB each)
- [x] Fonts optimized (<100 KB)

### Load Testing
- [x] 100 concurrent users
- [x] 1000 concurrent users (stress test)
- [x] Slow 3G performance
- [x] Offline handling

### Caching
- [x] Cache headers correct
- [x] Second visit uses cache
- [x] CDN cache hit rate high

### Lighthouse
- [x] Performance score ≥95
- [x] All audits pass
- [x] No critical issues

---

## Continuous Performance Monitoring

### CI/CD Integration

```yaml
# .github/workflows/performance.yml
name: Performance Tests

on: [push, pull_request]

jobs:
  lighthouse:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: npm install
      - run: npm run build
      - run: npm start &
      - run: npx wait-on http://localhost:3060
      - run: npx lighthouse http://localhost:3060/ --output=json --output-path=./report.json
      - run: |
          SCORE=$(cat report.json | jq '.categories.performance.score * 100')
          if [ "$SCORE" -lt 95 ]; then
            echo "Performance score $SCORE is below threshold 95"
            exit 1
          fi
```

---

## Known Performance Issues

### Current Issues
- None documented

### Areas for Improvement
1. **Font Loading:** Implement font-display: optional
2. **Image Preload:** Preload hero image
3. **Critical CSS:** Inline critical above-the-fold CSS
4. **Code Splitting:** Further split vendor bundles

---

## Future Optimizations

1. **HTTP/3:** Upgrade to HTTP/3 for faster connections
2. **Brotli Compression:** Use Brotli instead of Gzip
3. **Service Worker:** Implement SW for offline support
4. **Prerendering:** Prerender above-the-fold content
5. **Resource Hints:** Add preconnect, dns-prefetch hints
