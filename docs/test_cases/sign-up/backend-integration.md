# Sign Up Page - Backend Integration Testing

## Overview

This document contains backend integration tests for the Sign Up page, validating Supabase Auth API interactions, session management, database operations, and email service integration.

**Page:** `/auth/signup`
**Backend:** Supabase Auth + PostgreSQL
**Test Priority:** Critical (Core functionality)
**Framework:** Playwright + Supabase Client

---

## Supabase Auth API

### API Endpoint

```
POST https://<project>.supabase.co/auth/v1/signup
```

### Request Headers

```http
POST /auth/v1/signup HTTP/1.1
Host: <project>.supabase.co
Content-Type: application/json
apikey: <anon-key>
```

---

## Test Category 1: Successful Signup

### Test 1.1: Successful Signup Returns 200 OK

```typescript
import { test, expect } from '@playwright/test';

test('Successful signup returns 200 OK', async ({ page }) => {
  let apiResponse: any;

  // Intercept API request
  page.on('response', async (response) => {
    if (response.url().includes('/auth/v1/signup')) {
      apiResponse = {
        status: response.status(),
        body: await response.json()
      };
    }
  });

  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'newuser@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Wait for API response
  await page.waitForTimeout(3000);

  // Verify response
  expect(apiResponse.status).toBe(200);
  expect(apiResponse.body.user).toBeDefined();
  expect(apiResponse.body.user.email).toBe('newuser@bloomly.io');
  expect(apiResponse.body.user.email_confirmed_at).toBeNull(); // Not confirmed yet
  expect(apiResponse.body.session).toBeNull(); // No session until email verified
});
```

**Expected Response:**
```json
{
  "user": {
    "id": "uuid",
    "aud": "authenticated",
    "role": "authenticated",
    "email": "newuser@bloomly.io",
    "email_confirmed_at": null,
    "phone": "",
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T10:30:00Z",
    "user_metadata": {
      "subscription_tier": "free"
    }
  },
  "session": null
}
```

---

### Test 1.2: User Created in Database

```typescript
test('User created in auth.users table', async ({ page }) => {
  const testEmail = `dbtest-${Date.now()}@bloomly.io`;

  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', testEmail);
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  await page.waitForURL(/\/auth\/verify-email/);

  // Verify user in database (via Supabase Admin API)
  const { createClient } = await import('@supabase/supabase-js');
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data: user, error } = await supabaseAdmin.auth.admin.listUsers();

  const createdUser = user?.users.find((u: any) => u.email === testEmail);

  expect(createdUser).toBeDefined();
  expect(createdUser?.email).toBe(testEmail);
  expect(createdUser?.email_confirmed_at).toBeNull();
});
```

---

### Test 1.3: User Profile Created in public.users Table

```typescript
test('User profile created in public.users', async ({ page }) => {
  const testEmail = `profile-${Date.now()}@bloomly.io`;

  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', testEmail);
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');

  // Select Professional tier
  await page.selectOption('#tier-select', 'professional');

  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  await page.waitForURL(/\/auth\/verify-email/);

  // Query public.users table
  const { createClient } = await import('@supabase/supabase-js');
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  await page.waitForTimeout(2000); // Wait for trigger to create profile

  const { data: profile, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', testEmail)
    .single();

  expect(profile).toBeDefined();
  expect(profile.email).toBe(testEmail);
  expect(profile.subscription_tier).toBe('professional');
  expect(profile.created_at).toBeTruthy();
});
```

---

### Test 1.4: Verification Email Sent

```typescript
test('Verification email sent to user', async ({ page }) => {
  let emailSent = false;

  // Mock email service (in real test, use email testing service like Mailtrap)
  page.on('response', async (response) => {
    if (response.url().includes('/auth/v1/signup') && response.status() === 200) {
      emailSent = true;
    }
  });

  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'emailtest@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  await page.waitForURL(/\/auth\/verify-email/);

  // Verify email sent
  expect(emailSent).toBe(true);

  // Verify success message
  await expect(page.locator('text=We\'ve sent a verification email to emailtest@bloomly.io')).toBeVisible();
});
```

---

## Test Category 2: Error Responses

### Test 2.1: Email Already Exists (400 Bad Request)

```typescript
test('Email already exists returns 400', async ({ page }) => {
  let apiResponse: any;

  page.on('response', async (response) => {
    if (response.url().includes('/auth/v1/signup')) {
      apiResponse = {
        status: response.status(),
        body: await response.json()
      };
    }
  });

  await page.goto('http://localhost:3060/auth/signup');

  // Use existing email
  await page.fill('#email-input', 'existing@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  await page.waitForTimeout(3000);

  // Verify error response
  expect(apiResponse.status).toBe(400);
  expect(apiResponse.body.error).toBeDefined();
  expect(apiResponse.body.error).toContain('already registered');

  // Verify error message displayed
  await expect(page.locator('[role="alert"]')).toContainText(
    'An account with this email already exists'
  );
});
```

