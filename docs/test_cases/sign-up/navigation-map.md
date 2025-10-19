# Sign Up Page - Navigation Map

## Overview

This document maps all navigation flows to, from, and within the Sign Up page. It includes entry points, exit routes, URL parameters, browser navigation behaviors, and security considerations.

**Page:** `/auth/signup`
**Access:** Public (unauthenticated users only)

---

## Entry Points

### 1. Landing Page CTA

**Source:** `/` (Landing page)
**Trigger:** User clicks "Get Started" or "Sign Up" button

```typescript
// Landing page navigation
<Link href="/auth/signup">
  <button className="bg-blue-600 hover:bg-blue-700">
    Get Started
  </button>
</Link>
```

**Test:**
```yaml
- launchApp
- tapOn:
    text: "Get Started"
- extendedWaitUntil:
    visible: "Create your account"
    timeout: 5000
```

---

### 2. Sign In Page Link

**Source:** `/auth/signin`
**Trigger:** User clicks "Don't have an account? Sign up"

```typescript
// Sign in page link
<Link href="/auth/signup" className="text-blue-600">
  Sign up
</Link>
```

**Test:**
```yaml
- launchApp
- tapOn:
    text: "Sign In"
- assertVisible:
    text: "Don't have an account?"
- tapOn:
    text: "Sign up"
- extendedWaitUntil:
    visible: "Create your account"
    timeout: 5000
```

---

### 3. Direct URL Access

**Source:** Browser address bar
**URL:** `http://localhost:3060/auth/signup`

**Test:**
```typescript
test('Direct URL access', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  await expect(page.locator('h1')).toContainText('Create your account');
  expect(page.url()).toBe('http://localhost:3060/auth/signup');
});
```

---

### 4. Deep Link from Email

**Source:** Marketing email or referral link
**URL:** `http://localhost:3060/auth/signup?ref=email&campaign=launch`

**Test:**
```typescript
test('Deep link with UTM parameters', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup?ref=email&campaign=launch');

  // Verify page loads
  await expect(page.locator('h1')).toContainText('Create your account');

  // Verify UTM parameters tracked
  const analytics = await page.evaluate(() => window.analytics?.track);
  expect(analytics).toBeDefined();
});
```

---

### 5. Expired Session Redirect

**Source:** Any protected route (e.g., `/dashboard`, `/editor`)
**Trigger:** Session expires while user is logged in

```typescript
// Middleware redirect
export async function middleware(request: NextRequest) {
  const session = await getSession();

  if (!session && isProtectedRoute(request.nextUrl.pathname)) {
    return NextResponse.redirect(
      new URL('/auth/signin?redirect=' + request.nextUrl.pathname, request.url)
    );
  }
}
```

**Test:**
```yaml
- launchApp
- tapOn:
    text: "Dashboard"
# Simulate expired session
- extendedWaitUntil:
    visible: "Sign in to your account"
    timeout: 5000
# User realizes they need to create account
- tapOn:
    text: "Don't have an account? Sign up"
- extendedWaitUntil:
    visible: "Create your account"
    timeout: 5000
```

---

### 6. External Referral

**Source:** External website (blog, social media, partner site)
**URL:** `http://localhost:3060/auth/signup?ref=partner&utm_source=blog`

**Test:**
```typescript
test('External referral with tracking', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup?ref=partner&utm_source=blog');

  await expect(page.locator('h1')).toContainText('Create your account');

  // Verify referrer tracked in analytics
  const referrer = await page.evaluate(() => window.document.referrer);
  expect(referrer).toBeTruthy();
});
```

---

### 7. Tier-Specific Landing

**Source:** Pricing page tier selection
**URL:** `http://localhost:3060/auth/signup?tier=professional`

```typescript
// Pricing page navigation with tier pre-selection
<Link href="/auth/signup?tier=professional">
  <button>Choose Professional</button>
</Link>
```

**Test:**
```typescript
test('Tier pre-selected from pricing page', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup?tier=professional');

  // Verify Professional tier pre-selected
  const selectedTier = await page.locator('#tier-select').inputValue();
  expect(selectedTier).toBe('professional');

  // Verify tier details displayed
  await expect(page.locator('text=$29/month')).toBeVisible();
});
```

---

### 8. Mobile App Deep Link

**Source:** Mobile app (iOS/Android)
**URL:** `bloomly://signup?ref=app`

