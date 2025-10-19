# Sign In Page - Navigation Map

## Overview

This document maps all navigation paths, entry points, exit points, and URL behaviors for the Sign In page (`/auth/signin`). It validates routing logic, redirects, browser history, and navigation flows.

**Test Priority:** High (Critical authentication flow entry point)
**Framework:** Maestro + Playwright
**Related Pages:** Landing (`/`), Dashboard (`/dashboard`), Sign Up (`/auth/signup`), Forgot Password (`/auth/forgot-password`)

---

## Entry Points

Entry points represent all the ways users can arrive at the Sign In page.

| Entry Point | Source | Route | Auth State | Expected Behavior |
|-------------|--------|-------|------------|-------------------|
| Landing Page CTA | User clicks "Sign In" button on landing | `/` → `/auth/signin` | Unauthenticated | Navigate to Sign In |
| Direct URL | User types URL directly | `/auth/signin` | Unauthenticated | Load Sign In page |
| Deep Link | External link (email, marketing) | `/auth/signin` | Unauthenticated | Load Sign In page |
| Sign Up Redirect | User clicks "Already have account?" on signup | `/auth/signup` → `/auth/signin` | Unauthenticated | Navigate to Sign In |
| Password Reset Success | After password reset, click "Sign in" | `/auth/reset-password` → `/auth/signin` | Unauthenticated | Navigate to Sign In |
| Expired Session | Session expires, redirect to login | Any protected route → `/auth/signin` | Session expired | Redirect to Sign In with `redirect` param |
| Dashboard Logout | User clicks "Sign Out" on dashboard | `/dashboard` → `/auth/signin` | Logging out | Sign out, then navigate |
| Direct Access (Authenticated) | Authenticated user navigates to `/auth/signin` | `/auth/signin` | Authenticated | Auto-redirect to `/dashboard` |
| Browser Bookmark | User clicks bookmarked Sign In page | `/auth/signin` | Varies | Load or redirect based on auth state |
| 404 Redirect | User on 404 page, clicks "Go to Sign In" | `/404` → `/auth/signin` | Unauthenticated | Navigate to Sign In |

**Test Coverage:**

```yaml
appId: com.bloomly.web
---
# Test Entry Points

# Entry Point 1: Landing Page CTA
- launchApp
- tapOn:
    text: "Sign In"
- extendedWaitUntil:
    visible: "Sign in to your account"
    timeout: 3000
- assertVisible:
    id: "email-input"

# Entry Point 2: Direct URL
- evalScript:
    script: |
      window.location.href = '/auth/signin';
- extendedWaitUntil:
    visible: "Sign in to your account"
    timeout: 3000

# Entry Point 3: Sign Up Redirect
- evalScript:
    script: |
      window.location.href = '/auth/signup';
- extendedWaitUntil:
    visible: "Create your account"
    timeout: 3000
- tapOn:
    text: "Already have an account? Sign in"
- extendedWaitUntil:
    visible: "Sign in to your account"
    timeout: 3000
```

---

## Route Hierarchy

### Current Page Route

**Route:** `/auth/signin`
**Layout:** Auth layout (minimal header, no navigation)
**Access Control:** Public (unauthenticated users only)
**Redirect Rule:** If authenticated → `/dashboard`

### URL Parameters

| Parameter | Type | Purpose | Example | Validation |
|-----------|------|---------|---------|------------|
| `redirect` | string (optional) | Redirect after successful login | `/auth/signin?redirect=/projects` | Must be internal route |
| `email` | string (optional) | Pre-fill email field | `/auth/signin?email=user@example.com` | Valid email format |
| `error` | string (optional) | Display error message | `/auth/signin?error=session_expired` | Enum: session_expired, unauthorized |

**Test URL Parameter Handling:**

```typescript
// Playwright test
test('Redirect parameter after successful sign in', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin?redirect=/projects');

  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Should redirect to /projects, not /dashboard
  await expect(page).toHaveURL(/\/projects/);
});

test('Email parameter pre-fills email field', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin?email=test@bloomly.io');

  const emailValue = await page.inputValue('#email-input');
  expect(emailValue).toBe('test@bloomly.io');
});

test('Error parameter displays error message', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin?error=session_expired');

  const errorMessage = page.locator('text=Your session has expired. Please sign in again.');
  await expect(errorMessage).toBeVisible();
});
```