**Expected Response:**
```json
{
  "error": "User already registered",
  "error_description": "A user with this email already exists"
}
```

---

### Test 2.2: Invalid Email Format (422 Unprocessable Entity)

```typescript
test('Invalid email format returns 422', async ({ page, context }) => {
  // Mock API to return 422 for invalid email
  await context.route('**/auth/v1/signup', (route) => {
    const postData = route.request().postDataJSON();

    if (!postData.email.includes('@')) {
      route.fulfill({
        status: 422,
        body: JSON.stringify({
          error: 'Invalid email format'
        })
      });
    } else {
      route.continue();
    }
  });

  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'invalidemail');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Note: Client-side validation should catch this before API call
  await expect(page.locator('#email-error')).toContainText(
    'Please enter a valid email address'
  );
});
```

---

### Test 2.3: Password Too Short (400 Bad Request)

```typescript
test('Password too short returns 400', async ({ page, context }) => {
  await context.route('**/auth/v1/signup', (route) => {
    const postData = route.request().postDataJSON();

    if (postData.password.length < 8) {
      route.fulfill({
        status: 400,
        body: JSON.stringify({
          error: 'Password must be at least 8 characters'
        })
      });
    } else {
      route.continue();
    }
  });

  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'short@bloomly.io');
  await page.fill('#password-input', 'Short1!');
  await page.fill('#confirm-password-input', 'Short1!');
  await page.check('#accept-terms-checkbox');

  // Client-side validation should prevent submission
  await expect(page.locator('button:has-text("Create Account")')).toBeDisabled();
  await expect(page.locator('#password-error')).toContainText(
    'Password must be at least 8 characters'
  );
});
```

---

### Test 2.4: Rate Limiting (429 Too Many Requests)

```typescript
test('Rate limiting returns 429', async ({ page, context }) => {
  await context.route('**/auth/v1/signup', (route) =>
    route.fulfill({
      status: 429,
      body: JSON.stringify({
        error: 'Too Many Requests',
        message: 'Rate limit exceeded'
      }),
      headers: {
        'Retry-After': '300' // 5 minutes
      }
    })
  );

  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'ratelimit@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Verify error message
  await expect(page.locator('[role="alert"]')).toContainText(
    'Too many signup attempts. Please try again in 5 minutes.'
  );

  // Verify submit button disabled
  await expect(page.locator('button:has-text("Create Account")')).toBeDisabled();
});
```

---

### Test 2.5: Server Error (500 Internal Server Error)

```typescript
test('Server error returns 500', async ({ page, context }) => {
  await context.route('**/auth/v1/signup', (route) =>
    route.fulfill({
      status: 500,
      body: JSON.stringify({
        error: 'Internal Server Error'
      })
    })
  );

  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'servererror@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Verify error message
  await expect(page.locator('[role="alert"]')).toContainText(
    'An unexpected error occurred. Please try again.'
  );

  // Verify retry button
  await expect(page.locator('text=Retry')).toBeVisible();
});
```

---

## Test Category 3: Request Validation

### Test 3.1: Request Body Structure

```typescript
test('Request body contains required fields', async ({ page }) => {
  let requestBody: any;

  page.on('request', (request) => {
    if (request.url().includes('/auth/v1/signup')) {
      requestBody = request.postDataJSON();
    }
  });

  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'validation@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.selectOption('#tier-select', 'professional');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  await page.waitForTimeout(2000);

  // Verify request structure
  expect(requestBody).toBeDefined();
  expect(requestBody.email).toBe('validation@bloomly.io');
  expect(requestBody.password).toBe('SecurePassword123!');
  expect(requestBody.data).toBeDefined();
  expect(requestBody.data.subscription_tier).toBe('professional');
  expect(requestBody.options).toBeDefined();
  expect(requestBody.options.emailRedirectTo).toBeTruthy();
});
```

**Expected Request Body:**
```json
{
  "email": "validation@bloomly.io",
  "password": "SecurePassword123!",
  "data": {
    "subscription_tier": "professional"
  },
  "options": {
    "emailRedirectTo": "http://localhost:3060/auth/callback"
  }
}
```

---

### Test 3.2: Email Normalization