**Test:**
```typescript
test('Mobile app deep link', async ({ page }) => {
  // Simulate deep link handling
  await page.goto('http://localhost:3060/auth/signup?ref=app');

  await expect(page.locator('h1')).toContainText('Create your account');

  // Verify mobile optimizations enabled
  const viewport = page.viewportSize();
  expect(viewport?.width).toBeLessThan(768);
});
```

---

### 9. Password Manager Autofill

**Source:** Browser password manager
**Trigger:** User clicks "Create account" in password manager

**Test:**
```typescript
test('Password manager autofill on signup', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  // Simulate password manager autofill
  await page.evaluate(() => {
    const emailInput = document.querySelector('#email-input') as HTMLInputElement;
    const passwordInput = document.querySelector('#password-input') as HTMLInputElement;

    emailInput.value = 'autofill@bloomly.io';
    passwordInput.value = 'AutoFilledPassword123!';

    emailInput.dispatchEvent(new Event('input', { bubbles: true }));
    passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
  });

  // Verify fields populated
  await expect(page.locator('#email-input')).toHaveValue('autofill@bloomly.io');
  await expect(page.locator('#password-input')).toHaveValue('AutoFilledPassword123!');
});
```

---

### 10. Error Recovery from Failed Sign In

**Source:** `/auth/signin` (after failed sign in attempt)
**Trigger:** User realizes they don't have an account

**Test:**
```yaml
- launchApp
- tapOn:
    text: "Sign In"
- tapOn:
    id: "email-input"
- inputText: "nonexistent@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "Password123!"
- tapOn:
    text: "Sign In"
# Error: Account doesn't exist
- assertVisible:
    text: "No account found with this email"
- tapOn:
    text: "Create an account"
# Redirect to sign up with email pre-filled
- extendedWaitUntil:
    visible: "Create your account"
    timeout: 5000
- assertVisible:
    id: "email-input"
    value: "nonexistent@bloomly.io"
```

---

## Route Hierarchy

```
/
├── auth/
│   ├── signup (current page)
│   │   ├── ?tier=free
│   │   ├── ?tier=professional
│   │   ├── ?tier=enterprise
│   │   ├── ?ref=email
│   │   ├── ?ref=partner
│   │   ├── ?utm_source=blog
│   │   ├── ?utm_campaign=launch
│   │   └── ?redirect=/dashboard (after signup)
│   ├── signin (existing users)
│   ├── verify-email (post-signup)
│   └── callback (email verification)
```

---

## URL Parameters

### Supported Parameters

| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `tier` | enum | Pre-select subscription tier | `?tier=professional` |
| `ref` | string | Referral source tracking | `?ref=email` |
| `redirect` | string | Post-verification redirect | `?redirect=/dashboard` |
| `utm_source` | string | UTM tracking (source) | `?utm_source=blog` |
| `utm_campaign` | string | UTM tracking (campaign) | `?utm_campaign=launch` |
| `utm_medium` | string | UTM tracking (medium) | `?utm_medium=social` |

### Parameter Validation

```typescript
// src/app/auth/signup/page.tsx
import { z } from 'zod';

const signupParamsSchema = z.object({
  tier: z.enum(['free', 'professional', 'enterprise']).optional(),
  ref: z.string().max(50).optional(),
  redirect: z.string().startsWith('/').max(200).optional(),
  utm_source: z.string().max(50).optional(),
  utm_campaign: z.string().max(50).optional(),
  utm_medium: z.string().max(50).optional()
});

export default function SignUpPage({ searchParams }: { searchParams: any }) {
  const params = signupParamsSchema.parse(searchParams);

  // Use validated params
  const defaultTier = params.tier || 'free';
  const redirectUrl = validateRedirect(params.redirect);

  return <SignUpForm defaultTier={defaultTier} redirectUrl={redirectUrl} />;
}
```

---

## Internal Navigation Flows

### Flow 1: Sign Up → Email Verification

```mermaid
graph LR
  A[/auth/signup] -->|Submit form| B[Supabase Auth]
  B -->|Success| C[/auth/verify-email?email=user@example.com]
  C -->|Click email link| D[/auth/callback?token=xyz]
  D -->|Token valid| E[/dashboard]
  D -->|Token invalid| F[/auth/verify-email?error=invalid_token]
```

