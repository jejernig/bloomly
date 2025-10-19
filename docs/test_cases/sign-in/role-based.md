# Sign In Page - Role-Based Access Control (RBAC)

## Overview

This document defines role-based access control testing for the Sign In page (`/auth/signin`). Since Sign In is a public authentication page, RBAC is minimal - the primary concern is preventing authenticated users from accessing the page and ensuring proper redirect behavior.

**Test Priority:** High (Authentication flow security)
**Access Level:** Public (unauthenticated users only)
**Framework:** Maestro + Playwright

---

## Access Control Matrix

| User Role | Can Access Page | Expected Behavior | Redirect Target | HTTP Status |
|-----------|----------------|-------------------|-----------------|-------------|
| Unauthenticated User | ✅ Yes | Display Sign In form | N/A | 200 OK |
| Free Tier User | ❌ No | Auto-redirect to Dashboard | `/dashboard` | 302 Redirect |
| Professional Tier User | ❌ No | Auto-redirect to Dashboard | `/dashboard` | 302 Redirect |
| Enterprise Tier User | ❌ No | Auto-redirect to Dashboard | `/dashboard` | 302 Redirect |
| Admin User | ❌ No | Auto-redirect to Dashboard | `/dashboard` | 302 Redirect |
| Suspended User | ⚠️ Conditional | Allow access to Sign In (but authentication fails) | N/A | 200 OK |
| Expired Session User | ✅ Yes | Display Sign In form with "Session expired" message | N/A | 200 OK |

---

## Test Scenarios by Role

### Role 1: Unauthenticated User (No Session)

**Expected Behavior:** Full access to Sign In page, can submit form

**Test:**

```yaml
appId: com.bloomly.web
---
# Unauthenticated User Access

- launchApp
- evalScript:
    label: Clear session
    script: |
      localStorage.removeItem('supabase.auth.token');
      sessionStorage.clear();

- evalScript:
    script: |
      window.location.href = '/auth/signin';

# Verify page loads
- extendedWaitUntil:
    visible: "Sign in to your account"
    timeout: 3000
- assertVisible:
    id: "email-input"
- assertVisible:
    id: "password-input"
- assertVisible:
    text: "Sign In"

# Verify can submit form
- tapOn:
    id: "email-input"
- inputText: "test@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "TestPassword123!"
- tapOn:
    text: "Sign In"
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 10000
```

**Acceptance Criteria:**
- ✅ Sign In form displays without restrictions
- ✅ Email and password fields are enabled
- ✅ Submit button is enabled
- ✅ No redirect occurs on page load
- ✅ Can successfully authenticate

---

### Role 2: Free Tier User (Authenticated)

**Expected Behavior:** Auto-redirect to Dashboard immediately

**Test:**

```yaml
appId: com.bloomly.web
---
# Free Tier User - Auto Redirect

# First, create session (sign in as Free tier user)
- launchApp
- tapOn:
    text: "Sign In"
- tapOn:
    id: "email-input"
- inputText: "free-user@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "TestPassword123!"
- tapOn:
    text: "Sign In"
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 10000

# Verify user is Free tier
- evalScript:
    label: Check user tier
    script: |
      const user = JSON.parse(localStorage.getItem('supabase.auth.user') || '{}');
      if (user.user_metadata?.subscription_tier !== 'free') {
        throw new Error('Expected Free tier user');
      }

# Attempt to navigate to Sign In page
- evalScript:
    script: |
      window.location.href = '/auth/signin';

# Should immediately redirect to dashboard (no flash of Sign In form)
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 2000
- assertNotVisible: "Sign in to your account"
- assertVisible: "My Projects"
```

**Acceptance Criteria:**
- ✅ Redirect occurs within 500ms
- ✅ No flash of Sign In form
- ✅ Dashboard loads with Free tier features visible
- ✅ URL changes to `/dashboard`

---

### Role 3: Professional Tier User (Authenticated)

**Expected Behavior:** Auto-redirect to Dashboard immediately

**Test:**

```yaml
appId: com.bloomly.web
---
# Professional Tier User - Auto Redirect

# Sign in as Professional tier user
- launchApp
- tapOn:
    text: "Sign In"
- tapOn:
    id: "email-input"
- inputText: "pro-user@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "TestPassword123!"
- tapOn:
    text: "Sign In"
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 10000

# Verify user is Professional tier
- evalScript:
    label: Check user tier
    script: |
      const user = JSON.parse(localStorage.getItem('supabase.auth.user') || '{}');
      if (user.user_metadata?.subscription_tier !== 'professional') {
        throw new Error('Expected Professional tier user');
      }

# Attempt to navigate to Sign In page
- evalScript:
    script: |
      window.location.href = '/auth/signin';

# Should immediately redirect to dashboard
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 2000
- assertNotVisible: "Sign in to your account"
```

