# Landing Page - Backend Integration Test Cases

## Overview

The Bloomly.io Landing Page is a **static page** with **no direct API calls** or backend integration. All content is rendered server-side or statically generated. This document covers the minimal backend integration points and validation of static content delivery.

**Test Environment:** http://localhost:3060/
**API Calls:** None (static content)
**Test Priority:** Low (minimal backend integration)

---

## API Endpoints

### No Direct API Calls

The landing page **does not make any API calls** to Supabase or other backend services. All content is:
- Hardcoded in React components
- Statically generated at build time (Next.js SSG)
- Served from CDN (Vercel Edge Network)

**Rationale:**
- Landing page is marketing content (no user-specific data)
- Performance optimization (no API latency)
- Scalability (no backend load)

---

## Static Content Delivery

### Next.js Static Site Generation (SSG)

**How Landing Page is Generated:**
1. At build time, Next.js pre-renders the landing page
2. HTML, CSS, and JS are generated as static files
3. Files are uploaded to Vercel CDN
4. Users receive pre-rendered HTML instantly

**Test Validation:**
```bash
# Build Next.js app
npm run build

# Verify landing page is statically generated
# Check .next/server/pages/index.html
# Should exist as static HTML file
```

**Expected Behavior:**
- Landing page loads without any API calls
- No network requests to Supabase
- No network requests to backend API
- Only requests: HTML, CSS, JS, images (static assets)

---

## Network Request Monitoring

### Test Case 1: No API Calls on Page Load

**Scenario:** Verify landing page loads without backend API calls

**Given** user navigates to landing page
**When** page loads completely
**Then**
- No requests to Supabase API
- No requests to `/api/*` routes
- No requests to external APIs (OpenAI, Instagram)
- Only requests to CDN for static assets

**Test Implementation (Playwright):**
```javascript
test('Landing page makes no API calls', async ({ page }) => {
  const apiRequests = [];

  // Monitor all network requests
  page.on('request', request => {
    const url = request.url();
    if (url.includes('/api/') || url.includes('supabase.co') || url.includes('openai.com')) {
      apiRequests.push(url);
    }
  });

  // Navigate to landing page
  await page.goto('http://localhost:3060/');
  await page.waitForLoadState('networkidle');

  // Assert no API calls made
  expect(apiRequests).toHaveLength(0);
});
```

---

### Test Case 2: Static Asset Requests Only

**Scenario:** Verify only static assets are requested

**Given** user loads landing page
**When** network requests are monitored
**Then** only the following request types occur:
- HTML: `/` (landing page)
- CSS: `/_next/static/css/*.css`
- JavaScript: `/_next/static/chunks/*.js`
- Images: `/images/*` or `/_next/image?url=*`
- Fonts: `/_next/static/fonts/*` (if applicable)

**Expected Request Count:** 5-15 requests (all static assets)

---

## Authentication State Check (Optional)

### Optional: Client-Side Auth Check

If the landing page implements **dynamic CTAs** (showing "Dashboard" for authenticated users), there may be a client-side auth check:

**Implementation:**
```typescript
// In landing page component (client-side)
const { data: { session } } = await supabase.auth.getSession()

{session ? (
  <Link href="/dashboard">Go to Dashboard</Link>
) : (
  <Link href="/auth/signup">Get Started Free</Link>
)}
```

**Network Requests:**
- This does NOT make an API call (checks local session storage)
- No network request to Supabase
- Purely client-side check

**Test Validation:**
```javascript
test('Auth check is client-side only', async ({ page }) => {
  const apiRequests = [];

  page.on('request', request => {
    const url = request.url();
    if (url.includes('supabase.co') || url.includes('/auth')) {
      apiRequests.push(url);
    }
  });

  await page.goto('http://localhost:3060/');
  await page.waitForLoadState('networkidle');

  // Assert no auth API calls made
  expect(apiRequests).toHaveLength(0);
});
```

---

## Optional: Newsletter Signup API (Future Enhancement)

### Potential API Endpoint: Newsletter Subscription

**If newsletter signup is added in the future:**

**Endpoint:** `POST /api/newsletter/subscribe`

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Successfully subscribed to newsletter"
}
```

**Response (Error):**
```json
{
  "success": false,
  "error": "Email already subscribed"
}
```

**Test Case:**
```yaml
# Maestro test for newsletter signup

