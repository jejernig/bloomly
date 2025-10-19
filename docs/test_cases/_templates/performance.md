# Performance Testing: [FEATURE_NAME]

**Purpose**: Validate performance, load times, resource usage, and optimization metrics for [FEATURE_NAME]

---

## 📋 Instructions for Using This Template

This template is designed to be **portable across any project**. Replace all placeholders in `[BRACKETS]` with your project-specific values:

### Performance Placeholders

- `[FEATURE_NAME]` - Name of the feature being tested (e.g., "Dashboard", "Search", "Checkout")
- `[/feature-route]` - URL route to the feature (e.g., "/dashboard", "/search", "/checkout")
- `[API_ENDPOINT]` - Backend API endpoint (e.g., "/api/v1/products")
- `[TARGET_LOAD_TIME]` - Expected page load time (e.g., "2 seconds", "3000ms")
- `[TARGET_API_TIME]` - Expected API response time (e.g., "500ms", "1 second")
- `[MAX_BUNDLE_SIZE]` - Maximum JavaScript bundle size (e.g., "500KB", "1MB")
- `[CONCURRENT_USERS]` - Number of concurrent users for load testing (e.g., "100", "1000")

### Example Transformation

**Template Version**:

```markdown
| Metric            | Target               | Current | Status |
| ----------------- | -------------------- | ------- | ------ |
| Initial page load | < [TARGET_LOAD_TIME] | [TBD]   | ⏳     |
```

**Your Implementation** (E-commerce Product Page):

```markdown
| Metric            | Target | Current | Status |
| ----------------- | ------ | ------- | ------ |
| Initial page load | < 2s   | 1.8s    | ✅     |
```

**Your Implementation** (SaaS Dashboard):

```markdown
| Metric            | Target | Current | Status |
| ----------------- | ------ | ------- | ------ |
| Initial page load | < 3s   | 2.5s    | ✅     |
```

---

## Performance Success Criteria

### Page Load Performance

- ✅ Initial page load completes within [TARGET_LOAD_TIME]
- ✅ Time to First Byte (TTFB) < 500ms
- ✅ First Contentful Paint (FCP) < 1.5s
- ✅ Largest Contentful Paint (LCP) < 2.5s
- ✅ Time to Interactive (TTI) < 3.5s
- ✅ Cumulative Layout Shift (CLS) < 0.1

### API Performance

- ✅ API response times < [TARGET_API_TIME]
- ✅ No API requests timeout
- ✅ Successful retry handling for failed requests
- ✅ Efficient caching strategy implemented

### Resource Optimization

- ✅ JavaScript bundle size < [MAX_BUNDLE_SIZE]
- ✅ Images optimized and lazy-loaded
- ✅ CSS optimized and minified
- ✅ Network requests minimized and batched

### User Experience

- ✅ UI remains responsive during data loading
- ✅ Loading states visible for operations > 300ms
- ✅ Smooth animations (60fps)
- ✅ No janky scrolling or interactions

---

## Core Web Vitals Testing

### Largest Contentful Paint (LCP)

**Target**: < 2.5 seconds
**What It Measures**: Time until largest content element is rendered

**Test Scenarios**:

#### Scenario 1: Hero Image/Banner Load

**Given** user navigates to [/feature-route]
**When** page loads
**Then** largest content element renders within 2.5 seconds
**And** LCP element is properly prioritized

**Optimization Strategies**:

- Preload critical images
- Optimize image sizes and formats (WebP, AVIF)
- Use responsive images with srcset
- Implement CDN for static assets

#### Scenario 2: Above-the-Fold Content

**Given** user lands on [FEATURE_NAME] page
**When** page loads
**Then** all above-the-fold content renders within 2.5s
**And** no layout shifts occur during load

### First Input Delay (FID)

**Target**: < 100 milliseconds
**What It Measures**: Time from first user interaction to browser response

**Test Scenarios**:

#### Scenario 1: Button Click Responsiveness

**Given** page has fully loaded
**When** user clicks [primary action button]
**Then** browser responds within 100ms
**And** visual feedback is immediate

**Optimization Strategies**:

- Break up long JavaScript tasks
- Use web workers for heavy computation
- Defer non-critical JavaScript
- Implement code splitting

### Cumulative Layout Shift (CLS)

**Target**: < 0.1
**What It Measures**: Visual stability of page content

**Test Scenarios**:

#### Scenario 1: Dynamic Content Loading

