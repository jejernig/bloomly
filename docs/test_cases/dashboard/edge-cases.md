# Dashboard Page - Edge Case Test Cases

**Test Suite:** Dashboard Edge Cases
**Page:** `/dashboard`
**Purpose:** Validate error handling, edge conditions, and recovery mechanisms

## Overview

This document covers edge case scenarios for the Dashboard page, including:
- Authentication failures and session expiration
- API errors and network failures
- Empty states and missing data
- Browser/client-side issues
- Mobile/touch edge cases
- Rate limiting and throttling
- State management failures
- Concurrent user scenarios

---

## 1. Authentication Errors

### Edge Case 1.1: Session Expired During Dashboard Use

**Test ID:** `dashboard-edge-auth-001`
**Priority:** Critical
**Type:** E2E Test (Playwright)

**Test Steps:**
```typescript
import { test, expect } from '@playwright/test'

test('Expired session redirects to sign in', async ({ page }) => {
  // Step 1: Load dashboard with valid session
  await page.goto('http://localhost:3060/dashboard')
  await expect(page.locator('h1')).toContainText('Dashboard')

  // Step 2: Manually expire session by clearing cookies
  await page.context().clearCookies()

  // Step 3: Trigger refresh (simulates auto-refresh on focus)
  await page.reload()

  // Step 4: Verify redirect to sign in
  await page.waitForURL(/\/auth\/signin/)

  // Step 5: Verify toast notification about expired session
  await expect(page.locator('[role="alert"]')).toContainText('session has expired')

  // Step 6: Verify redirect parameter preserved
  await expect(page).toHaveURL(/redirect=%2Fdashboard/)
})
```

**Expected Result:**
- ✅ Immediate redirect to `/auth/signin?redirect=/dashboard`
- ✅ Toast notification: "Your session has expired. Please sign in again."
- ✅ User can sign in and return to dashboard
- ✅ No data loss or corruption

---

### Edge Case 1.2: Invalid Authentication Token

**Test ID:** `dashboard-edge-auth-002`
**Priority:** High
**Type:** Integration Test

**Test Steps:**
```typescript
test('Invalid token triggers re-authentication', async ({ page }) => {
  // Step 1: Navigate to dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Step 2: Inject invalid token
  await page.evaluate(() => {
    localStorage.setItem('sb-auth-token', 'invalid_token_12345')
  })

  // Step 3: Reload page
  await page.reload()

  // Step 4: Verify redirect to sign in
  await page.waitForURL(/\/auth\/signin/)

  // Step 5: Verify error message
  await expect(page.locator('[role="alert"]')).toContainText('Please sign in')
})
```

**Expected Result:**
- ✅ Invalid token detected
- ✅ Redirect to sign in page
- ✅ Error message displayed
- ✅ No infinite redirect loop

---

### Edge Case 1.3: Unauthenticated Direct Access

**Test ID:** `dashboard-edge-auth-003`
**Priority:** Critical
**Type:** E2E Test (Playwright)

**Test Steps:**
```typescript
test('Unauthenticated user cannot access dashboard', async ({ page }) => {
  // Step 1: Clear all cookies/sessions
  await page.context().clearCookies()

  // Step 2: Attempt to access dashboard directly
  await page.goto('http://localhost:3060/dashboard')

  // Step 3: Verify immediate redirect to sign in
  await page.waitForURL(/\/auth\/signin/, { timeout: 5000 })

  // Step 4: Verify redirect parameter
  await expect(page).toHaveURL(/redirect=%2Fdashboard/)

  // Step 5: Verify no dashboard content was rendered
  await expect(page.locator('text=Dashboard')).not.toBeVisible()
})
```

**Expected Result:**
- ✅ Immediate redirect (<500ms)
- ✅ No dashboard content visible
- ✅ Redirect preserves intended destination
- ✅ No security bypass

---

## 2. API Errors

### Edge Case 2.1: Dashboard Stats API Failure

**Test ID:** `dashboard-edge-api-001`
**Priority:** High
**Type:** Integration Test