---

## Internal Navigation Flows

### Flow 1: Sign In → Dashboard (Success)

**Route:** `/auth/signin` → `/dashboard`
**Trigger:** Successful authentication
**Auth Change:** Unauthenticated → Authenticated

```mermaid
graph LR
    A[Sign In Page] -->|Submit valid credentials| B[Supabase Auth API]
    B -->|Success| C[Session Created]
    C -->|Redirect| D[Dashboard]
```

**Test:**

```yaml
- launchApp
- tapOn:
    text: "Sign In"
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
- assertVisible: "My Projects"

# Verify URL changed
- evalScript:
    script: |
      if (!window.location.pathname.includes('/dashboard')) {
        throw new Error('Should navigate to dashboard');
      }
```

---

### Flow 2: Sign In → Forgot Password

**Route:** `/auth/signin` → `/auth/forgot-password`
**Trigger:** Click "Forgot Password?" link
**Auth Change:** None (both public pages)

```mermaid
graph LR
    A[Sign In Page] -->|Click 'Forgot Password?'| B[Forgot Password Page]
    B -->|Click 'Back to Sign In'| A
```

**Test:**

```yaml
- launchApp
- tapOn:
    text: "Sign In"
- tapOn:
    text: "Forgot Password?"
- extendedWaitUntil:
    visible: "Reset your password"
    timeout: 3000
- assertVisible: "Enter your email address"

# Navigate back
- tapOn:
    text: "Back to Sign In"
- extendedWaitUntil:
    visible: "Sign in to your account"
    timeout: 3000
```

---

### Flow 3: Sign In → Sign Up

**Route:** `/auth/signin` → `/auth/signup`
**Trigger:** Click "Don't have an account? Sign up" link
**Auth Change:** None (both public pages)

```mermaid
graph LR
    A[Sign In Page] -->|Click 'Sign up'| B[Sign Up Page]
    B -->|Click 'Already have account?'| A
```

**Test:**

```yaml
- launchApp
- tapOn:
    text: "Sign In"
- tapOn:
    text: "Sign up"
- extendedWaitUntil:
    visible: "Create your account"
    timeout: 3000
- assertVisible: "Choose your plan"

# Navigate back
- tapOn:
    text: "Already have an account? Sign in"
- extendedWaitUntil:
    visible: "Sign in to your account"
    timeout: 3000
```

---

### Flow 4: Authenticated User Auto-Redirect

**Route:** `/auth/signin` → `/dashboard` (immediate redirect)
**Trigger:** Authenticated user attempts to access Sign In page
**Auth Change:** Already authenticated

```mermaid
graph LR
    A[Authenticated User] -->|Navigate to /auth/signin| B[Auth Check Middleware]
    B -->|Session exists| C[Auto-redirect to /dashboard]
```

**Test:**

```yaml
# First, sign in to create session
- launchApp
- tapOn:
    text: "Sign In"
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

# Now attempt to navigate back to Sign In
- evalScript:
    script: |
      window.location.href = '/auth/signin';

# Should immediately redirect to dashboard
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 2000
- assertNotVisible: "Sign in to your account"
```

---

## Browser Navigation Behaviors

### Back Button Behavior

| Current Page | Previous Page | Back Button Action | Expected Behavior |
|--------------|---------------|-------------------|-------------------|
| Sign In | Landing | Navigate to landing | ✅ Return to landing |
| Sign In | Sign Up | Navigate to Sign Up | ✅ Return to Sign Up |
| Dashboard (after sign in) | Sign In | Attempt back to Sign In | ⚠️ Auto-redirect to Dashboard (no access to Sign In when authenticated) |
| Forgot Password | Sign In | Navigate to Sign In | ✅ Return to Sign In |

**Test Back Button:**