**Acceptance Criteria:**
- ✅ Redirect occurs within 500ms
- ✅ Dashboard loads with Professional tier features (brand kits, analytics)
- ✅ "Upgrade" button not visible (already Professional)

---

### Role 4: Enterprise Tier User (Authenticated)

**Expected Behavior:** Auto-redirect to Dashboard immediately

**Test:**

```yaml
# Enterprise Tier User - Auto Redirect
- launchApp
- tapOn:
    text: "Sign In"
- tapOn:
    id: "email-input"
- inputText: "enterprise-user@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "TestPassword123!"
- tapOn:
    text: "Sign In"
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 10000

# Attempt to navigate to Sign In page
- evalScript:
    script: |
      window.location.href = '/auth/signin';

# Should immediately redirect to dashboard
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 2000
- assertNotVisible: "Sign in to your account"
- assertVisible: "Team Members" # Enterprise-only feature
```

**Acceptance Criteria:**
- ✅ Redirect occurs within 500ms
- ✅ Dashboard loads with Enterprise tier features (team collaboration, unlimited projects)

---

### Role 5: Admin User (Authenticated)

**Expected Behavior:** Auto-redirect to Dashboard (admin dashboard if different)

**Test:**

```yaml
# Admin User - Auto Redirect
- launchApp
- tapOn:
    text: "Sign In"
- tapOn:
    id: "email-input"
- inputText: "admin@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "AdminPassword123!"
- tapOn:
    text: "Sign In"
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 10000

# Verify admin privileges
- evalScript:
    label: Check admin role
    script: |
      const user = JSON.parse(localStorage.getItem('supabase.auth.user') || '{}');
      if (user.user_metadata?.role !== 'admin') {
        throw new Error('Expected Admin user');
      }

# Attempt to navigate to Sign In page
- evalScript:
    script: |
      window.location.href = '/auth/signin';

# Should immediately redirect
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 2000
- assertNotVisible: "Sign in to your account"
```

**Acceptance Criteria:**
- ✅ Redirect occurs within 500ms
- ✅ Admin dashboard loads (if separate from user dashboard)
- ✅ Admin-specific features visible (user management, analytics)

---

### Role 6: Suspended User (Special Case)

**Expected Behavior:** Can access Sign In page, but authentication fails with suspension message

**Test:**

```yaml
# Suspended User - Access Sign In but Auth Fails
- launchApp
- evalScript:
    label: Clear session
    script: |
      localStorage.removeItem('supabase.auth.token');

- tapOn:
    text: "Sign In"
- tapOn:
    id: "email-input"
- inputText: "suspended-user@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "TestPassword123!"
- tapOn:
    text: "Sign In"

# Should fail with suspension message
- extendedWaitUntil:
    visible: "Your account has been suspended"
    timeout: 5000
- assertVisible: "Contact support@bloomly.io"
- assertNotVisible: "Dashboard"
```

**Acceptance Criteria:**
- ✅ Sign In page loads (no redirect)
- ✅ Form submission allowed
- ✅ Authentication fails with suspension message
- ✅ No session created
- ✅ User cannot access application

---

### Role 7: Expired Session User (Special Case)

**Expected Behavior:** Can access Sign In page, session expired message displayed

**Test:**

```yaml
# Expired Session User
- launchApp
- evalScript:
    label: Set expired session token
    script: |
      localStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'expired_token',
        refresh_token: 'expired_refresh',
        expires_at: 1609459200 // Past timestamp
      }));

- evalScript:
    script: |
      window.location.href = '/auth/signin';

# Should display session expired message
- extendedWaitUntil:
    visible: "Your session has expired"
    timeout: 3000
- assertVisible: "Please sign in again"
- assertVisible:
    id: "email-input"
```

**Acceptance Criteria:**
- ✅ Sign In page loads
- ✅ "Session expired" message displayed
- ✅ Expired session token cleared
- ✅ User can sign in normally

---

## Role-Based Features

### Feature 1: No Role-Specific UI on Sign In Page

**Behavior:** Sign In page displays identically for all unauthenticated users (no personalization)

**Test:**

```typescript
test('Sign In page has no role-specific UI', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  // Check for standard elements only
  await expect(page.locator('text=Sign in to your account')).toBeVisible();
  await expect(page.locator('#email-input')).toBeVisible();
  await expect(page.locator('#password-input')).toBeVisible();

  // No tier-specific messaging
  await expect(page.locator('text=Professional')).not.toBeVisible();
  await expect(page.locator('text=Enterprise')).not.toBeVisible();
  await expect(page.locator('text=Admin')).not.toBeVisible();
});
```

---

### Feature 2: Tier-Specific Redirect After Sign In