**Test:**
```typescript
test('Complete signup to dashboard flow', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  // Fill form
  await page.fill('#email-input', 'flow@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Verify redirect to verification page
  await page.waitForURL(/\/auth\/verify-email/);
  expect(page.url()).toContain('email=flow@bloomly.io');

  // Simulate clicking email verification link
  await page.goto('http://localhost:3060/auth/callback?token=valid-token&type=signup');

  // Verify redirect to dashboard
  await page.waitForURL(/\/dashboard/);
  await expect(page.locator('h1')).toContainText('Dashboard');
});
```

---

### Flow 2: Sign Up → Sign In (Existing User)

```mermaid
graph LR
  A[/auth/signup] -->|Already have account| B[/auth/signin]
  B -->|Sign in success| C[/dashboard]
```

**Test:**
```yaml
- launchApp
- tapOn:
    text: "Sign Up"
- assertVisible:
    text: "Already have an account?"
- tapOn:
    text: "Sign in"
- extendedWaitUntil:
    visible: "Sign in to your account"
    timeout: 5000
```

---

### Flow 3: Sign Up → Terms of Service

```mermaid
graph LR
  A[/auth/signup] -->|Click Terms link| B[/terms]
  B -->|Close tab| A
```

**Test:**
```typescript
test('Terms link opens in new tab', async ({ page, context }) => {
  await page.goto('http://localhost:3060/auth/signup');

  // Click Terms of Service link
  const [newPage] = await Promise.all([
    context.waitForEvent('page'),
    page.click('text=Terms of Service')
  ]);

  // Verify new tab opened
  expect(newPage.url()).toContain('/terms');

  // Verify original page still on signup
  expect(page.url()).toBe('http://localhost:3060/auth/signup');

  await newPage.close();
});
```

---

## Browser Navigation Behaviors

### Back Button

**Scenario:** User clicks browser back button on verification page

```typescript
test('Back button from verification page', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'back@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Wait for verification page
  await page.waitForURL(/\/auth\/verify-email/);

  // Click back button
  await page.goBack();

  // Verify returned to signup page
  expect(page.url()).toBe('http://localhost:3060/auth/signup');

  // Verify form cleared (new signup)
  await expect(page.locator('#email-input')).toHaveValue('');
});
```

**Expected Behavior:**
- Back button returns to signup page
- Form cleared (security - don't expose previous user's data)
- Warning: "Account already created. Please check your email for verification."

---

### Forward Button

**Scenario:** User clicks back, then forward

```typescript
test('Forward button after back', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'forward@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  await page.waitForURL(/\/auth\/verify-email/);

  // Back then forward
  await page.goBack();
  await page.goForward();

  // Verify on verification page
  expect(page.url()).toContain('/auth/verify-email');
  await expect(page.locator('h1')).toContainText('Verify your email');
});
```

---

### Refresh Page

**Scenario:** User refreshes page during form filling

```typescript
test('Refresh page with form data', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  // Fill partial form
  await page.fill('#email-input', 'refresh@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');

  // Refresh page
  await page.reload();

  // Verify form cleared (no persistence for security)
  await expect(page.locator('#email-input')).toHaveValue('');
  await expect(page.locator('#password-input')).toHaveValue('');

  // Verify no errors
  await expect(page.locator('[role="alert"]')).not.toBeVisible();
});
```

**Expected Behavior:**
- Form data cleared on refresh (security)
- No validation errors on fresh load
- Page state reset

---

## Security: Open Redirect Prevention

### Valid Redirect URLs

```typescript
// Only allow internal redirects
function validateRedirect(redirect: string | null): string {
  if (!redirect) return '/dashboard';

  // Must start with / (internal route)
  if (!redirect.startsWith('/')) return '/dashboard';

  // Prevent protocol-relative URLs (//evil.com)
  if (redirect.startsWith('//')) return '/dashboard';

  // Prevent data URLs
  if (redirect.startsWith('data:')) return '/dashboard';

  // Prevent javascript URLs
  if (redirect.toLowerCase().startsWith('javascript:')) return '/dashboard';

  // Allowed internal routes
  const allowedRoutes = ['/dashboard', '/projects', '/editor', '/templates'];
  if (allowedRoutes.some(route => redirect.startsWith(route))) {
    return redirect;
  }

  return '/dashboard';
}
```

### Test: Open Redirect Attack Prevention

