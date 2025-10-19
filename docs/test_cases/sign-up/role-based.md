# Sign Up Page - Role-Based Access Control (RBAC)

## Overview

This document contains role-based access control testing for the Sign Up page. While the page is public, different user types and authentication states require different behaviors.

**Page:** `/auth/signup`
**Access Level:** Public (with conditional redirects)
**Test Priority:** Medium

---

## Access Control Matrix

| User Type | Can Access Signup Page | Behavior |
|-----------|------------------------|----------|
| Unauthenticated User | ✅ Yes | Full access to signup form |
| Free Tier (Authenticated) | ❌ No | Auto-redirect to `/dashboard` |
| Professional Tier (Authenticated) | ❌ No | Auto-redirect to `/dashboard` |
| Enterprise Tier (Authenticated) | ❌ No | Auto-redirect to `/dashboard` |
| Admin (Authenticated) | ❌ No | Auto-redirect to `/dashboard` |
| Suspended User | ⚠️ Partial | Can access, but signup will fail at API level |
| Expired Session User | ✅ Yes | Can access (session cleared) |

---

## Role Scenario 1: Unauthenticated User

**User Type:** No active session
**Expected Behavior:** Full access to signup form

### Test 1.1: Complete Signup Flow

```typescript
import { test, expect } from '@playwright/test';

test('Unauthenticated user can sign up', async ({ page }) => {
  // Clear any existing session
  await page.context().clearCookies();
  await page.evaluate(() => localStorage.clear());

  await page.goto('http://localhost:3060/auth/signup');

  // Verify page loads
  await expect(page.locator('h1')).toContainText('Create your account');

  // Verify form visible
  await expect(page.locator('#email-input')).toBeVisible();
  await expect(page.locator('#password-input')).toBeVisible();
  await expect(page.locator('#confirm-password-input')).toBeVisible();
  await expect(page.locator('#tier-select')).toBeVisible();
  await expect(page.locator('#accept-terms-checkbox')).toBeVisible();

  // Complete signup
  await page.fill('#email-input', 'unauth@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Verify redirect to verification page
  await page.waitForURL(/\/auth\/verify-email/);
  expect(page.url()).toContain('email=unauth@bloomly.io');
});
```

**Expected Result:**
- User can access signup page
- All form fields visible and editable
- Signup submission succeeds
- User redirected to email verification page

---

## Role Scenario 2: Free Tier User (Authenticated)

**User Type:** Active Free tier subscription
**Expected Behavior:** Auto-redirect to dashboard

### Test 2.1: Free Tier User Auto-Redirect

```typescript
test('Free tier user cannot access signup', async ({ page }) => {
  // Sign in as Free tier user
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'freetier@bloomly.io');
  await page.fill('#password-input', 'FreeTierPassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  // Attempt to access signup page
  await page.goto('http://localhost:3060/auth/signup');

  // Verify auto-redirect to dashboard
  await page.waitForURL(/\/dashboard/);
  expect(page.url()).toBe('http://localhost:3060/dashboard');

  // Verify toast message
  await expect(page.locator('[role="alert"]')).toContainText(
    'You are already signed in'
  );

  // Verify signup form not visible
  await expect(page.locator('#email-input')).not.toBeVisible();
});
```

**Expected Result:**
- Free tier user redirected to dashboard immediately
- Toast notification displayed
- Signup form never rendered

---

### Test 2.2: Free Tier User Session Persistence

```typescript
test('Free tier session persists across page reloads', async ({ page }) => {
  // Sign in as Free tier user
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'freetier@bloomly.io');
  await page.fill('#password-input', 'FreeTierPassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  // Refresh page
  await page.reload();

  // Attempt to access signup via URL bar
  await page.goto('http://localhost:3060/auth/signup');

  // Verify still redirected (session persisted)
  await page.waitForURL(/\/dashboard/);
  expect(page.url()).toBe('http://localhost:3060/dashboard');
});
```

**Expected Result:**
- Session persists across page reloads
- Signup page redirect still enforced
- No flash of signup form content

---

## Role Scenario 3: Professional Tier User (Authenticated)

**User Type:** Active Professional tier subscription
**Expected Behavior:** Auto-redirect to dashboard

### Test 3.1: Professional Tier User Auto-Redirect

```typescript
test('Professional tier user cannot access signup', async ({ page }) => {
  // Sign in as Professional tier user
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'protier@bloomly.io');
  await page.fill('#password-input', 'ProTierPassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  // Verify Professional tier features visible
  await expect(page.locator('text=100 AI generations/month')).toBeVisible();

  // Attempt to access signup
  await page.goto('http://localhost:3060/auth/signup');

  // Verify redirect
  await page.waitForURL(/\/dashboard/);
  expect(page.url()).toBe('http://localhost:3060/dashboard');
});
```

**Expected Result:**
- Professional tier user redirected to dashboard
- No tier downgrade allowed via signup page
- Professional features remain accessible

---

## Role Scenario 4: Enterprise Tier User (Authenticated)