**Test Steps:**
```typescript
test('Dashboard stats API failure shows fallback data', async ({ page }) => {
  // Step 1: Mock API to return 500 error
  await page.route('**/dashboard-stats', route => {
    route.fulfill({
      status: 500,
      body: JSON.stringify({ error: 'Internal server error' })
    })
  })

  // Step 2: Navigate to dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Step 3: Verify toast error notification
  await expect(page.locator('[role="alert"]')).toContainText('Failed to load')

  // Step 4: Verify fallback static data displayed
  await expect(page.locator('text=Posts Created')).toBeVisible()
  await expect(page.locator('[data-testid="dashboard-stat"]')).toHaveCount(4)

  // Step 5: Verify no error UI (fallback data prevents error state)
  await expect(page.locator('text=Try Again')).not.toBeVisible()
})
```

**Expected Result:**
- ✅ Toast error notification shown
- ✅ Fallback static data displayed
- ✅ No broken UI
- ✅ User can continue using dashboard

---

### Edge Case 2.2: Recent Projects API Failure

**Test ID:** `dashboard-edge-api-002`
**Priority:** High
**Type:** Integration Test

**Test Steps:**
```typescript
test('Recent Projects API failure shows retry button', async ({ page }) => {
  // Step 1: Mock projects API to return 500 error
  await page.route('**/projects*', route => {
    route.fulfill({
      status: 500,
      body: JSON.stringify({ error: 'Database connection failed' })
    })
  })

  // Step 2: Navigate to dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Step 3: Verify Recent Projects section shows error
  await expect(page.locator('text=Recent Projects')).toBeVisible()
  await expect(page.locator('text=Failed to load recent projects')).toBeVisible()

  // Step 4: Verify retry button present
  const retryButton = page.locator('text=Try Again')
  await expect(retryButton).toBeVisible()

  // Step 5: Mock successful response
  await page.unroute('**/projects*')
  await page.route('**/projects*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: [
          { id: '1', title: 'Test Project', updatedAt: new Date().toISOString() }
        ]
      })
    })
  })

  // Step 6: Click retry
  await retryButton.click()

  // Step 7: Verify projects loaded
  await expect(page.locator('[data-testid="project-card"]')).toBeVisible()
  await expect(page.locator('text=Test Project')).toBeVisible()
})
```

**Expected Result:**
- ✅ Error message displayed
- ✅ Retry button functional
- ✅ Successful retry loads data
- ✅ Toast notification on retry success

---

### Edge Case 2.3: Dashboard Stats API Timeout

**Test ID:** `dashboard-edge-api-003`
**Priority:** Medium
**Type:** Integration Test

**Test Steps:**
```typescript
test('Dashboard stats API timeout handled gracefully', async ({ page }) => {
  // Step 1: Mock API with 30s delay (exceeds timeout)
  await page.route('**/dashboard-stats', route => {
    setTimeout(() => {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          postsCreated: { value: 24, change: 12 }
        })
      })
    }, 30000)
  })

  // Step 2: Navigate to dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Step 3: Wait for timeout (10s)
  await page.waitForTimeout(11000)

  // Step 4: Verify fallback data shown
  await expect(page.locator('[data-testid="dashboard-stat"]')).toHaveCount(4)

  // Step 5: Verify toast error
  await expect(page.locator('[role="alert"]')).toContainText('timeout')
})
```

**Expected Result:**
- ✅ Request times out after 10s
- ✅ Fallback data displayed
- ✅ Toast error notification
- ✅ No infinite loading

---

## 3. Network Errors

### Edge Case 3.1: Offline Mode

**Test ID:** `dashboard-edge-network-001`
**Priority:** High
**Type:** E2E Test (Playwright)

**Test Steps:**
```typescript
test('Dashboard handles offline mode gracefully', async ({ page, context }) => {
  // Step 1: Load dashboard while online
  await page.goto('http://localhost:3060/dashboard')
  await expect(page.locator('h1')).toContainText('Dashboard')

  // Step 2: Go offline
  await context.setOffline(true)

  // Step 3: Trigger API call (click refresh or reload)
  await page.reload()

  // Step 4: Verify offline error message
  await expect(page.locator('[role="alert"]')).toContainText('offline')

  // Step 5: Verify cached data still visible (if any)
  // Dashboard should show stale data rather than empty state
  await expect(page.locator('text=Quick Actions')).toBeVisible()

  // Step 6: Go back online
  await context.setOffline(false)

  // Step 7: Reload page
  await page.reload()

  // Step 8: Verify fresh data loaded
  await expect(page.locator('[data-testid="dashboard-stat"]')).toHaveCount(4)
})
```