**Given** user is viewing [FEATURE_NAME]
**When** dynamic content loads (images, ads, embeds)
**Then** no unexpected layout shifts occur
**And** CLS score remains below 0.1

**Optimization Strategies**:

- Reserve space for dynamic content (width/height attributes)
- Avoid inserting content above existing content
- Use CSS aspect-ratio for images
- Load fonts efficiently (font-display: swap)

---

## Page Load Performance Testing

### Initial Page Load

#### Cold Load (First Visit)

**Scenario**: User visits [FEATURE_NAME] for the first time (no cache)

**Performance Targets**:
| Metric | Target | Measurement Method |
|--------|--------|-------------------|
| TTFB (Time to First Byte) | < 500ms | Network timing API |
| FCP (First Contentful Paint) | < 1.5s | Chrome DevTools |
| LCP (Largest Contentful Paint) | < 2.5s | Chrome DevTools |
| TTI (Time to Interactive) | < 3.5s | Lighthouse |
| Total Load Time | < [TARGET_LOAD_TIME] | Performance API |

**Maestro Test Pattern**:

```yaml
- evalScript:
    label: Measure cold page load performance
    script: |
      const navigationEntry = performance.getEntriesByType('navigation')[0];
      const loadTime = navigationEntry.loadEventEnd - navigationEntry.fetchStart;

      if (loadTime > [TARGET_LOAD_TIME_MS]) {
        throw new Error(`Cold load time ${loadTime}ms exceeds target [TARGET_LOAD_TIME]`);
      }

      console.log(`Cold load time: ${loadTime}ms`);
```

#### Warm Load (Returning Visit)

**Scenario**: User returns to [FEATURE_NAME] (with cache)

**Performance Targets**:
| Metric | Target | Expected Improvement |
|--------|--------|---------------------|
| TTFB | < 200ms | 60% faster |
| FCP | < 1s | 33% faster |
| LCP | < 1.5s | 40% faster |
| Total Load Time | < [TARGET_LOAD_TIME/2] | 50% faster |

**Caching Strategy**:

- Service Worker for offline support
- Browser cache for static assets
- LocalStorage/SessionStorage for data
- API response caching where appropriate

---

## API Performance Testing

### Response Time Validation

#### Scenario 1: Primary Data Fetch

**Endpoint**: `[API_ENDPOINT]`
**Expected Response Time**: < [TARGET_API_TIME]

**Given** user loads [FEATURE_NAME]
**When** API request is made to fetch primary data
**Then** response returns within [TARGET_API_TIME]
**And** response status is 200 OK
**And** payload size is optimized

**Maestro Test Pattern**:

```yaml
- evalScript:
    label: Monitor API performance for [API_ENDPOINT]
    script: |
      const startTime = performance.now();

      const response = await fetch('[API_ENDPOINT]', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + localStorage.getItem('auth_token')
        }
      });

      const endTime = performance.now();
      const responseTime = endTime - startTime;

      if (responseTime > [TARGET_API_TIME_MS]) {
        throw new Error(`API response time ${responseTime}ms exceeds target [TARGET_API_TIME]`);
      }

      console.log(`[API_ENDPOINT] response time: ${responseTime}ms`);
```

#### Scenario 2: Multiple Concurrent API Requests

**Given** [FEATURE_NAME] requires data from multiple endpoints
**When** all API requests are initiated simultaneously
**Then** all requests complete within [TARGET_API_TIME * 1.5]
**And** no request fails due to rate limiting
**And** requests are properly batched/deduplicated

**Performance Optimization**:

- Implement request batching
- Use GraphQL for efficient data fetching
- Implement request deduplication
- Use parallel fetching with Promise.all()

### API Payload Size

#### Scenario: Response Size Validation

**Given** API request to [API_ENDPOINT]
**When** response is received
**Then** response payload size is reasonable
**And** only necessary data is included
**And** data is compressed (gzip/brotli)

**Payload Size Targets**:
| Endpoint Type | Target Size | Maximum Size |
|--------------|-------------|--------------|
| List/Collection | < 100KB | < 500KB |
| Single Item | < 20KB | < 50KB |
| Search Results | < 50KB | < 200KB |
| User Profile | < 10KB | < 25KB |

---

## Resource Optimization

### JavaScript Bundle Size

**Target**: Total bundle size < [MAX_BUNDLE_SIZE]

#### Bundle Analysis