**Behavior:** After successful sign in, users redirect to appropriate dashboard based on tier

```typescript
test('Free tier redirects to standard dashboard', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'free-user@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Free tier redirects to /dashboard (standard)
  await expect(page).toHaveURL(/\/dashboard/);

  // Verify Free tier UI elements
  const upgradeButton = page.locator('text=Upgrade to Professional');
  await expect(upgradeButton).toBeVisible();
});

test('Professional tier redirects to standard dashboard', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'pro-user@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Professional tier redirects to /dashboard (standard)
  await expect(page).toHaveURL(/\/dashboard/);

  // Verify Professional tier UI elements
  const brandKitsButton = page.locator('text=Brand Kits');
  await expect(brandKitsButton).toBeVisible();
});

test('Admin redirects to admin dashboard', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'admin@bloomly.io');
  await page.fill('#password-input', 'AdminPassword123!');
  await page.click('text=Sign In');

  // Admin may redirect to /admin/dashboard (if separate)
  await expect(page).toHaveURL(/\/(admin\/)?dashboard/);

  // Verify admin UI elements
  const userManagement = page.locator('text=User Management');
  await expect(userManagement).toBeVisible();
});
```

---

## Backend API Security

### Endpoint: POST `/auth/v1/token?grant_type=password`

**Access Control:** Public (no authentication required)
**Rate Limiting:** 10 requests per 5 minutes per IP
**Response Codes:**
- 200: Successful authentication
- 400: Invalid credentials, email not verified
- 403: Account locked/suspended
- 429: Rate limit exceeded
- 503: Service unavailable

**Security Test:**

```typescript
test('Supabase Auth API rate limiting', async ({ page }) => {
  // Attempt 11 sign in requests in rapid succession
  for (let i = 0; i < 11; i++) {
    await page.goto('http://localhost:3060/auth/signin');
    await page.fill('#email-input', 'test@bloomly.io');
    await page.fill('#password-input', 'WrongPassword');
    await page.click('text=Sign In');
    await page.waitForTimeout(200);
  }

  // 11th request should be rate limited
  const rateLimitMessage = page.locator('text=Too many login attempts');
  await expect(rateLimitMessage).toBeVisible();
});

test('Supabase Auth returns 403 for suspended user', async ({ page }) => {
  await page.route('**/auth/v1/token**', async (route) => {
    await route.fulfill({
      status: 403,
      body: JSON.stringify({
        error: 'Account suspended',
        error_description: 'Your account has been suspended'
      })
    });
  });

  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'suspended-user@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  const suspensionMessage = page.locator('text=Your account has been suspended');
  await expect(suspensionMessage).toBeVisible();
});
```

---

## Session Management

### Session Creation by Tier

**Behavior:** All tiers receive identical session structure from Supabase Auth

```typescript
interface SupabaseSession {
  access_token: string;
  refresh_token: string;
  expires_in: number; // 3600 seconds (1 hour)
  token_type: 'bearer';
  user: {
    id: string;
    email: string;
    user_metadata: {
      subscription_tier: 'free' | 'professional' | 'enterprise';
      role?: 'admin';
    };
  };
}
```

**Test:**

```typescript
test('Free tier session has correct structure', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'free-user@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  const session = await page.evaluate(() => {
    return JSON.parse(localStorage.getItem('supabase.auth.token') || '{}');
  });

  expect(session.user.user_metadata.subscription_tier).toBe('free');
  expect(session.access_token).toBeTruthy();
  expect(session.refresh_token).toBeTruthy();
});

test('Professional tier session has correct structure', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'pro-user@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  const session = await page.evaluate(() => {
    return JSON.parse(localStorage.getItem('supabase.auth.token') || '{}');
  });

  expect(session.user.user_metadata.subscription_tier).toBe('professional');
});
```

---

## Summary

**Total Roles Tested:** 7
**RBAC Complexity:** Low (public page with authenticated user redirect)
**Test Priority:** High (Authentication is critical security boundary)

### Critical RBAC Tests

1. ✅ Unauthenticated users can access Sign In page
2. ✅ Authenticated users (all tiers) auto-redirect to dashboard
3. ✅ Suspended users can access Sign In but authentication fails
4. ✅ Expired session users see "Session expired" message
5. ✅ No role-specific UI on Sign In page
6. ✅ Tier-specific redirect after successful sign in
7. ✅ Backend API rate limiting enforced

### Test Execution

```bash
# Run RBAC tests
maestro test docs/test_cases/sign-in/role-based.md

# Run Playwright RBAC tests
npm run test:e2e tests/e2e/auth/signin-rbac.spec.ts
```

### Dependencies

- Supabase Auth session management
- Test users for each tier (free, professional, enterprise, admin, suspended)
- Next.js middleware for protected route checks
- useAuthStore (Zustand) for session state management