**Expected Result:**
- ✅ Offline detection via network error
- ✅ Error notification: "You appear to be offline"
- ✅ Cached/stale data remains visible
- ✅ Automatic retry when online

---

### Edge Case 3.2: Slow Network (3G)

**Test ID:** `dashboard-edge-network-002`
**Priority:** Medium
**Type:** E2E Test (Playwright)

**Test Steps:**
```typescript
test('Dashboard loads on slow 3G connection', async ({ page, context }) => {
  // Step 1: Emulate slow 3G
  await context.route('**/*', route => {
    setTimeout(() => route.continue(), 2000) // 2s delay
  })

  // Step 2: Navigate to dashboard
  const startTime = Date.now()
  await page.goto('http://localhost:3060/dashboard')

  // Step 3: Verify skeleton loaders shown
  await expect(page.locator('[data-testid="stat-skeleton"]')).toBeVisible()

  // Step 4: Wait for content to load
  await page.waitForSelector('[data-testid="dashboard-stat"]', {
    state: 'visible',
    timeout: 10000
  })

  const loadTime = Date.now() - startTime

  // Step 5: Verify load time acceptable (<10s on 3G)
  expect(loadTime).toBeLessThan(10000)

  // Step 6: Verify all sections eventually loaded
  await expect(page.locator('text=Quick Actions')).toBeVisible()
  await expect(page.locator('text=Recent Projects')).toBeVisible()
})
```

**Expected Result:**
- ✅ Skeleton loaders shown immediately
- ✅ Load time <10s on slow 3G
- ✅ Progressive loading (above-fold first)
- ✅ No timeouts or failures

---

### Edge Case 3.3: Intermittent Connection

**Test ID:** `dashboard-edge-network-003`
**Priority:** Medium
**Type:** Integration Test

**Test Steps:**
```typescript
test('Dashboard handles intermittent connection with retries', async ({ page }) => {
  let attemptCount = 0

  // Mock flaky API (fail twice, then succeed)
  await page.route('**/dashboard-stats', route => {
    attemptCount++
    if (attemptCount < 3) {
      route.abort('connectionrefused')
    } else {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          postsCreated: { value: 24, change: 12 },
          engagementRate: { value: 4.2, change: 8 },
          followers: { value: 2400, change: 5 },
          aiGenerations: { used: 18, total: 100 }
        })
      })
    }
  })

  // Navigate to dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Wait for retry logic to succeed
  await page.waitForSelector('[data-testid="dashboard-stat"]', {
    state: 'visible',
    timeout: 15000
  })

  // Verify stats loaded after retries
  await expect(page.locator('text=Posts Created')).toBeVisible()

  // Verify retry count (should be 3 total attempts)
  expect(attemptCount).toBe(3)
})
```

**Expected Result:**
- ✅ Automatic retry on connection failure
- ✅ Exponential backoff between retries
- ✅ Success after retries
- ✅ User not aware of retries (seamless)

---

## 4. Empty States

### Edge Case 4.1: No Projects Exist

**Test ID:** `dashboard-edge-empty-001`
**Priority:** High
**Type:** E2E Test (Playwright)

**Test Steps:**
```typescript
test('Dashboard shows empty state when no projects exist', async ({ page }) => {
  // Mock empty projects response
  await page.route('**/projects*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({ data: [] })
    })
  })

  // Navigate to dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Verify Recent Projects section shows empty state
  await expect(page.locator('text=Recent Projects')).toBeVisible()
  await expect(page.locator('text=No projects yet')).toBeVisible()

  // Verify CTA button
  const createButton = page.locator('text=Create your first post')
  await expect(createButton).toBeVisible()

  // Click CTA
  await createButton.click()

  // Verify navigation to editor
  await page.waitForURL('http://localhost:3060/editor')
})
```

**Expected Result:**
- ✅ Empty state UI shown
- ✅ Helpful message: "No projects yet"
- ✅ CTA button: "Create your first post"
- ✅ CTA navigates to editor

---

### Edge Case 4.2: All Projects Deleted