**Metrics to Track**:
| Bundle | Target Size | Current Size | Status |
|--------|-------------|--------------|--------|
| Main bundle | < [MAX_BUNDLE_SIZE * 0.6] | [TBD] | ⏳ |
| Vendor bundle | < [MAX_BUNDLE_SIZE * 0.3] | [TBD] | ⏳ |
| [Feature] bundle | < [MAX_BUNDLE_SIZE * 0.1] | [TBD] | ⏳ |

**Code Splitting Strategy**:

- Route-based code splitting
- Component-level lazy loading
- Vendor bundle separation
- Dynamic imports for heavy features

#### Scenario: Bundle Size Validation

**Given** production build is created
**When** bundle analysis is run
**Then** total JavaScript size < [MAX_BUNDLE_SIZE]
**And** no individual bundle exceeds size threshold
**And** tree-shaking has removed unused code

**Test Command**:

```bash
# Run bundle analyzer
npm run build -- --analyze

# Check bundle sizes
du -sh dist/assets/*.js
```

### Image Optimization

#### Scenario 1: Image Format Optimization

**Given** images are used in [FEATURE_NAME]
**When** images are loaded
**Then** modern formats are used (WebP, AVIF)
**And** fallbacks exist for unsupported browsers
**And** images are properly sized for viewport

**Optimization Checklist**:

- [ ] Images served in next-gen formats (WebP, AVIF)
- [ ] Responsive images with srcset
- [ ] Images lazy-loaded below the fold
- [ ] Image dimensions specified (width/height)
- [ ] Placeholder or blur-up technique used

#### Scenario 2: Image Lazy Loading

**Given** page contains multiple images
**When** user scrolls through content
**Then** images load only when near viewport
**And** initial page load is not blocked by images
**And** loading="lazy" attribute is used

**Maestro Test Pattern**:

```yaml
- evalScript:
    label: Verify lazy loading implementation
    script: |
      const images = document.querySelectorAll('img[loading="lazy"]');
      const belowFoldImages = Array.from(images).filter(img => {
        const rect = img.getBoundingClientRect();
        return rect.top > window.innerHeight;
      });

      const notYetLoaded = belowFoldImages.filter(img => !img.complete);

      if (notYetLoaded.length === 0 && belowFoldImages.length > 0) {
        throw new Error('Lazy loading not working - all images loaded immediately');
      }

      console.log(`${notYetLoaded.length} images properly lazy-loaded`);
```

### CSS Optimization

**Target**: CSS bundle size < 100KB (minified + gzipped)

#### Scenario: CSS Performance

**Given** [FEATURE_NAME] page loads
**When** CSS is parsed and applied
**Then** critical CSS is inlined
**And** non-critical CSS is lazy-loaded
**And** unused CSS is removed (PurgeCSS)

**Optimization Strategies**:

- Critical CSS extraction and inlining
- Tailwind CSS purging configured
- CSS minification enabled
- Remove duplicate styles
- Use CSS containment where applicable

---

## Load Testing

### Concurrent User Simulation

#### Scenario 1: Normal Load

**Users**: [CONCURRENT_USERS * 0.2] concurrent users
**Duration**: 5 minutes
**Expected**:

- All requests complete successfully
- Average response time < [TARGET_API_TIME]
- No server errors (5xx)
- CPU usage < 70%
- Memory usage stable

#### Scenario 2: Peak Load

**Users**: [CONCURRENT_USERS] concurrent users
**Duration**: 5 minutes
**Expected**:

- 95% of requests complete successfully
- Average response time < [TARGET_API_TIME * 1.5]
- 5xx errors < 1%
- CPU usage < 90%
- Auto-scaling triggers if needed

#### Scenario 3: Stress Testing

**Users**: [CONCURRENT_USERS * 2] concurrent users
**Duration**: 2 minutes
**Expected**:

- System remains operational
- Graceful degradation under stress
- Rate limiting activates
- Error messages are user-friendly
- System recovers when load decreases

**Load Testing Tools**:

- k6 for API load testing
- Artillery for scenario-based testing
- Playwright for UI load testing
- Apache JMeter for complex scenarios

---

## Database Query Performance

### Query Optimization

#### Scenario 1: N+1 Query Detection

**Given** [FEATURE_NAME] loads list of items
**When** data is fetched from database
**Then** no N+1 query problems exist
**And** eager loading is used for associations
**And** total queries < [reasonable number based on data]

**Detection Strategy**:

```sql
-- Enable query logging
SET log_min_duration_statement = 0;

-- Monitor query counts during operation
-- Should see optimized queries, not N+1 pattern
```