```typescript
test('Back button from Sign In to Landing', async ({ page }) => {
  await page.goto('http://localhost:3060/');
  await page.click('text=Sign In');
  await expect(page).toHaveURL(/\/auth\/signin/);

  await page.goBack();
  await expect(page).toHaveURL('http://localhost:3060/');
});

test('Back button after sign in redirects to dashboard', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');
  await expect(page).toHaveURL(/\/dashboard/);

  // Attempt back button
  await page.goBack();

  // Should redirect to dashboard (not back to Sign In)
  await expect(page).toHaveURL(/\/dashboard/);
});
```

---

### Forward Button Behavior

**Test Forward Button:**

```typescript
test('Forward button after back navigation', async ({ page }) => {
  await page.goto('http://localhost:3060/');
  await page.click('text=Sign In');
  await expect(page).toHaveURL(/\/auth\/signin/);

  await page.goBack(); // Back to landing
  await page.goForward(); // Forward to Sign In

  await expect(page).toHaveURL(/\/auth\/signin/);
});
```

---

### Page Refresh Behavior

| Auth State | Current Page | Refresh Action | Expected Behavior |
|------------|--------------|----------------|-------------------|
| Unauthenticated | Sign In | Refresh | ✅ Sign In page reloads, form cleared |
| Authenticated | Sign In (direct access) | Refresh | ⚠️ Auto-redirect to Dashboard |
| Unauthenticated | Sign In (with form data) | Refresh | ⚠️ Form data lost (no persistence) |

**Test Refresh:**

```typescript
test('Refresh Sign In page when unauthenticated', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');

  await page.reload();

  // Form should be cleared
  const emailValue = await page.inputValue('#email-input');
  expect(emailValue).toBe('');
});

test('Refresh Sign In page when authenticated', async ({ page }) => {
  // First, sign in
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');
  await expect(page).toHaveURL(/\/dashboard/);

  // Navigate to Sign In and refresh
  await page.goto('http://localhost:3060/auth/signin');
  await page.reload();

  // Should redirect to dashboard
  await expect(page).toHaveURL(/\/dashboard/);
});
```

---

## External Navigation

### External Links

| Link | Purpose | Target | Behavior |
|------|---------|--------|----------|
| "Terms of Service" | Legal page | `/terms` | Open in same tab |
| "Privacy Policy" | Legal page | `/privacy` | Open in same tab |
| Support email | Contact support | `mailto:support@bloomly.io` | Open email client |

**Test External Links:**

```yaml
- launchApp
- tapOn:
    text: "Sign In"

# Test Terms link
- tapOn:
    text: "Terms of Service"
- extendedWaitUntil:
    visible: "Terms of Service"
    timeout: 3000

# Navigate back
- evalScript:
    script: |
      window.history.back();

# Test Privacy link
- tapOn:
    text: "Privacy Policy"
- extendedWaitUntil:
    visible: "Privacy Policy"
    timeout: 3000
```

---

## Redirect Scenarios

### Scenario 1: Expired Session Redirect

**Flow:** User session expires → Attempt to access protected route → Redirect to Sign In with `redirect` param

```typescript
test('Expired session redirects to Sign In with redirect param', async ({ page }) => {
  // Simulate expired session
  await page.goto('http://localhost:3060/dashboard');
  await page.evaluate(() => {
    localStorage.removeItem('supabase.auth.token');
  });

  await page.reload();

  // Should redirect to Sign In with redirect parameter
  await expect(page).toHaveURL(/\/auth\/signin\?redirect=%2Fdashboard/);
});
```

---

### Scenario 2: Unauthorized Access Redirect

**Flow:** Unauthenticated user attempts to access protected route → Redirect to Sign In

```typescript
test('Unauthorized access redirects to Sign In', async ({ page }) => {
  await page.goto('http://localhost:3060/projects');

  // Should redirect to Sign In
  await expect(page).toHaveURL(/\/auth\/signin/);

  // Error message displayed
  const errorMessage = page.locator('text=Please sign in to continue');
  await expect(errorMessage).toBeVisible();
});
```

---

### Scenario 3: Post-Login Redirect with Redirect Param

**Flow:** Sign in with `?redirect=/projects` → Successful auth → Redirect to `/projects`