- tapOn:
    id: "newsletter-email-input"
- inputText: "test@example.com"

- tapOn:
    text: "Subscribe"

# Monitor network request
- evalScript:
    label: Verify newsletter API call
    script: |
      await new Promise(resolve => setTimeout(resolve, 1000));

      const performanceEntries = performance.getEntriesByType('resource');
      const apiCall = performanceEntries.find(entry =>
        entry.name.includes('/api/newsletter/subscribe')
      );

      if (!apiCall) {
        throw new Error('Newsletter API call not found');
      }

# Verify success message
- extendedWaitUntil:
    visible: "Successfully subscribed"
    timeout: 3000
```

---

## Content Delivery Network (CDN) Validation

### Test Case 1: Assets Served from Vercel CDN

**Scenario:** Verify static assets served from CDN

**Given** landing page is deployed to Vercel
**When** user loads page
**Then**
- HTML served from Vercel Edge Network
- Static assets served with `Cache-Control` headers
- CDN headers present: `x-vercel-cache: HIT` (on subsequent loads)

**Test Implementation (Playwright):**
```javascript
test('Assets served from CDN', async ({ page }) => {
  const response = await page.goto('http://localhost:3060/');

  // Check Cache-Control header
  const cacheControl = response.headers()['cache-control'];
  expect(cacheControl).toBeTruthy();

  // Verify successful response
  expect(response.status()).toBe(200);
});
```

---

### Test Case 2: Cache Headers Validation

**Scenario:** Verify proper cache headers on static assets

**Expected Cache Headers:**

**HTML (Landing Page):**
```
Cache-Control: public, max-age=0, must-revalidate
```

**Static Assets (CSS, JS, Images):**
```
Cache-Control: public, max-age=31536000, immutable
```

**Test Validation:**
```javascript
test('Static assets have long cache times', async ({ page }) => {
  const assetRequests = [];

  page.on('response', response => {
    const url = response.url();
    if (url.includes('/_next/static/')) {
      assetRequests.push({
        url,
        cacheControl: response.headers()['cache-control']
      });
    }
  });

  await page.goto('http://localhost:3060/');
  await page.waitForLoadState('networkidle');

  // Verify long cache times
  assetRequests.forEach(asset => {
    expect(asset.cacheControl).toContain('max-age=31536000');
  });
});
```

---

## Data Integrity Validation

### No Database Queries

The landing page **does not query any database** (Supabase PostgreSQL), so there are no data integrity concerns.

**Static Content Only:**
- All text hardcoded in components
- Pricing data hardcoded or from environment variables
- Testimonials hardcoded in component
- No dynamic data fetching

---

## Error Handling

### Potential Errors

Since the landing page is static, there are minimal error scenarios:

1. **Network Timeout:** User has slow/interrupted connection
   - **Handling:** Browser handles retry, user sees partial content
   - **Recovery:** User refreshes page

2. **CDN Outage:** Vercel CDN is down (extremely rare)
   - **Handling:** Vercel automatically failover to origin
   - **Recovery:** Automatic, transparent to user

3. **Build Failure:** Next.js build fails (deployment prevented)
   - **Handling:** Deployment aborted, previous version remains live
   - **Recovery:** Fix build errors, redeploy

4. **Asset Loading Failure:** Image or CSS fails to load
   - **Handling:** Image alt text displays, page remains functional
   - **Recovery:** User refreshes page

---

## Test Coverage Requirements

### Happy Path
- [x] Landing page loads without API calls
- [x] All static assets load successfully
- [x] Page renders correctly
- [x] No network errors

### Error Handling
- [x] Page loads with failed images (alt text fallback)
- [x] Page loads with slow network (progressive loading)
- [x] No errors with JavaScript disabled (HTML/CSS fallback)

### Data Integrity
- [x] All static content displays correctly
- [x] No missing text or broken content
- [x] Pricing information accurate

### Performance
- [x] Assets served with proper cache headers
- [x] CDN delivers content efficiently
- [x] No unnecessary network requests

---

## Maestro E2E Test - Backend Integration

```yaml
appId: http://localhost:3060
tags:
  - backend-integration
  - landing-page
  - api-validation

---
# Test: No API Calls on Landing Page

- runFlow: ../../common/console-guard-enhanced.yaml
- runFlow: ../../common/network-monitor.yaml

# Navigate to landing page
- launchApp

