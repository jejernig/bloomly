# Sign In Page - Backend Integration

## Overview

This document contains backend integration tests for the Sign In page (`/auth/signin`). These tests validate Supabase Auth API integration, session management, token handling, and API error responses.

**Test Priority:** Critical (Authentication is core functionality)
**Framework:** Playwright + Jest
**Dependencies:** Supabase Auth API, useAuthStore (Zustand)

---

## API Endpoints

### Primary Endpoint: Supabase Auth Sign In

| Endpoint | Method | Purpose | Authentication | Rate Limit |
|----------|--------|---------|----------------|------------|
| `https://<project>.supabase.co/auth/v1/token?grant_type=password` | POST | Email/password authentication | None (public) | 10 req/5 min per IP |

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "UserPassword123!"
}
```

**Response (Success - 200 OK):**

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "expires_in": 3600,
  "expires_at": 1735689600,
  "refresh_token": "v2_1_abc123...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "email_confirmed_at": "2024-01-15T10:30:00Z",
    "phone": null,
    "confirmed_at": "2024-01-15T10:30:00Z",
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T10:30:00Z",
    "user_metadata": {
      "subscription_tier": "free"
    },
    "app_metadata": {},
    "identities": [],
    "aud": "authenticated",
    "role": "authenticated"
  }
}
```

**Response (Error - 400 Bad Request):**

```json
{
  "error": "invalid_grant",
  "error_description": "Invalid login credentials"
}
```

**Response (Error - 429 Too Many Requests):**

```json
{
  "error": "rate_limit_exceeded",
  "error_description": "Too many requests"
}
```

---

## Test Category 1: Successful Authentication

### Test 1.1: Valid Email and Password Authentication

**Scenario:** User submits valid credentials, receives session token

```typescript
import { test, expect } from '@playwright/test';

test('Successful authentication with valid credentials', async ({ page }) => {
  // Intercept Supabase Auth API call
  let authRequest: any = null;
  let authResponse: any = null;

  page.on('request', (request) => {
    if (request.url().includes('/auth/v1/token')) {
      authRequest = {
        method: request.method(),
        url: request.url(),
        body: request.postDataJSON()
      };
    }
  });

  page.on('response', async (response) => {
    if (response.url().includes('/auth/v1/token')) {
      authResponse = {
        status: response.status(),
        body: await response.json()
      };
    }
  });

  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Wait for API call to complete
  await page.waitForTimeout(3000);

  // Verify request was sent correctly
  expect(authRequest).toBeTruthy();
  expect(authRequest.method).toBe('POST');
  expect(authRequest.body.email).toBe('test@bloomly.io');
  expect(authRequest.body.password).toBe('TestPassword123!');

  // Verify response
  expect(authResponse.status).toBe(200);
  expect(authResponse.body.access_token).toBeTruthy();
  expect(authResponse.body.refresh_token).toBeTruthy();
  expect(authResponse.body.user.email).toBe('test@bloomly.io');

  // Verify redirect to dashboard
  await expect(page).toHaveURL(/\/dashboard/);
});
```

---

### Test 1.2: Session Token Stored in LocalStorage

**Scenario:** After successful auth, session token is stored in localStorage

```typescript
test('Session token stored in localStorage', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  // Verify session token in localStorage
  const sessionToken = await page.evaluate(() => {
    return localStorage.getItem('supabase.auth.token');
  });

  expect(sessionToken).toBeTruthy();

  const session = JSON.parse(sessionToken);
  expect(session.access_token).toBeTruthy();
  expect(session.refresh_token).toBeTruthy();
  expect(session.user.email).toBe('test@bloomly.io');
  expect(session.expires_at).toBeGreaterThan(Date.now() / 1000);
});
```

---

### Test 1.3: useAuthStore Updated with User Data

**Scenario:** Zustand useAuthStore is updated with authenticated user

```typescript
test('useAuthStore updated after sign in', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  // Access Zustand store state
  const authStoreState = await page.evaluate(() => {
    // @ts-ignore
    return window.__ZUSTAND_DEVTOOLS__?.getState?.() || {};
  });

  // Verify user is set in store
  expect(authStoreState).toHaveProperty('user');
  expect(authStoreState.user.email).toBe('test@bloomly.io');
  expect(authStoreState.session).toBeTruthy();
  expect(authStoreState.isLoading).toBe(false);
});
```

---

## Test Category 2: Authentication Errors

### Test 2.1: Invalid Credentials (400)

**Scenario:** User submits wrong password, API returns 400 error

```typescript
test('Invalid credentials return 400 error', async ({ page }) => {
  let authResponse: any = null;

  page.on('response', async (response) => {
    if (response.url().includes('/auth/v1/token')) {
      authResponse = {
        status: response.status(),
        body: await response.json().catch(() => ({}))
      };
    }
  });

  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'WrongPassword123');
  await page.click('text=Sign In');

  await page.waitForTimeout(3000);

  // Verify API response
  expect(authResponse.status).toBe(400);
  expect(authResponse.body.error).toBe('invalid_grant');

  // Verify error message displayed
  const errorMessage = page.locator('text=Invalid email or password');
  await expect(errorMessage).toBeVisible();

  // Verify no session created
  const sessionToken = await page.evaluate(() => {
    return localStorage.getItem('supabase.auth.token');
  });
  expect(sessionToken).toBeNull();

  // Verify still on sign in page
  await expect(page).toHaveURL(/\/auth\/signin/);
});
```