**User Type:** Active Enterprise tier subscription
**Expected Behavior:** Auto-redirect to dashboard

### Test 4.1: Enterprise Tier User Auto-Redirect

```typescript
test('Enterprise tier user cannot access signup', async ({ page }) => {
  // Sign in as Enterprise tier user
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'enterprise@bloomly.io');
  await page.fill('#password-input', 'EnterpriseTierPassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  // Verify Enterprise features visible
  await expect(page.locator('text=Unlimited AI generations')).toBeVisible();

  // Attempt to access signup
  await page.goto('http://localhost:3060/auth/signup');

  // Verify redirect
  await page.waitForURL(/\/dashboard/);
  expect(page.url()).toBe('http://localhost:3060/dashboard');
});
```

**Expected Result:**
- Enterprise tier user redirected to dashboard
- Enterprise features preserved
- No tier change via signup page

---

## Role Scenario 5: Admin User (Authenticated)

**User Type:** Admin role with elevated privileges
**Expected Behavior:** Auto-redirect to dashboard (admins use regular signup if needed)

### Test 5.1: Admin User Auto-Redirect

```typescript
test('Admin user cannot access signup', async ({ page }) => {
  // Sign in as Admin
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'admin@bloomly.io');
  await page.fill('#password-input', 'AdminPassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  // Verify admin features visible
  await expect(page.locator('text=Admin Panel')).toBeVisible();

  // Attempt to access signup
  await page.goto('http://localhost:3060/auth/signup');

  // Verify redirect
  await page.waitForURL(/\/dashboard/);
  expect(page.url()).toBe('http://localhost:3060/dashboard');

  // Verify admin features still accessible
  await expect(page.locator('text=Admin Panel')).toBeVisible();
});
```

**Expected Result:**
- Admin user redirected to dashboard
- Admin privileges maintained
- Admin panel accessible

---

### Test 5.2: Admin Cannot Create Duplicate Account

```typescript
test('Admin cannot create second account via signup', async ({ page }) => {
  // Sign in as Admin
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'admin@bloomly.io');
  await page.fill('#password-input', 'AdminPassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  // Sign out
  await page.click('text=Sign Out');

  // Attempt to sign up with same email
  await page.goto('http://localhost:3060/auth/signup');
  await page.fill('#email-input', 'admin@bloomly.io');
  await page.fill('#password-input', 'NewAdminPassword123!');
  await page.fill('#confirm-password-input', 'NewAdminPassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Verify error
  await expect(page.locator('[role="alert"]')).toContainText(
    'An account with this email already exists'
  );
});
```

**Expected Result:**
- Duplicate email detected
- Error message displayed
- Admin account not duplicated

---

## Role Scenario 6: Suspended User

**User Type:** Account suspended due to ToS violation
**Expected Behavior:** Can access signup page (for new account) but old account suspended

### Test 6.1: Suspended User Can Access Signup

```typescript
test('Suspended user can access signup page', async ({ page }) => {
  // Clear session (simulating suspended user signing out)
  await page.context().clearCookies();
  await page.evaluate(() => localStorage.clear());

  await page.goto('http://localhost:3060/auth/signup');

  // Verify page loads
  await expect(page.locator('h1')).toContainText('Create your account');

  // Attempt signup with new email
  await page.fill('#email-input', 'newsuspended@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Verify new account creation succeeds
  await page.waitForURL(/\/auth\/verify-email/);
});
```

**Expected Result:**
- Suspended user can access signup page
- New email address can be registered
- Old suspended account unaffected

---

### Test 6.2: Suspended User Cannot Reactivate Via Signup

```typescript
test('Suspended user cannot reactivate suspended email', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  // Attempt signup with suspended email
  await page.fill('#email-input', 'suspended@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Verify error
  await expect(page.locator('[role="alert"]')).toContainText(
    'An account with this email already exists'
  );

  // Verify contact support message
  await expect(page.locator('text=Contact support for account recovery')).toBeVisible();
});
```

**Expected Result:**
- Suspended email cannot be reused
- Error message with support link
- Account reactivation requires support intervention

---

## Role Scenario 7: Expired Session User

**User Type:** User with expired authentication session
**Expected Behavior:** Full access to signup (session cleared, treated as unauthenticated)

### Test 7.1: Expired Session User Can Sign Up

```typescript
test('Expired session user can access signup', async ({ page }) => {
  // Simulate expired session
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'expired@bloomly.io');
  await page.fill('#password-input', 'ExpiredPassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  // Simulate session expiry (mock localStorage)
  await page.evaluate(() => {
    const session = JSON.parse(localStorage.getItem('supabase.auth.token') || '{}');
    session.expires_at = Math.floor(Date.now() / 1000) - 3600; // 1 hour ago
    localStorage.setItem('supabase.auth.token', JSON.stringify(session));
  });

  // Navigate to protected route (triggers expiry check)
  await page.goto('http://localhost:3060/dashboard');

  // Verify redirect to sign in
  await page.waitForURL(/\/auth\/signin/);

  // User decides to create new account instead
  await page.click('text=Sign up');

  // Verify signup page accessible
  await expect(page.locator('h1')).toContainText('Create your account');

  // Verify new signup works
  await page.fill('#email-input', 'newexpired@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  await page.waitForURL(/\/auth\/verify-email/);
});
```