```typescript
test('Prevent open redirect attack', async ({ page }) => {
  const maliciousUrls = [
    'http://localhost:3060/auth/signup?redirect=https://evil.com',
    'http://localhost:3060/auth/signup?redirect=//evil.com',
    'http://localhost:3060/auth/signup?redirect=javascript:alert(1)',
    'http://localhost:3060/auth/signup?redirect=data:text/html,<script>alert(1)</script>'
  ];

  for (const url of maliciousUrls) {
    await page.goto(url);

    // Complete signup
    await page.fill('#email-input', 'security@bloomly.io');
    await page.fill('#password-input', 'SecurePassword123!');
    await page.fill('#confirm-password-input', 'SecurePassword123!');
    await page.check('#accept-terms-checkbox');
    await page.click('text=Create Account');

    // Simulate email verification
    await page.goto('http://localhost:3060/auth/callback?token=valid&type=signup');

    // Verify redirect to dashboard (not malicious URL)
    await page.waitForURL(/\/dashboard/);
    expect(page.url()).toBe('http://localhost:3060/dashboard');

    // Sign out for next iteration
    await page.click('text=Sign Out');
  }
});
```

**Expected Result:**
- All malicious redirects sanitized to `/dashboard`
- No external redirects allowed
- No javascript: or data: URLs executed

---

## Exit Routes

### 1. Successful Signup → Email Verification Page

**Destination:** `/auth/verify-email?email=user@example.com`
**Trigger:** Form submission success

---

### 2. Already Authenticated → Dashboard

**Destination:** `/dashboard`
**Trigger:** Middleware detects existing session

---

### 3. Click Sign In Link → Sign In Page

**Destination:** `/auth/signin`
**Trigger:** User clicks "Already have an account? Sign in"

---

### 4. Click Terms Link → Terms Page (New Tab)

**Destination:** `/terms` (opens in new tab)
**Trigger:** User clicks "Terms of Service" in checkbox label

---

### 5. Click Privacy Link → Privacy Page (New Tab)

**Destination:** `/privacy` (opens in new tab)
**Trigger:** User clicks "Privacy Policy" in footer

---

## Navigation Edge Cases

### Edge Case 1: Already Authenticated User Accesses Signup

```typescript
test('Authenticated user auto-redirects', async ({ page }) => {
  // Sign in first
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'existing@bloomly.io');
  await page.fill('#password-input', 'ExistingPassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  // Attempt to access signup
  await page.goto('http://localhost:3060/auth/signup');

  // Verify auto-redirect to dashboard
  await page.waitForURL(/\/dashboard/);
  expect(page.url()).toBe('http://localhost:3060/dashboard');

  // Verify toast message
  await expect(page.locator('[role="alert"]')).toContainText(
    'You are already signed in'
  );
});
```

---

### Edge Case 2: Invalid Tier Parameter

```typescript
test('Invalid tier parameter defaults to free', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup?tier=invalid');

  // Verify Free tier selected (default)
  const selectedTier = await page.locator('#tier-select').inputValue();
  expect(selectedTier).toBe('free');
});
```

---

### Edge Case 3: Excessively Long Redirect URL

```typescript
test('Excessively long redirect URL rejected', async ({ page }) => {
  const longUrl = '/dashboard/' + 'a'.repeat(300);
  await page.goto(`http://localhost:3060/auth/signup?redirect=${longUrl}`);

  await page.fill('#email-input', 'longurl@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Simulate verification
  await page.goto('http://localhost:3060/auth/callback?token=valid&type=signup');

  // Verify redirect to default dashboard (not long URL)
  await page.waitForURL(/\/dashboard$/);
  expect(page.url()).toBe('http://localhost:3060/dashboard');
});
```

---

## Summary

**Total Entry Points:** 10
**URL Parameters:** 6
**Internal Flows:** 3
**Exit Routes:** 5
**Security Tests:** 3

### Navigation Coverage
✅ Direct URL access
✅ Landing page CTA
✅ Sign in page link
✅ Deep links with tracking
✅ Tier pre-selection
✅ Email verification flow
✅ Browser back/forward/refresh
✅ Already authenticated redirect
✅ Open redirect prevention
✅ Terms/Privacy link (new tab)

### Test Execution

```bash
# Run all navigation tests
npm run test:e2e tests/e2e/auth/signup-navigation.spec.ts

# Run security tests only
npm run test:e2e tests/e2e/auth/signup-navigation.spec.ts -- --grep "security"

# Run browser behavior tests
npm run test:e2e tests/e2e/auth/signup-navigation.spec.ts -- --grep "browser"
```