#### Scenario 2: Slow Query Identification

**Given** [API_ENDPOINT] is called
**When** database queries execute
**Then** all queries complete within acceptable time
**And** no queries exceed 500ms
**And** proper indexes are in place

**Performance Targets**:
| Query Type | Target Time | Maximum Time |
|-----------|-------------|--------------|
| Simple SELECT | < 50ms | < 100ms |
| JOIN queries | < 200ms | < 500ms |
| Aggregation | < 300ms | < 1s |
| Full-text search | < 500ms | < 2s |

---

## Memory and Resource Usage

### Memory Leak Detection

#### Scenario: Extended Usage Memory Test

**Given** user interacts with [FEATURE_NAME] extensively
**When** performing repeated actions for 10 minutes
**Then** memory usage remains stable
**And** no memory leaks are detected
**And** garbage collection is functioning properly

**Maestro Test Pattern**:

```yaml
- evalScript:
    label: Monitor memory usage over time
    script: |
      const measurements = [];

      // Take initial measurement
      if (performance.memory) {
        measurements.push({
          time: Date.now(),
          usedJSHeapSize: performance.memory.usedJSHeapSize,
          totalJSHeapSize: performance.memory.totalJSHeapSize
        });
      }

      // Store for later comparison
      window.__memoryBaseline = measurements[0];
```

### CPU Usage Monitoring

#### Scenario: Animation Performance

**Given** [FEATURE_NAME] contains animations/transitions
**When** animations are running
**Then** frame rate maintains 60fps
**And** CPU usage remains reasonable
**And** no janky scrolling or interactions

**Performance Measurement**:

```yaml
- evalScript:
    label: Measure animation frame rate
    script: |
      let frameCount = 0;
      let startTime = performance.now();

      function countFrames() {
        frameCount++;
        if (performance.now() - startTime < 1000) {
          requestAnimationFrame(countFrames);
        } else {
          const fps = frameCount;
          if (fps < 55) {
            throw new Error(`Low frame rate detected: ${fps} fps (target: 60fps)`);
          }
          console.log(`Frame rate: ${fps} fps`);
        }
      }

      requestAnimationFrame(countFrames);
```

---

## Caching Performance

### Browser Cache Validation

#### Scenario 1: Static Asset Caching

**Given** user visits [FEATURE_NAME]
**When** static assets are loaded (JS, CSS, images)
**Then** proper cache headers are set
**And** cache-control directives are appropriate
**And** versioning/fingerprinting is implemented

**Cache Headers Checklist**:

- [ ] JavaScript: `cache-control: public, max-age=31536000, immutable`
- [ ] CSS: `cache-control: public, max-age=31536000, immutable`
- [ ] Images: `cache-control: public, max-age=31536000`
- [ ] HTML: `cache-control: no-cache, must-revalidate`
- [ ] API responses: Appropriate caching based on data type

#### Scenario 2: Service Worker Caching

**Given** service worker is registered
**When** user navigates offline or with poor connection
**Then** cached content is served
**And** user experience degrades gracefully
**And** sync happens when connection restored

### API Response Caching

#### Scenario: Client-Side API Caching

**Given** API data is relatively static
**When** multiple requests are made to same endpoint
**Then** responses are cached appropriately
**And** cache invalidation strategy is implemented
**And** stale data is refreshed in background

**Caching Strategies**:

- In-memory cache for frequently accessed data
- LocalStorage for persistent client-side cache
- Service Worker cache for offline support
- HTTP cache headers for browser caching
- CDN caching for static API responses

---

## Network Performance

### Request Optimization

#### Scenario 1: Request Batching

**Given** multiple API calls are needed
**When** data is fetched for [FEATURE_NAME]
**Then** requests are batched where possible
**And** total request count is minimized
**And** GraphQL or batch endpoints are used

**Before Optimization**:

```
GET /api/users/1
GET /api/users/1/profile
GET /api/users/1/preferences
GET /api/users/1/settings
// 4 separate requests
```

**After Optimization**:

```
POST /api/batch
{
  "requests": [
    {"endpoint": "/users/1"},
    {"endpoint": "/users/1/profile"},
    {"endpoint": "/users/1/preferences"},
    {"endpoint": "/users/1/settings"}
  ]
}
// 1 batched request
```

#### Scenario 2: HTTP/2 Multiplexing

**Given** server supports HTTP/2
**When** multiple resources are requested
**Then** multiplexing is utilized
**And** requests are sent concurrently
**And** head-of-line blocking is avoided