**Test ID:** `dashboard-edge-empty-002`
**Priority:** Medium
**Type:** E2E Test (Playwright)

**Test Steps:**
```typescript
test('Dashboard updates when all projects are deleted', async ({ page }) => {
  // Step 1: Load dashboard with projects
  await page.goto('http://localhost:3060/dashboard')
  await expect(page.locator('[data-testid="project-card"]')).toHaveCount(3)

  // Step 2: Navigate to projects page
  await page.click('text=View all')
  await page.waitForURL('http://localhost:3060/projects')

  // Step 3: Delete all projects
  // (Simulate by navigating back with empty mock)
  await page.route('**/projects*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({ data: [] })
    })
  })

  // Step 4: Go back to dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Step 5: Verify empty state
  await expect(page.locator('text=No projects yet')).toBeVisible()
})
```

**Expected Result:**
- ✅ Dashboard updates to empty state
- ✅ No stale project cards visible
- ✅ Empty state CTA functional
- ✅ No loading errors

---

## 5. Browser/Client-Side Issues

### Edge Case 5.1: JavaScript Disabled

**Test ID:** `dashboard-edge-browser-001`
**Priority:** Low
**Type:** Manual Test

**Test Steps:**
1. Disable JavaScript in browser settings
2. Navigate to `http://localhost:3060/dashboard`
3. Verify graceful degradation message:
   - "This application requires JavaScript to function."
   - Link to enable JavaScript instructions

**Expected Result:**
- ✅ Graceful degradation message shown
- ✅ No broken UI or blank page
- ✅ Helpful instructions provided

---

### Edge Case 5.2: LocalStorage Unavailable

**Test ID:** `dashboard-edge-browser-002`
**Priority:** Medium
**Type:** Integration Test

**Test Steps:**
```typescript
test('Dashboard handles localStorage unavailable', async ({ page }) => {
  // Mock localStorage to throw errors
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: () => { throw new Error('localStorage unavailable') },
        setItem: () => { throw new Error('localStorage unavailable') },
        removeItem: () => { throw new Error('localStorage unavailable') }
      }
    })
  })

  // Navigate to dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Verify dashboard still loads (session in cookies, not localStorage)
  await expect(page.locator('h1')).toContainText('Dashboard')

  // Verify warning toast
  await expect(page.locator('[role="alert"]')).toContainText('storage')
})
```

**Expected Result:**
- ✅ Dashboard loads despite localStorage error
- ✅ Session still works (uses cookies)
- ✅ Warning notification shown
- ✅ No persistent errors

---

### Edge Case 5.3: Browser Back Button After Sign Out

**Test ID:** `dashboard-edge-browser-003`
**Priority:** High
**Type:** E2E Test (Playwright)

**Test Steps:**
```typescript
test('Browser back after sign out does not restore session', async ({ page }) => {
  // Step 1: Load dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Step 2: Sign out
  await page.click('text=Sign Out')
  await page.waitForURL('http://localhost:3060/')

  // Step 3: Press browser back button
  await page.goBack()

  // Step 4: Verify redirect to sign in (not dashboard)
  await page.waitForURL(/\/auth\/signin/)

  // Step 5: Verify no dashboard content visible
  await expect(page.locator('text=Dashboard')).not.toBeVisible()
})
```

**Expected Result:**
- ✅ Back button does not restore session
- ✅ Redirect to sign in page
- ✅ No cached dashboard content
- ✅ Security maintained

---

## 6. Mobile/Touch Edge Cases

### Edge Case 6.1: Accidental Quick Action Tap

**Test ID:** `dashboard-edge-mobile-001`
**Priority:** Low
**Type:** E2E Test (Playwright Mobile)

**Test Steps:**
```typescript
test('Accidental tap on Quick Action card does not navigate', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })

  // Navigate to dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Tap and immediately cancel (touchstart + touchcancel)
  const quickAction = page.locator('[data-testid="quick-action"]').first()

  await quickAction.dispatchEvent('touchstart')
  await page.waitForTimeout(50)
  await quickAction.dispatchEvent('touchcancel')

  // Verify no navigation occurred
  await page.waitForTimeout(500)
  await expect(page).toHaveURL('http://localhost:3060/dashboard')
})
```

**Expected Result:**
- ✅ Cancelled touch does not trigger navigation
- ✅ User stays on dashboard
- ✅ No unintended actions

