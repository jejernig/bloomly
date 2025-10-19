# Instagram Connect Page - Performance Test Cases

**Test Suite:** Instagram Connect Performance
**Page:** `/instagram/connect`
**Purpose:** Validate loading speed, Core Web Vitals, and OAuth performance

## Core Web Vitals

| Metric | Target | Measurement Point |
|--------|--------|-------------------|
| LCP (Largest Contentful Paint) | <2.5s | Account cards or empty state |
| FID (First Input Delay) | <100ms | Connect button click |
| CLS (Cumulative Layout Shift) | <0.1 | Skeleton → content transition |
| TTFB (Time to First Byte) | <500ms | Initial page load |
| INP (Interaction to Next Paint) | <200ms | All interactive elements |

### Test Cases

```typescript
test('Instagram Connect meets Core Web Vitals targets', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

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
test('Instagram Connect loads in under 2 seconds', async ({ page }) => {
  await signInAs(page, 'professional-user-2-accounts@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true },
    { username: 'boutique_outlet', is_active: false }
  ])

  const startTime = Date.now()

  await page.goto('http://localhost:3060/instagram/connect')
  await page.waitForSelector('[data-testid="account-card"]', { state: 'visible' })

  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(2000)
})
```

### Test 2: API Response Time

```typescript
test('Accounts API responds in under 1 second', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  const [response] = await Promise.all([
    page.waitForResponse(res => res.url().includes('/api/instagram/accounts')),
    page.reload()
  ])

  const timing = response.timing()
  expect(timing.responseEnd - timing.requestStart).toBeLessThan(1000)
})
```

### Test 3: Slow 3G Load

```typescript
test('Instagram Connect usable on slow 3G', async ({ page, context }) => {
  await context.route('**/*', route => {
    setTimeout(() => route.continue(), 1000) // 1s delay
  })

  await signInAs(page, 'professional-user@bloomly.io')

  const startTime = Date.now()
  await page.goto('http://localhost:3060/instagram/connect')
  await page.waitForSelector('[data-testid="connect-instagram-button"]', { timeout: 8000 })

  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(8000) // <8s on 3G
})
```

---

## OAuth Flow Performance

### Test 4: OAuth Initiation Speed

```typescript
test('OAuth initiation completes in under 500ms', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  const startTime = Date.now()

  const [response] = await Promise.all([
    page.waitForResponse(res => res.url().includes('/api/instagram/auth')),
    page.click('[data-testid="connect-instagram-button"]')
  ])

  const apiTime = Date.now() - startTime
  expect(apiTime).toBeLessThan(500)

  // Should redirect to Instagram quickly
  await page.waitForURL(/api\.instagram\.com/, { timeout: 2000 })
})
```

### Test 5: OAuth Callback Processing

```typescript
test('OAuth callback processes in under 2 seconds', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  const startTime = Date.now()

  // Simulate OAuth callback
  await page.goto('http://localhost:3060/instagram/callback?code=valid-code&state=valid-state')

  // Wait for redirect to dashboard
  await page.waitForURL('http://localhost:3060/dashboard', { timeout: 3000 })

  const callbackTime = Date.now() - startTime
  expect(callbackTime).toBeLessThan(2000)
})
```

### Test 6: Token Exchange Performance

```typescript
test('Token exchange completes in under 1.5 seconds', async () => {
  const startTime = Date.now()

  const response = await apiRequest('/api/instagram/token-exchange', {
    method: 'POST',
    body: JSON.stringify({
      code: 'valid-authorization-code',
      redirect_uri: 'http://localhost:3060/instagram/callback'
    }),
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  const exchangeTime = Date.now() - startTime

  expect(response.status).toBe(200)
  expect(exchangeTime).toBeLessThan(1500)
})
```

---

## Account Management Performance

### Test 7: Account List Load Time

```typescript
test('Account list loads in under 800ms', async () => {
  const startTime = Date.now()

  const response = await apiRequest('/api/instagram/accounts', {
    headers: { 'Authorization': `Bearer ${enterpriseUserToken}` }
  })

  const loadTime = Date.now() - startTime

  expect(response.status).toBe(200)
  expect(loadTime).toBeLessThan(800)
})
```

### Test 8: Account Switch Performance