---

### Test 2.2: Email Not Verified (400)

**Scenario:** User account exists but email is not verified

```typescript
test('Unverified email returns 400 error', async ({ page }) => {
  // Mock Supabase response for unverified email
  await page.route('**/auth/v1/token**', async (route) => {
    await route.fulfill({
      status: 400,
      body: JSON.stringify({
        error: 'email_not_confirmed',
        error_description: 'Email not confirmed'
      })
    });
  });

  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'unverified@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Verify error message
  const errorMessage = page.locator('text=Please verify your email');
  await expect(errorMessage).toBeVisible();
});
```

---

### Test 2.3: Rate Limiting (429)

**Scenario:** User exceeds rate limit, API returns 429

```typescript
test('Rate limiting returns 429 error', async ({ page }) => {
  await page.route('**/auth/v1/token**', async (route) => {
    await route.fulfill({
      status: 429,
      body: JSON.stringify({
        error: 'rate_limit_exceeded',
        error_description: 'Too many requests'
      }),
      headers: {
        'Retry-After': '300' // 5 minutes
      }
    });
  });

  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Verify rate limit message
  const rateLimitMessage = page.locator('text=Too many login attempts');
  await expect(rateLimitMessage).toBeVisible();

  // Verify submit button disabled or countdown timer shown
  const submitButton = page.locator('button[type="submit"]');
  await expect(submitButton).toBeDisabled();
});
```

---

### Test 2.4: Account Locked (403)

**Scenario:** User account is locked, API returns 403

```typescript
test('Locked account returns 403 error', async ({ page }) => {
  await page.route('**/auth/v1/token**', async (route) => {
    await route.fulfill({
      status: 403,
      body: JSON.stringify({
        error: 'account_locked',
        error_description: 'Account has been locked'
      })
    });
  });

  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'locked@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Verify account locked message
  const lockedMessage = page.locator('text=Your account has been temporarily locked');
  await expect(lockedMessage).toBeVisible();

  // Verify support email link
  const supportLink = page.locator('a[href*="mailto:support@bloomly.io"]');
  await expect(supportLink).toBeVisible();
});
```

---

## Test Category 3: Network and Connectivity

### Test 3.1: Network Timeout (No Response)

**Scenario:** API call times out after 10 seconds

```typescript
test('API timeout handled gracefully', async ({ page }) => {
  await page.route('**/auth/v1/token**', async (route) => {
    // Delay response for 11 seconds (longer than 10s timeout)
    await new Promise(resolve => setTimeout(resolve, 11000));
    await route.continue();
  });

  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Verify timeout message appears
  const timeoutMessage = page.locator('text=Request timed out');
  await expect(timeoutMessage).toBeVisible({ timeout: 12000 });

  // Verify submit button re-enabled
  const submitButton = page.locator('button[type="submit"]');
  await expect(submitButton).toBeEnabled();
});
```

---

### Test 3.2: Network Offline

**Scenario:** User is offline, API call fails

```typescript
test('Offline network handled gracefully', async ({ page, context }) => {
  await page.goto('http://localhost:3060/auth/signin');

  // Simulate offline mode
  await context.setOffline(true);

  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Verify network error message
  const networkError = page.locator('text=Unable to connect');
  await expect(networkError).toBeVisible();

  // Re-enable network
  await context.setOffline(false);
});
```

---

## Test Category 4: Session Management

### Test 4.1: Session Expiry (1 Hour)

**Scenario:** Session token expires after 1 hour (`expires_in: 3600`)

```typescript
test('Session expires after 1 hour', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  // Manually set expired token
  await page.evaluate(() => {
    const session = JSON.parse(localStorage.getItem('supabase.auth.token') || '{}');
    session.expires_at = Math.floor(Date.now() / 1000) - 3600; // 1 hour ago
    localStorage.setItem('supabase.auth.token', JSON.stringify(session));
  });

  // Navigate to protected route
  await page.goto('http://localhost:3060/projects');

  // Should redirect to sign in with session expired message
  await expect(page).toHaveURL(/\/auth\/signin/);

  const expiredMessage = page.locator('text=Your session has expired');
  await expect(expiredMessage).toBeVisible();
});
```

---

### Test 4.2: Token Auto-Refresh

**Scenario:** Supabase auto-refreshes token before expiry

```typescript
test('Token auto-refresh before expiry', async ({ page }) => {
  // Mock Supabase refresh token endpoint
  let refreshCalled = false;

  page.on('request', (request) => {
    if (request.url().includes('/auth/v1/token') && request.postDataJSON()?.grant_type === 'refresh_token') {
      refreshCalled = true;
    }
  });

  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  // Set token to expire in 5 minutes (auto-refresh trigger)
  await page.evaluate(() => {
    const session = JSON.parse(localStorage.getItem('supabase.auth.token') || '{}');
    session.expires_at = Math.floor(Date.now() / 1000) + 300; // 5 minutes from now
    localStorage.setItem('supabase.auth.token', JSON.stringify(session));
  });

  // Wait 1 minute and navigate (should trigger auto-refresh)
  await page.waitForTimeout(60000);
  await page.goto('http://localhost:3060/projects');

  // Verify refresh token endpoint was called
  expect(refreshCalled).toBeTruthy();
});
```