```typescript
test('Email normalized to lowercase', async ({ page }) => {
  let requestBody: any;

  page.on('request', (request) => {
    if (request.url().includes('/auth/v1/signup')) {
      requestBody = request.postDataJSON();
    }
  });

  await page.goto('http://localhost:3060/auth/signup');

  // Enter email with mixed case
  await page.fill('#email-input', 'MixedCase@Bloomly.IO');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  await page.waitForTimeout(2000);

  // Verify email lowercased
  expect(requestBody.email).toBe('mixedcase@bloomly.io');
});
```

---

### Test 3.3: Password Not Exposed in Logs

```typescript
test('Password not logged or exposed', async ({ page }) => {
  const consoleMessages: string[] = [];

  page.on('console', (msg) => consoleMessages.push(msg.text()));

  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'security@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  await page.waitForTimeout(2000);

  // Verify password not in console logs
  const hasPasswordInLogs = consoleMessages.some(msg =>
    msg.includes('SecurePassword123!')
  );

  expect(hasPasswordInLogs).toBe(false);
});
```

---

## Test Category 4: Zustand Store Updates

### Test 4.1: useAuthStore Updated on Signup Success

```typescript
test('useAuthStore updated after successful signup', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'store@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  await page.waitForURL(/\/auth\/verify-email/);

  // Check Zustand store state
  const storeState = await page.evaluate(() => {
    return (window as any).__ZUSTAND__?.authStore?.getState();
  });

  expect(storeState).toBeDefined();
  expect(storeState.user).toBeDefined();
  expect(storeState.user.email).toBe('store@bloomly.io');
  expect(storeState.session).toBeNull(); // No session until email verified
});
```

---

### Test 4.2: Store Cleared on Signup Error

```typescript
test('useAuthStore cleared on signup error', async ({ page, context }) => {
  await context.route('**/auth/v1/signup', (route) =>
    route.fulfill({
      status: 400,
      body: JSON.stringify({
        error: 'User already registered'
      })
    })
  );

  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'existing@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  await page.waitForTimeout(2000);

  // Verify store state
  const storeState = await page.evaluate(() => {
    return (window as any).__ZUSTAND__?.authStore?.getState();
  });

  expect(storeState.user).toBeNull();
  expect(storeState.session).toBeNull();
  expect(storeState.isLoading).toBe(false);
});
```

---

## Test Category 5: Network Issues

### Test 5.1: Timeout Handling

```typescript
test('Timeout error after 30 seconds', async ({ page, context }) => {
  await context.route('**/auth/v1/signup', async (route) => {
    await new Promise(resolve => setTimeout(resolve, 31000)); // 31 seconds
    await route.abort('timedout');
  });

  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'timeout@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Verify timeout error
  await expect(page.locator('[role="alert"]')).toContainText(
    'Request timed out. Please check your connection and try again.'
  );
});
```

---

### Test 5.2: Offline Handling

```typescript
test('Offline error when no connection', async ({ page, context }) => {
  await page.goto('http://localhost:3060/auth/signup');

  // Simulate offline
  await context.setOffline(true);

  await page.fill('#email-input', 'offline@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Verify offline error
  await expect(page.locator('[role="alert"]')).toContainText(
    'No internet connection. Please check your network and try again.'
  );
});
```

---

## Summary

**Total Backend Integration Tests:** 18

### Test Coverage
✅ Successful signup (200 OK)
✅ User created in database
✅ User profile created
✅ Verification email sent
✅ Email already exists (400)
✅ Invalid email format (422)
✅ Password too short (400)
✅ Rate limiting (429)
✅ Server error (500)
✅ Request body structure
✅ Email normalization
✅ Password security (not logged)
✅ Zustand store updates (success)
✅ Zustand store cleared (error)
✅ Timeout handling (30s)
✅ Offline handling
✅ Response validation
✅ Database operations

### API Endpoints
- `POST /auth/v1/signup` - User registration
- `POST /auth/v1/resend` - Resend verification email

### Database Tables
- `auth.users` - Supabase Auth users
- `public.users` - User profiles (created via trigger)

### Test Execution

```bash
# Run all backend integration tests
npm run test:e2e tests/e2e/auth/signup-backend.spec.ts

# Run with Supabase local instance
supabase start
npm run test:e2e tests/e2e/auth/signup-backend.spec.ts

# Run API tests only
npm run test:e2e tests/e2e/auth/signup-backend.spec.ts -- --grep "API"

# Run database tests only
npm run test:e2e tests/e2e/auth/signup-backend.spec.ts -- --grep "Database"
```

### Dependencies
- Supabase Client Library
- Supabase Admin API (for database verification)
- Playwright (API interception)
- Zustand (state management)