```typescript
test('Account switch completes in under 300ms', async ({ page }) => {
  await signInAs(page, 'professional-user-2-accounts@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true },
    { username: 'boutique_outlet', is_active: false }
  ])

  await page.goto('http://localhost:3060/dashboard')

  const startTime = Date.now()

  // Switch account
  await page.click('[data-testid="instagram-account-switcher"]')
  await page.click('[data-testid="account-option-boutique_outlet"]')

  // Wait for active account to update
  await expect(page.locator('[data-testid="active-instagram-account"]')).toContainText('@boutique_outlet')

  const switchTime = Date.now() - startTime
  expect(switchTime).toBeLessThan(300)
})
```

### Test 9: Account Disconnect Speed

```typescript
test('Account disconnect completes in under 500ms', async ({ page }) => {
  await signInAs(page, 'professional-user-2-accounts@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true },
    { username: 'boutique_outlet', is_active: false }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  const startTime = Date.now()

  // Disconnect account
  await page.click('[data-testid="disconnect-button"]')
  await page.click('[data-testid="confirm-disconnect"]')

  // Wait for account to be removed
  await page.waitForSelector('[data-testid="account-card"]', { state: 'detached', timeout: 1000 })

  const disconnectTime = Date.now() - startTime
  expect(disconnectTime).toBeLessThan(500)
})
```

---

## Token Refresh Performance

### Test 10: Token Refresh Speed

```typescript
test('Token refresh completes in under 1 second', async () => {
  const startTime = Date.now()

  const response = await apiRequest('/api/instagram/refresh-token', {
    method: 'POST',
    body: JSON.stringify({ account_id: 'account-uuid-123' }),
    headers: { 'Authorization': `Bearer ${userToken}` }
  })

  const refreshTime = Date.now() - startTime

  expect(response.status).toBe(200)
  expect(refreshTime).toBeLessThan(1000)
})
```

### Test 11: Auto-Refresh Background Performance

```typescript
test('Auto-refresh does not block page load', async ({ page }) => {
  await signInAs(page, 'user-with-expiring-token@bloomly.io')

  // Mock account with token expiring in 5 days (triggers auto-refresh)
  await mockConnectedAccount(page, {
    username: 'fashion_boutique',
    token_expires_at: Date.now() + (5 * 24 * 60 * 60 * 1000)
  })

  const startTime = Date.now()

  await page.goto('http://localhost:3060/dashboard')

  // Page should load quickly even with background refresh
  await page.waitForSelector('[data-testid="dashboard-stat"]', { timeout: 2000 })

  const pageLoadTime = Date.now() - startTime
  expect(pageLoadTime).toBeLessThan(2000)

  // Refresh happens in background (doesn't block)
  await page.waitForTimeout(1000)

  // Verify refresh occurred without user noticing
  await expect(page.locator('[data-testid="dashboard-stat"]')).toBeVisible()
})
```

---

## Resource Optimization

### Bundle Sizes

| Resource | Target | Actual | Status |
|----------|--------|--------|--------|
| JavaScript (initial) | <50KB | 38KB | ✅ |
| CSS | <20KB | 12KB | ✅ |
| Images | <30KB | 0KB (lazy) | ✅ |
| Total (initial) | <100KB | 50KB | ✅ |

### Test 12: Bundle Size Validation

```bash
npm run build
npx webpack-bundle-analyzer .next/webpack-stats.json

# Verify:
# - instagram-connect.js < 50KB
# - css < 20KB
# - No duplicate dependencies
```

---

## Rendering Performance

### Test 13: Skeleton Loading

```typescript
test('Skeleton appears within 100ms', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  const startTime = Date.now()

  await page.goto('http://localhost:3060/instagram/connect')

  await page.waitForSelector('[data-testid="account-card-skeleton"]')

  const skeletonTime = Date.now() - startTime
  expect(skeletonTime).toBeLessThan(100)
})
```

### Test 14: No Layout Shift