**Expected Result:**
- Expired session treated as unauthenticated
- Signup page fully accessible
- New account creation succeeds

---

## Middleware Authentication Check

### Implementation

```typescript
// src/middleware.ts
import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  const res = NextResponse.next();
  const supabase = createMiddlewareClient({ req: request, res });

  const {
    data: { session },
  } = await supabase.auth.getSession();

  // Redirect authenticated users away from auth pages
  const authPages = ['/auth/signin', '/auth/signup', '/auth/forgot-password'];
  const isAuthPage = authPages.some(page => request.nextUrl.pathname.startsWith(page));

  if (session && isAuthPage) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return res;
}

export const config = {
  matcher: ['/auth/:path*']
};
```

### Test: Middleware Redirect

```typescript
test('Middleware redirects authenticated users', async ({ page }) => {
  // Sign in
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'middleware@bloomly.io');
  await page.fill('#password-input', 'MiddlewarePassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  // Verify middleware redirects all auth pages
  const authPages = [
    '/auth/signin',
    '/auth/signup',
    '/auth/forgot-password'
  ];

  for (const authPage of authPages) {
    await page.goto(`http://localhost:3060${authPage}`);

    // Verify redirect to dashboard
    await page.waitForURL(/\/dashboard/);
    expect(page.url()).toBe('http://localhost:3060/dashboard');
  }
});
```

---

## RBAC Edge Cases

### Edge Case 1: Race Condition - Session Expiry During Signup

```typescript
test('Session expires during form filling', async ({ page }) => {
  // Sign in
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'race@bloomly.io');
  await page.fill('#password-input', 'RacePassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  // Navigate to signup (will be redirected)
  await page.goto('http://localhost:3060/auth/signup');
  await page.waitForURL(/\/dashboard/);

  // Sign out
  await page.click('text=Sign Out');

  // Now on signup page
  await page.goto('http://localhost:3060/auth/signup');

  // Start filling form
  await page.fill('#email-input', 'newrace@bloomly.io');

  // Simulate session expiry during form filling (edge case)
  await page.evaluate(() => {
    localStorage.removeItem('supabase.auth.token');
  });

  // Continue filling form
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Verify signup still succeeds (no session required for signup)
  await page.waitForURL(/\/auth\/verify-email/);
});
```

**Expected Result:**
- Session expiry during signup doesn't break flow
- Signup succeeds (no session required)
- User treated as unauthenticated

---

### Edge Case 2: Multiple Tabs - Sign In One Tab, Signup Another

```typescript
test('Multiple tabs session sync', async ({ context }) => {
  const page1 = await context.newPage();
  const page2 = await context.newPage();

  // Page 1: Navigate to signup
  await page1.goto('http://localhost:3060/auth/signup');
  await expect(page1.locator('h1')).toContainText('Create your account');

  // Page 2: Sign in
  await page2.goto('http://localhost:3060/auth/signin');
  await page2.fill('#email-input', 'multitab@bloomly.io');
  await page2.fill('#password-input', 'MultiTabPassword123!');
  await page2.click('text=Sign In');

  await page2.waitForURL(/\/dashboard/);

  // Refresh Page 1 (should now redirect)
  await page1.reload();

  // Verify Page 1 redirected to dashboard
  await page1.waitForURL(/\/dashboard/);
  expect(page1.url()).toBe('http://localhost:3060/dashboard');

  await page1.close();
  await page2.close();
});
```

**Expected Result:**
- Session syncs across tabs
- Signup page redirects after sign in on another tab
- Both tabs show dashboard after refresh

---

## Summary

**Total RBAC Tests:** 12

### Role Coverage
✅ Unauthenticated user (full access)
✅ Free tier user (redirect)
✅ Professional tier user (redirect)
✅ Enterprise tier user (redirect)
✅ Admin user (redirect)
✅ Suspended user (partial access, cannot reuse email)
✅ Expired session user (full access)

### Key RBAC Rules
1. **Unauthenticated users**: Full signup access
2. **Authenticated users (all tiers)**: Auto-redirect to dashboard
3. **Suspended users**: Can sign up with new email, cannot reactivate old email
4. **Expired sessions**: Treated as unauthenticated
5. **Middleware enforcement**: Server-side redirect before page render

### Test Execution

```bash
# Run all RBAC tests
npm run test:e2e tests/e2e/auth/signup-rbac.spec.ts

# Run specific role tests
npm run test:e2e tests/e2e/auth/signup-rbac.spec.ts -- --grep "Free tier"

# Run edge case tests
npm run test:e2e tests/e2e/auth/signup-rbac.spec.ts -- --grep "Edge Case"
```

### Dependencies
- Next.js Middleware (authentication check)
- Supabase Auth (session management)
- Zustand `useAuthStore` (client-side session state)