```yaml
- launchApp
- evalScript:
    script: |
      window.location.href = '/auth/signin?redirect=/projects';
- extendedWaitUntil:
    visible: "Sign in to your account"
    timeout: 3000

# Sign in
- tapOn:
    id: "email-input"
- inputText: "test@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "TestPassword123!"
- tapOn:
    text: "Sign In"

# Should redirect to /projects, not /dashboard
- extendedWaitUntil:
    visible: "My Projects"
    timeout: 10000
- evalScript:
    script: |
      if (!window.location.pathname.includes('/projects')) {
        throw new Error('Should redirect to /projects');
      }
```

---

## Error Navigation

### 404 Page Not Found

**Scenario:** User navigates to non-existent auth route (e.g., `/auth/invalid`)

```typescript
test('Invalid auth route shows 404', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/invalid');

  // Should show 404 page
  const heading = page.locator('h1:has-text("404")');
  await expect(heading).toBeVisible();

  // "Go to Sign In" link available
  await page.click('text=Go to Sign In');
  await expect(page).toHaveURL(/\/auth\/signin/);
});
```

---

## Mobile-Specific Navigation

### Mobile Pull-to-Refresh

**Scenario:** User pulls down to refresh on mobile Sign In page

```yaml
# Mobile gesture
- evalScript:
    script: |
      window.scrollTo(0, -100); // Simulate pull-to-refresh

# Page should reload
- extendedWaitUntil:
    visible: "Sign in to your account"
    timeout: 3000
```

---

### Mobile Swipe Back (iOS)

**Scenario:** iOS user swipes from left edge to go back

```yaml
# Swipe gesture (iOS)
- swipe:
    direction: RIGHT
    start:
      x: 10
      y: 300

# Should navigate back to previous page (e.g., landing)
- extendedWaitUntil:
    visible: "Create Professional Instagram Content"
    timeout: 3000
```

---

## Deep Linking

### Deep Link Scenarios

| Deep Link | Source | Expected Behavior |
|-----------|--------|-------------------|
| `bloomly://auth/signin` | Mobile app | Open Sign In page in app |
| `https://bloomly.io/auth/signin?email=user@example.com` | Email link | Open Sign In with pre-filled email |
| `https://bloomly.io/auth/signin?redirect=/editor` | Password reset email | Open Sign In, redirect to editor after auth |

**Test Deep Link:**

```typescript
test('Deep link with email parameter', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin?email=test@bloomly.io');

  const emailValue = await page.inputValue('#email-input');
  expect(emailValue).toBe('test@bloomly.io');
});
```

---

## Navigation Security

### Open Redirect Prevention

**Scenario:** Malicious user tries to redirect to external site via `redirect` param

```typescript
test('Prevent open redirect attack', async ({ page }) => {
  // Attempt redirect to external site
  await page.goto('http://localhost:3060/auth/signin?redirect=https://evil.com');

  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Should redirect to dashboard (default), NOT external site
  await expect(page).toHaveURL(/\/dashboard/);
  expect(page.url()).not.toContain('evil.com');
});
```

**Implementation:**

```typescript
// Validate redirect parameter
function validateRedirect(redirect: string | null): string {
  if (!redirect) return '/dashboard';

  // Must start with / (internal route)
  if (!redirect.startsWith('/')) return '/dashboard';

  // Prevent protocol-relative URLs
  if (redirect.startsWith('//')) return '/dashboard';

  return redirect;
}
```

---

## Summary

**Total Navigation Paths:** 15+
**Entry Points:** 10
**Exit Points:** 5 (Dashboard, Sign Up, Forgot Password, Terms, Privacy)
**Redirect Scenarios:** 3
**Browser Behaviors:** 3 (Back, Forward, Refresh)

### Test Execution

```bash
# Run all navigation tests
maestro test docs/test_cases/sign-in/navigation-map.md

# Run Playwright navigation tests
npm run test:e2e tests/e2e/auth/signin-navigation.spec.ts
```

### Critical Navigation Tests

✅ Entry Point 1: Landing → Sign In
✅ Flow 1: Sign In → Dashboard (success)
✅ Flow 4: Authenticated user auto-redirect
✅ Back button after sign in (should redirect to dashboard)
✅ Open redirect prevention
✅ Expired session redirect with redirect param

### Dependencies

- Supabase Auth session management
- Next.js App Router
- Browser history API
- Protected route middleware