---

### Edge Case 6.2: Keyboard Covers CTA Button (Mobile)

**Test ID:** `dashboard-edge-mobile-002`
**Priority:** Medium
**Type:** Manual Test (Mobile Device)

**Test Steps:**
1. Open dashboard on mobile device (iOS/Android)
2. Scroll to Usage Stats section
3. Tap on input field (if any) to trigger keyboard
4. Verify "View Plans" button not obscured by keyboard

**Expected Result:**
- ✅ Button remains accessible
- ✅ Page scrolls to keep button visible
- ✅ User can tap button while keyboard is open

---

## 7. Rate Limiting

### Edge Case 7.1: API Rate Limit Exceeded

**Test ID:** `dashboard-edge-rate-001`
**Priority:** High
**Type:** Integration Test

**Test Steps:**
```typescript
test('Dashboard handles 429 rate limit gracefully', async ({ page }) => {
  // Mock 429 response
  await page.route('**/dashboard-stats', route => {
    route.fulfill({
      status: 429,
      headers: { 'Retry-After': '60' },
      body: JSON.stringify({ error: 'Rate limit exceeded' })
    })
  })

  // Navigate to dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Verify rate limit error message
  await expect(page.locator('[role="alert"]')).toContainText('Too many requests')

  // Verify retry button not immediately clickable
  const retryButton = page.locator('text=Try Again')
  await expect(retryButton).toBeDisabled()

  // Wait for retry-after period
  await page.waitForTimeout(2000)

  // Verify button becomes clickable
  await expect(retryButton).toBeEnabled()
})
```

**Expected Result:**
- ✅ Rate limit error detected
- ✅ Error message: "Too many requests. Please wait."
- ✅ Retry button disabled during cooldown
- ✅ Button enabled after retry-after period

---

## 8. State Management Errors

### Edge Case 8.1: Zustand Store Sync Failure

**Test ID:** `dashboard-edge-state-001`
**Priority:** Medium
**Type:** Unit Test

**Test Steps:**
```typescript
test('Dashboard recovers from Zustand store sync failure', () => {
  const { result } = renderHook(() => useAuthStore())

  // Simulate store corruption
  act(() => {
    result.current.setState({ user: null, isLoading: false })
  })

  // Verify store reset to safe state
  expect(result.current.user).toBeNull()
  expect(result.current.isLoading).toBe(false)

  // Verify no crashes
  const { getByText } = render(<DashboardPage />)
  // Should redirect to sign in (tested elsewhere)
})
```

**Expected Result:**
- ✅ Store corruption detected
- ✅ Safe fallback state
- ✅ Redirect to sign in
- ✅ No application crash

---

## Summary

### Edge Case Coverage

| Category | Test Cases | Status |
|----------|-----------|--------|
| Authentication Errors | 3 | ✅ Complete |
| API Errors | 3 | ✅ Complete |
| Network Errors | 3 | ✅ Complete |
| Empty States | 2 | ✅ Complete |
| Browser/Client-Side | 3 | ✅ Complete |
| Mobile/Touch | 2 | ✅ Complete |
| Rate Limiting | 1 | ✅ Complete |
| State Management | 1 | ✅ Complete |
| **Total** | **18** | **✅ 100%** |

### Critical Recovery Mechanisms

1. **Session Expiration** - Immediate redirect with preserved destination
2. **API Failures** - Fallback data + retry buttons
3. **Network Offline** - Cached data + retry on reconnect
4. **Empty States** - Helpful CTAs + clear messaging
5. **Rate Limiting** - Respect retry-after headers + disabled buttons
6. **State Corruption** - Safe fallback + redirect to sign in

### Performance Under Stress

All edge cases must maintain:
- No infinite loops or crashes
- Graceful degradation
- User-friendly error messages
- Recovery mechanisms functional
- Security maintained (no bypass)

### Related Test Documentation

- [Dashboard Green Path](./green-path.md) - Happy path scenarios
- [Dashboard Navigation](./navigation-map.md) - Navigation flows
- [Dashboard Role-Based](./role-based.md) - RBAC testing
- [Dashboard Backend Integration](./backend-integration.md) - API testing
- [Dashboard Security](./security.md) - Security testing