---

## Test Category 5: API Response Validation

### Test 5.1: Required Fields in Response

**Scenario:** API response contains all required fields

```typescript
test('API response contains all required fields', async ({ page }) => {
  let authResponse: any = null;

  page.on('response', async (response) => {
    if (response.url().includes('/auth/v1/token') && response.status() === 200) {
      authResponse = await response.json();
    }
  });

  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  await page.waitForTimeout(3000);

  // Verify required fields
  expect(authResponse).toHaveProperty('access_token');
  expect(authResponse).toHaveProperty('refresh_token');
  expect(authResponse).toHaveProperty('token_type', 'bearer');
  expect(authResponse).toHaveProperty('expires_in');
  expect(authResponse).toHaveProperty('expires_at');
  expect(authResponse).toHaveProperty('user');

  // Verify user object fields
  expect(authResponse.user).toHaveProperty('id');
  expect(authResponse.user).toHaveProperty('email');
  expect(authResponse.user).toHaveProperty('user_metadata');
  expect(authResponse.user.user_metadata).toHaveProperty('subscription_tier');
});
```

---

### Test 5.2: Token Format Validation (JWT)

**Scenario:** Access token is valid JWT format

```typescript
test('Access token is valid JWT', async ({ page }) => {
  let accessToken: string = '';

  page.on('response', async (response) => {
    if (response.url().includes('/auth/v1/token') && response.status() === 200) {
      const body = await response.json();
      accessToken = body.access_token;
    }
  });

  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  await page.waitForTimeout(3000);

  // Verify JWT format (3 parts separated by dots)
  const jwtParts = accessToken.split('.');
  expect(jwtParts).toHaveLength(3);

  // Decode JWT payload
  const payload = JSON.parse(atob(jwtParts[1]));

  // Verify JWT payload fields
  expect(payload).toHaveProperty('sub'); // User ID
  expect(payload).toHaveProperty('email');
  expect(payload).toHaveProperty('exp'); // Expiry
  expect(payload).toHaveProperty('iat'); // Issued at
  expect(payload).toHaveProperty('aud', 'authenticated');
});
```

---

## Test Category 6: Error Handling

### Test 6.1: Malformed JSON Response

**Scenario:** API returns invalid JSON, handled gracefully

```typescript
test('Malformed JSON response handled', async ({ page }) => {
  await page.route('**/auth/v1/token**', async (route) => {
    await route.fulfill({
      status: 200,
      body: 'This is not JSON{{{',
      headers: { 'Content-Type': 'application/json' }
    });
  });

  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Verify generic error message
  const errorMessage = page.locator('text=An unexpected error occurred');
  await expect(errorMessage).toBeVisible();
});
```

---

### Test 6.2: 5xx Server Error

**Scenario:** Supabase returns 500 Internal Server Error

```typescript
test('500 server error handled gracefully', async ({ page }) => {
  await page.route('**/auth/v1/token**', async (route) => {
    await route.fulfill({
      status: 500,
      body: JSON.stringify({
        error: 'internal_server_error',
        error_description: 'Internal server error'
      })
    });
  });

  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Verify server error message
  const serverError = page.locator('text=Server error');
  await expect(serverError).toBeVisible();

  // Verify retry button
  const retryButton = page.locator('button:has-text("Try Again")');
  await expect(retryButton).toBeVisible();
});
```

---

## Summary

**Total Backend Integration Tests:** 18
**Categories:** 6 (Successful Auth, Auth Errors, Network, Session Management, Response Validation, Error Handling)
**Test Priority:** Critical

### Critical Backend Tests

✅ Valid credentials authentication (200 OK)
✅ Session token stored in localStorage
✅ useAuthStore updated with user data
✅ Invalid credentials error (400)
✅ Rate limiting error (429)
✅ Network timeout handling
✅ Session expiry and auto-refresh
✅ JWT token format validation

### Test Execution

```bash
# Run all backend integration tests
npm run test:e2e tests/e2e/auth/signin-backend.spec.ts

# Run specific test category
npm run test:e2e tests/e2e/auth/signin-backend.spec.ts --grep "Successful Authentication"
```

### Dependencies

- Supabase Auth API (`https://<project>.supabase.co/auth/v1/token`)
- Zustand useAuthStore (`src/stores/useAuthStore.ts`)
- localStorage (session persistence)
- Playwright (API interception and mocking)
- JWT decoding library (optional for token validation)

### API Monitoring

**Production Monitoring:**
- Supabase Auth API uptime: >99.9%
- Average response time: <500ms
- Rate limit headers: `X-RateLimit-Remaining`, `X-RateLimit-Reset`
- Error rate: <0.5%