### Compression

#### Scenario: Response Compression

**Given** API returns response data
**When** response is sent to client
**Then** response is compressed (gzip or brotli)
**And** compression ratio is > 70% for text data
**And** client properly decompresses response

**Compression Checklist**:

- [ ] Text responses compressed (HTML, CSS, JS, JSON)
- [ ] gzip compression enabled (minimum)
- [ ] Brotli compression used for modern browsers
- [ ] Compression level optimized for performance
- [ ] Small responses (<1KB) not compressed

---

## Performance Monitoring & Metrics

### Real User Monitoring (RUM)

**Metrics to Track**:
| Metric | Description | Target | Alert Threshold |
|--------|-------------|--------|-----------------|
| TTFB | Time to First Byte | < 500ms | > 1s |
| FCP | First Contentful Paint | < 1.5s | > 2.5s |
| LCP | Largest Contentful Paint | < 2.5s | > 4s |
| TTI | Time to Interactive | < 3.5s | > 5s |
| CLS | Cumulative Layout Shift | < 0.1 | > 0.25 |
| FID | First Input Delay | < 100ms | > 300ms |

**Monitoring Tools**:

- Google Analytics for web vitals
- Sentry for performance monitoring
- New Relic for full-stack monitoring
- Custom performance marks and measures

### Performance Budget

**Budget Allocation**:
| Resource Type | Budget | Current | Remaining |
|--------------|--------|---------|-----------|
| JavaScript | [MAX_BUNDLE_SIZE] | [TBD] | [TBD] |
| CSS | 100KB | [TBD] | [TBD] |
| Images (per page) | 500KB | [TBD] | [TBD] |
| Fonts | 100KB | [TBD] | [TBD] |
| Total page weight | 2MB | [TBD] | [TBD] |

---

## Maestro E2E Performance Test Pattern

### Complete Performance Test Suite

**File**: `tests/maestro/[feature]/[feature]-performance-001.yaml`

```yaml
# [FEATURE_NAME] - Comprehensive Performance Test
url: [http://localhost:PORT/feature-route]
tags:
  - performance
  - [feature]
  - metrics

---
# Setup: Performance monitoring
- runFlow: ../../common/console-guard-enhanced.yaml
- runFlow: ../../common/network-monitor.yaml

# Navigate to Feature
- launchApp
- extendedWaitUntil:
    visible: '[FEATURE_NAME]'
    timeout: 5000

# Measure Initial Load Performance
- evalScript:
    label: Measure page load metrics
    script: |
      const navigationEntry = performance.getEntriesByType('navigation')[0];
      const paintEntries = performance.getEntriesByType('paint');

      const metrics = {
        ttfb: navigationEntry.responseStart - navigationEntry.requestStart,
        domContentLoaded: navigationEntry.domContentLoadedEventEnd - navigationEntry.fetchStart,
        loadComplete: navigationEntry.loadEventEnd - navigationEntry.fetchStart,
        fcp: paintEntries.find(e => e.name === 'first-contentful-paint')?.startTime || 0
      };

      console.log('Performance Metrics:', JSON.stringify(metrics, null, 2));

      // Validate against targets
      if (metrics.ttfb > 500) {
        throw new Error(`TTFB ${metrics.ttfb}ms exceeds 500ms target`);
      }
      if (metrics.loadComplete > [TARGET_LOAD_TIME_MS]) {
        throw new Error(`Load time ${metrics.loadComplete}ms exceeds [TARGET_LOAD_TIME] target`);
      }

# Measure API Performance
- evalScript:
    label: Monitor API response times
    script: |
      const apiStartTime = performance.now();

      const response = await fetch('[API_ENDPOINT]', {
        headers: { 'Authorization': 'Bearer ' + localStorage.getItem('auth_token') }
      });

      const apiEndTime = performance.now();
      const apiResponseTime = apiEndTime - apiStartTime;

      console.log(`API Response Time: ${apiResponseTime}ms`);

      if (apiResponseTime > [TARGET_API_TIME_MS]) {
        throw new Error(`API response time ${apiResponseTime}ms exceeds [TARGET_API_TIME] target`);
      }

# Measure Core Web Vitals
- evalScript:
    label: Measure Core Web Vitals
    script: |
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.entryType === 'largest-contentful-paint') {
            console.log('LCP:', entry.renderTime || entry.loadTime);
            if ((entry.renderTime || entry.loadTime) > 2500) {
              throw new Error(`LCP ${entry.renderTime || entry.loadTime}ms exceeds 2.5s target`);
            }
          }
        }
      });

      observer.observe({ entryTypes: ['largest-contentful-paint'] });

      // Wait for LCP
      await new Promise(resolve => setTimeout(resolve, 3000));

# Measure Resource Loading
- evalScript:
    label: Analyze resource loading performance
    script: |
      const resources = performance.getEntriesByType('resource');

      const breakdown = {
        scripts: resources.filter(r => r.initiatorType === 'script'),
        stylesheets: resources.filter(r => r.initiatorType === 'link'),
        images: resources.filter(r => r.initiatorType === 'img'),
        fetch: resources.filter(r => r.initiatorType === 'fetch' || r.initiatorType === 'xmlhttprequest')
      };

      console.log('Resource Breakdown:');
      console.log(`Scripts: ${breakdown.scripts.length} (${Math.round(breakdown.scripts.reduce((sum, r) => sum + r.transferSize, 0) / 1024)}KB)`);
      console.log(`Stylesheets: ${breakdown.stylesheets.length} (${Math.round(breakdown.stylesheets.reduce((sum, r) => sum + r.transferSize, 0) / 1024)}KB)`);
      console.log(`Images: ${breakdown.images.length} (${Math.round(breakdown.images.reduce((sum, r) => sum + r.transferSize, 0) / 1024)}KB)`);
      console.log(`API Calls: ${breakdown.fetch.length}`);

# Memory Usage Check
- evalScript:
    label: Monitor memory usage
    script: |
      if (performance.memory) {
        const memoryMB = Math.round(performance.memory.usedJSHeapSize / 1024 / 1024);
        console.log(`Memory Usage: ${memoryMB}MB`);

        if (memoryMB > 200) {
          console.warn(`High memory usage detected: ${memoryMB}MB`);
        }
      }

# Comprehensive Health Check
- runFlow: ../../common/validate-health.yaml
```