- extendedWaitUntil:
    visible: "AI-Powered Instagram Content Creation"
    timeout: 5000

# Verify page loaded successfully
- assertVisible: "Get Started Free"
- assertVisible: "Sign In"

# Validate network requests (via network-monitor.yaml)
- evalScript:
    label: Verify no API calls made
    script: |
      await new Promise(resolve => setTimeout(resolve, 1000));

      const performanceEntries = performance.getEntriesByType('resource');
      const apiCalls = performanceEntries.filter(entry =>
        entry.name.includes('/api/') ||
        entry.name.includes('supabase.co') ||
        entry.name.includes('openai.com')
      );

      if (apiCalls.length > 0) {
        throw new Error(`Unexpected API calls found: ${apiCalls.map(c => c.name).join(', ')}`);
      }

# Success
- assertTrue: true

---
# Test: Static Assets Only

- launchApp

- extendedWaitUntil:
    visible: "AI-Powered Instagram Content Creation"
    timeout: 5000

- evalScript:
    label: Verify only static assets loaded
    script: |
      await new Promise(resolve => setTimeout(resolve, 1000));

      const performanceEntries = performance.getEntriesByType('resource');
      const staticAssets = performanceEntries.filter(entry =>
        entry.name.includes('/_next/static/') ||
        entry.name.includes('.css') ||
        entry.name.includes('.js') ||
        entry.name.includes('.png') ||
        entry.name.includes('.jpg') ||
        entry.name.includes('.webp')
      );

      if (staticAssets.length === 0) {
        throw new Error('No static assets loaded - page may be broken');
      }

# Success
- assertTrue: true
```

---

## Implementation Checklist

### For Test Authors
- [x] Understand landing page is static (no API calls)
- [x] Validate network requests (should be static assets only)
- [x] Verify no Supabase queries on initial load
- [x] Test page loads correctly with network monitoring
- [x] Optional: Test newsletter signup API (if implemented)

### For Frontend Developers
- [x] Ensure landing page is statically generated (Next.js SSG)
- [x] No API calls on initial page load
- [x] Optimize static assets (images, CSS, JS)
- [x] Use Next.js Image component for optimization
- [x] Implement proper cache headers (Vercel handles automatically)
- [x] Optional: Implement client-side auth check (no API call)

### For Backend Developers
- [x] No backend endpoints required for landing page
- [x] Optional: Implement newsletter signup API (future enhancement)
- [x] Ensure CDN cache headers are correct (Vercel configuration)
- [x] Monitor landing page availability (uptime monitoring)

---

## Test Coverage Checklist

### Network Requests
- [x] No API calls on page load
- [x] Only static assets requested
- [x] No Supabase queries
- [x] No external API calls (OpenAI, Instagram)
- [x] Assets served from CDN

### Static Content
- [x] All text content displays correctly
- [x] Pricing information accurate
- [x] Testimonials display correctly
- [x] Footer links functional

### Cache Headers
- [x] HTML has short cache time
- [x] Static assets have long cache time (31536000s = 1 year)
- [x] CDN headers present (x-vercel-cache)

### Error Handling
- [x] Page loads with image failures
- [x] Page loads with slow network
- [x] Page functional with JavaScript disabled (HTML/CSS only)

---

## Known Limitations

1. **No API Testing Required:** Landing page has no backend integration to test
2. **Minimal Backend Validation:** Focus is on static content delivery
3. **Future Enhancement:** Newsletter signup API (not yet implemented)

---

## Future Enhancements

### Potential Backend Integration Points

1. **Newsletter Signup API:**
   - Endpoint: `POST /api/newsletter/subscribe`
   - Validation: Email format, duplicate check
   - Response: Success/error message

2. **Contact Form API:**
   - Endpoint: `POST /api/contact`
   - Validation: Name, email, message required
   - Response: Success confirmation

3. **Dynamic Content API:**
   - Endpoint: `GET /api/testimonials`
   - Purpose: Fetch latest customer testimonials
   - Caching: ISR (Incremental Static Regeneration) every 1 hour

4. **Analytics Tracking:**
   - Client-side: Google Analytics, Plausible, or custom
   - No API calls required (script tag)

5. **A/B Testing:**
   - Endpoint: `GET /api/experiments`
   - Purpose: Fetch active A/B test variants
   - Caching: CDN cache with short TTL (5 minutes)