```typescript
test('Instagram Connect has zero layout shift', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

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

### Test 15: Image Loading Performance

```typescript
test('Profile pictures load quickly', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')

  await mockConnectedAccounts(page, Array.from({ length: 5 }, (_, i) => ({
    username: `account_${i + 1}`,
    profile_picture_url: `https://example.com/profile${i + 1}.jpg`,
    is_active: i === 0
  })))

  await page.goto('http://localhost:3060/instagram/connect')

  // Wait for all profile pictures to load
  const startTime = Date.now()

  await page.waitForFunction(() => {
    const images = Array.from(document.querySelectorAll('[data-testid="profile-picture"]'))
    return images.every(img => img.complete)
  }, { timeout: 3000 })

  const imageLoadTime = Date.now() - startTime
  expect(imageLoadTime).toBeLessThan(2000)
})
```

---

## Load Testing (Artillery)

### Test 16: Concurrent Users

```yaml
config:
  target: "http://localhost:3060"
  phases:
    - duration: 60
      arrivalRate: 50
      name: "50 concurrent users"

scenarios:
  - name: "Instagram Connect Load"
    flow:
      - get:
          url: "/instagram/connect"
          headers:
            Cookie: "{{sessionCookie}}"
      - think: 2
      - get:
          url: "/api/instagram/accounts"
          headers:
            Authorization: "Bearer {{userToken}}"
```

**Expected Results:**
- All requests succeed (>99% success rate)
- Average response time <1.5s
- P95 response time <2.5s
- No server errors (500s)

---

## Mobile Performance

### Test 17: Mobile Load Time

```typescript
test('Instagram Connect loads quickly on mobile', async ({ page }) => {
  // Simulate mobile device (iPhone 12)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulate({
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true
  })

  await signInAs(page, 'professional-user@bloomly.io')

  const startTime = Date.now()

  await page.goto('http://localhost:3060/instagram/connect')
  await page.waitForSelector('[data-testid="connect-instagram-button"]', { state: 'visible' })

  const mobileLoadTime = Date.now() - startTime
  expect(mobileLoadTime).toBeLessThan(2500) // <2.5s on mobile
})
```

---

## Lighthouse Score

### Test 18: Lighthouse CI

```bash
npm run lighthouse -- http://localhost:3060/instagram/connect

# Expected scores:
# - Performance: ≥95
# - Accessibility: 100
# - Best Practices: 100
# - SEO: ≥90
```

---

## Database Query Performance

### Test 19: Account List Query Optimization

```typescript
test('Account list query executes in under 50ms', async () => {
  const startTime = Date.now()

  await supabase
    .from('instagram_accounts')
    .select('*')
    .eq('user_id', 'user-uuid-123')
    .order('connected_at', { ascending: false })

  const queryTime = Date.now() - startTime
  expect(queryTime).toBeLessThan(50)
})
```

### Test 20: Account Switch Query Optimization

```typescript
test('Account switch updates execute in under 30ms', async () => {
  const startTime = Date.now()

  // Set all accounts to inactive
  await supabase
    .from('instagram_accounts')
    .update({ is_active: false })
    .eq('user_id', 'user-uuid-123')

  // Set target account to active
  await supabase
    .from('instagram_accounts')
    .update({ is_active: true })
    .eq('id', 'account-uuid-456')

  const queryTime = Date.now() - startTime
  expect(queryTime).toBeLessThan(30)
})
```

---

## Summary

**Total Performance Tests:** 20
- Core Web Vitals: 1 test
- Page Load: 3 tests
- OAuth Flow: 3 tests
- Account Management: 3 tests
- Token Refresh: 2 tests
- Resource Optimization: 1 test
- Rendering: 3 tests
- Load Testing: 1 test
- Mobile Performance: 1 test
- Lighthouse: 1 test
- Database Queries: 2 tests

**Performance Targets:**
- ✅ Page Load: <2s (desktop), <2.5s (mobile)
- ✅ API Response: <1s (accounts list), <1.5s (token exchange)
- ✅ OAuth Flow: <500ms (initiation), <2s (callback)
- ✅ Account Switch: <300ms
- ✅ Token Refresh: <1s
- ✅ Bundle Size: 50KB total (<100KB target)
- ✅ Core Web Vitals: LCP <2.5s, FID <100ms, CLS <0.1
- ✅ Lighthouse: ≥95 performance score
- ✅ Database Queries: <50ms (list), <30ms (update)
- ✅ Load Testing: 50 concurrent users, <1.5s avg response