---

## Performance Test Coverage Checklist

- [ ] Initial page load time measured and validated
- [ ] Core Web Vitals (LCP, FID, CLS) tested
- [ ] API response times validated
- [ ] Resource optimization verified (bundle size, images, CSS)
- [ ] Caching strategy validated
- [ ] Load testing completed for expected concurrent users
- [ ] Database query performance optimized
- [ ] Memory leaks tested and fixed
- [ ] Network performance optimized (batching, compression)
- [ ] Performance monitoring implemented
- [ ] Performance budget defined and tracked

---

## Related Documentation

- **[README.md](./README.md)** - Feature overview
- **[green-path.md](./green-path.md)** - Happy path scenarios (includes performance baselines)
- **[backend-integration.md](./backend-integration.md)** - API integration testing
- **[ui-validation.md](./ui-validation.md)** - Visual performance and rendering
- **Performance Monitoring Tools** - External documentation for monitoring setup

---

## Notes for Test Authors

### Performance Testing Best Practices

1. **Establish Baselines**: Always measure baseline performance before optimization
2. **Test on Real Devices**: Performance varies significantly across devices
3. **Test on Real Networks**: Use throttling to simulate 3G/4G conditions
4. **Monitor Trends**: Track performance over time, not just point-in-time
5. **Prioritize User-Centric Metrics**: Focus on Core Web Vitals and perceived performance
6. **Balance Performance and Features**: Don't sacrifice functionality for marginal gains
7. **Automate Performance Testing**: Include in CI/CD pipeline for regression detection

### Common Performance Pitfalls

❌ **Avoid**:

- Premature optimization without measurement
- Optimizing metrics that don't affect user experience
- Ignoring mobile and slow connection performance
- Not testing with realistic data volumes
- Forgetting to measure after code changes

✅ **Do**:

- Measure first, optimize second
- Focus on Core Web Vitals
- Test on various devices and networks
- Use performance budgets
- Monitor real user metrics (RUM)
- Automate performance testing

### Performance Improvement Strategies

**Quick Wins**:

- Enable compression (gzip/brotli)
- Optimize images (format, size, lazy loading)
- Implement code splitting
- Add caching headers
- Minify JavaScript and CSS

**Medium Effort**:

- Implement service workers
- Optimize database queries
- Add request batching
- Implement prefetching/preloading
- Optimize fonts

**High Effort**:

- Refactor architecture for performance
- Implement edge caching (CDN)
- Database indexing and optimization
- Migrate to faster framework/library
- Implement GraphQL for efficient data fetching
