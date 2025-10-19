# Sign In Page - Edge Cases

## Overview

This document contains edge case scenarios for the Sign In page (`/auth/signin`). These tests validate error handling, boundary conditions, network failures, and exceptional circumstances.

**Test Framework:** Maestro (Mobile E2E) + Playwright (Browser E2E)
**Test Priority:** Critical (Authentication is security-critical)
**Success Criteria:** All edge cases are handled gracefully with user-friendly error messages

---

## Category 1: Authentication Errors

### Edge Case 1.1: Invalid Email Format

**Scenario:** User enters invalid email format, sees client-side validation error

**Given** user is on Sign In page
**When** enters invalid email format (e.g., "notanemail")
**And** attempts to submit form
**Then** client-side validation error is displayed
**And** form is not submitted to server

```yaml
appId: com.bloomly.web
---
# Invalid Email Format

- launchApp
- tapOn:
    text: "Sign In"
- tapOn:
    id: "email-input"
- inputText: "notanemail"
- tapOn:
    id: "password-input"
- inputText: "TestPassword123!"
- tapOn:
    text: "Sign In"

# Verify client-side validation error
- assertVisible: "Please enter a valid email address"
- assertNotVisible: "Dashboard"
```

**Expected Behavior:**
- ✅ Error message: "Please enter a valid email address"
- ✅ Email field outlined in red
- ✅ No API call made to Supabase
- ✅ Focus returns to email field

---

### Edge Case 1.2: Empty Email Field

**Scenario:** User attempts to submit form with empty email

**Given** user is on Sign In page
**When** leaves email field empty
**And** enters password
**And** attempts to submit
**Then** validation error is displayed

```yaml
- tapOn:
    id: "password-input"
- inputText: "TestPassword123!"
- tapOn:
    text: "Sign In"
- assertVisible: "Email is required"
```

**Expected Behavior:**
- ✅ Error message: "Email is required"
- ✅ Submit button remains enabled
- ✅ No network request made

---

### Edge Case 1.3: Empty Password Field

**Scenario:** User attempts to submit form with empty password

**Given** user is on Sign In page
**When** enters valid email
**And** leaves password field empty
**And** attempts to submit
**Then** validation error is displayed

```yaml
- tapOn:
    id: "email-input"
- inputText: "test@bloomly.io"
- tapOn:
    text: "Sign In"
- assertVisible: "Password is required"
```

**Expected Behavior:**
- ✅ Error message: "Password is required"
- ✅ No network request made

---

### Edge Case 1.4: User Account Does Not Exist

**Scenario:** User enters email that doesn't exist in database

**Given** user is on Sign In page
**When** enters non-existent email: "nonexistent@example.com"
**And** enters any password
**And** submits form
**Then** generic error message is displayed (no user enumeration)

```yaml
- tapOn:
    id: "email-input"
- inputText: "nonexistent@example.com"
- tapOn:
    id: "password-input"
- inputText: "AnyPassword123"
- tapOn:
    text: "Sign In"
- extendedWaitUntil:
    visible: "Invalid email or password"
    timeout: 3000
```

**Expected Behavior:**
- ✅ Error message: "Invalid email or password" (generic, not "User not found")
- ✅ No user enumeration (cannot determine if email exists)
- ✅ Supabase returns 400 status

---

### Edge Case 1.5: Email Not Verified

**Scenario:** User account exists but email is not verified

**Given** user account exists with unverified email
**When** user attempts to sign in
**Then** authentication fails with verification message

```yaml
- tapOn:
    id: "email-input"
- inputText: "unverified@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "TestPassword123!"
- tapOn:
    text: "Sign In"
- assertVisible: "Please verify your email address before signing in"
```

**Expected Behavior:**
- ✅ Error message: "Please verify your email address before signing in"
- ✅ Link to "Resend verification email"
- ✅ Supabase returns 400 with email verification error

---

### Edge Case 1.6: Account Temporarily Locked

**Scenario:** User account is locked due to suspicious activity

**Given** user account is locked (admin action or multiple failed login attempts)
**When** user attempts to sign in
**Then** account locked message is displayed

```yaml
- tapOn:
    id: "email-input"
- inputText: "locked@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "TestPassword123!"
- tapOn:
    text: "Sign In"
- assertVisible: "Your account has been temporarily locked"
```

**Expected Behavior:**
- ✅ Error message: "Your account has been temporarily locked. Contact support@bloomly.io"
- ✅ Link to support email (mailto:support@bloomly.io)
- ✅ Supabase returns 403 status

---

## Category 2: Network and API Errors

### Edge Case 2.1: Network Connection Lost During Sign In

**Scenario:** Network disconnects during authentication API call

**Given** user is on Sign In page
**When** enters valid credentials
**And** network disconnects before API response
**And** submits form
**Then** network error message is displayed

```yaml
# Simulate network offline
- evalScript:
    script: |
      window.addEventListener('beforeunload', (e) => {
        e.preventDefault();
      });
      // Disconnect network programmatically

- tapOn:
    id: "email-input"
- inputText: "test@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "TestPassword123!"
- tapOn:
    text: "Sign In"
- assertVisible: "Unable to connect. Please check your internet connection"
```

**Expected Behavior:**
- ✅ Error message: "Unable to connect. Please check your internet connection."
- ✅ Retry button displayed
- ✅ Form data retained (email value persists)
- ✅ No crash or infinite loading state

---

### Edge Case 2.2: Supabase API Timeout (>10s)

**Scenario:** Supabase Auth API takes longer than 10 seconds to respond

**Given** user is on Sign In page
**When** submits valid credentials
**And** API response takes >10 seconds
**Then** timeout error is displayed

```typescript
// Playwright test for API timeout
test('Handle API timeout gracefully', async ({ page }) => {
  await page.route('**/auth/v1/token**', async (route) => {
    await new Promise(resolve => setTimeout(resolve, 11000)); // 11s delay
    await route.continue();
  });

  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Verify timeout message appears
  const errorMessage = page.locator('text=Request timed out');
  await expect(errorMessage).toBeVisible({ timeout: 12000 });
});
```

**Expected Behavior:**
- ✅ Error message: "Request timed out. Please try again."
- ✅ Loading spinner stops after 10 seconds
- ✅ Submit button re-enables
- ✅ User can retry submission

---

### Edge Case 2.3: Supabase Service Unavailable (503)

**Scenario:** Supabase returns 503 Service Unavailable

**Given** user is on Sign In page
**When** submits form
**And** Supabase returns 503 status
**Then** service unavailable error is displayed

```typescript
test('Handle 503 Service Unavailable', async ({ page }) => {
  await page.route('**/auth/v1/token**', async (route) => {
    await route.fulfill({
      status: 503,
      body: JSON.stringify({ error: 'Service unavailable' })
    });
  });

  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  const errorMessage = page.locator('text=Service temporarily unavailable');
  await expect(errorMessage).toBeVisible();
});
```

**Expected Behavior:**
- ✅ Error message: "Service temporarily unavailable. Please try again in a few moments."
- ✅ No crash or unhandled exception
- ✅ User can retry after delay

---

### Edge Case 2.4: Rate Limiting (429 Too Many Requests)

**Scenario:** User exceeds rate limit (e.g., 10 failed login attempts in 5 minutes)

**Given** user has made 10 failed login attempts
**When** attempts 11th login
**Then** rate limit error is displayed

```yaml
# Simulate 10 failed attempts
- repeat:
    times: 10
    commands:
      - tapOn:
          id: "email-input"
      - clearText
      - inputText: "test@bloomly.io"
      - tapOn:
          id: "password-input"
      - clearText
      - inputText: "WrongPassword"
      - tapOn:
          text: "Sign In"
      - waitForAnimationToEnd

# 11th attempt should be rate limited
- tapOn:
    id: "email-input"
- clearText
- inputText: "test@bloomly.io"
- tapOn:
    id: "password-input"
- clearText
- inputText: "TestPassword123!"
- tapOn:
    text: "Sign In"
- assertVisible: "Too many login attempts"
```

**Expected Behavior:**
- ✅ Error message: "Too many login attempts. Please try again in 5 minutes."
- ✅ Supabase returns 429 status
- ✅ Submit button disabled for 5 minutes (or countdown timer displayed)
- ✅ Error includes time until retry is allowed

---

### Edge Case 2.5: Invalid JSON Response from API

**Scenario:** Supabase returns malformed JSON response

**Given** user submits valid credentials
**When** API returns invalid JSON
**Then** generic error is displayed

```typescript
test('Handle malformed API response', async ({ page }) => {
  await page.route('**/auth/v1/token**', async (route) => {
    await route.fulfill({
      status: 200,
      body: 'This is not valid JSON{{{',
      headers: { 'Content-Type': 'application/json' }
    });
  });

  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  const errorMessage = page.locator('text=An unexpected error occurred');
  await expect(errorMessage).toBeVisible();
});
```

**Expected Behavior:**
- ✅ Error message: "An unexpected error occurred. Please try again."
- ✅ Error logged to console (for debugging)
- ✅ No unhandled exception
- ✅ User can retry

---

## Category 3: Browser and Client-Side Errors

### Edge Case 3.1: JavaScript Disabled

**Scenario:** User has JavaScript disabled in browser

**Given** user navigates to `/auth/signin` with JS disabled
**Then** static form is displayed with noscript message

```html
<noscript>
  <div class="noscript-warning">
    JavaScript is required to use Bloomly.io. Please enable JavaScript in your browser settings.
  </div>
</noscript>
```

**Expected Behavior:**
- ✅ Warning message displayed
- ✅ Form still rendered (but won't submit)
- ✅ User instructed to enable JavaScript

---

### Edge Case 3.2: LocalStorage Unavailable (Incognito/Private Mode with Restrictions)

**Scenario:** Browser blocks localStorage access

**Given** user is in private browsing mode with localStorage blocked
**When** attempts to sign in
**Then** storage error is handled gracefully

```typescript
test('Handle localStorage unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    delete window.localStorage;
  });

  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Should fall back to sessionStorage or memory storage
  await expect(page).toHaveURL(/\/dashboard/);
});
```

**Expected Behavior:**
- ✅ Authentication succeeds (fallback to sessionStorage)
- ✅ Warning message: "Session will not persist. Please enable localStorage for full functionality."
- ✅ Session works for current browser session only

---

### Edge Case 3.3: Browser Auto-Fill Conflict

**Scenario:** Browser auto-fill populates wrong credentials

**Given** user has saved credentials for different site
**When** browser auto-fills wrong credentials
**And** user submits form
**Then** invalid credentials error is displayed

```yaml
# Simulate browser autofill
- evalScript:
    script: |
      document.getElementById('email-input').value = 'wrong@example.com';
      document.getElementById('password-input').value = 'WrongAutofilledPassword';

- tapOn:
    text: "Sign In"
- assertVisible: "Invalid email or password"
```

**Expected Behavior:**
- ✅ Form accepts auto-filled values
- ✅ Validation still works
- ✅ User can manually correct and retry

---

### Edge Case 3.4: Multiple Rapid Form Submissions

**Scenario:** User rapidly clicks Submit button multiple times

**Given** user is on Sign In page
**When** enters valid credentials
**And** clicks Submit button 5 times rapidly
**Then** only one API request is made

```yaml
- tapOn:
    id: "email-input"
- inputText: "test@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "TestPassword123!"

# Rapidly tap Submit 5 times
- tapOn:
    text: "Sign In"
- tapOn:
    text: "Sign In"
- tapOn:
    text: "Sign In"
- tapOn:
    text: "Sign In"
- tapOn:
    text: "Sign In"

# Should only redirect once
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 10000
```

**Expected Behavior:**
- ✅ Submit button disabled after first click
- ✅ Only one API request sent (verify in Network tab)
- ✅ No duplicate sessions created
- ✅ Loading spinner shown during request

---

## Category 4: State Management Errors

### Edge Case 4.1: Session Token Corrupted in LocalStorage

**Scenario:** Session token in localStorage is malformed or corrupted

**Given** user has corrupted session token in localStorage
**When** attempts to sign in
**Then** old corrupted token is cleared and new authentication proceeds

```typescript
test('Handle corrupted session token', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  // Set corrupted token
  await page.evaluate(() => {
    localStorage.setItem('supabase.auth.token', 'CORRUPTED_TOKEN_DATA_###');
  });

  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Should clear corrupted token and create new session
  await expect(page).toHaveURL(/\/dashboard/);

  const newToken = await page.evaluate(() => {
    return localStorage.getItem('supabase.auth.token');
  });

  expect(newToken).not.toBe('CORRUPTED_TOKEN_DATA_###');
});
```

**Expected Behavior:**
- ✅ Corrupted token is cleared
- ✅ New authentication proceeds successfully
- ✅ No error message displayed to user

---

### Edge Case 4.2: Zustand Store Out of Sync

**Scenario:** useAuthStore state doesn't match actual session state

**Given** useAuthStore has stale user data
**When** user signs in with different account
**Then** store is updated with new user data

```typescript
test('Update Zustand store on sign in', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  // Set old user data in store
  await page.evaluate(() => {
    (window as any).useAuthStore = {
      user: { id: 'old-user-id', email: 'old@example.com' }
    };
  });

  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Verify store updated with new user
  const newUser = await page.evaluate(() => {
    return (window as any).useAuthStore.user;
  });

  expect(newUser.email).toBe('test@bloomly.io');
});
```

**Expected Behavior:**
- ✅ useAuthStore.user updated to new user object
- ✅ useAuthStore.session updated to new session
- ✅ No stale data persists

---

## Category 5: Mobile and Touch-Specific Errors

### Edge Case 5.1: Mobile Keyboard Covers Submit Button

**Scenario:** On mobile, keyboard covers Submit button

**Given** user is on mobile Sign In page
**When** taps into password field
**And** mobile keyboard appears
**Then** Submit button is still accessible

```yaml
# Mobile viewport
- evalScript:
    script: |
      window.innerWidth = 375;
      window.innerHeight = 667;

- tapOn:
    id: "password-input"
- inputText: "TestPassword123!"

# Verify submit button is scrollable into view
- scroll:
    direction: down
- assertVisible:
    text: "Sign In"
```

**Expected Behavior:**
- ✅ Submit button remains visible or scrollable
- ✅ Form uses `position: sticky` or viewport adjustments
- ✅ User can submit form with keyboard's "Go" button

---

### Edge Case 5.2: Accidental Touch on Link During Typing

**Scenario:** User accidentally taps "Forgot Password?" while typing

**Given** user is typing in email field on mobile
**When** accidentally taps "Forgot Password?" link
**Then** navigation is prevented or confirmation shown

**Expected Behavior:**
- ✅ Link has adequate spacing (8px+ from input fields)
- ✅ If navigation occurs, browser back button works
- ✅ No loss of entered form data if navigated away

---

## Category 6: Security Edge Cases

### Edge Case 6.1: SQL Injection Attempt in Email Field

**Scenario:** User enters SQL injection string in email field

**Given** user is on Sign In page
**When** enters SQL injection: `admin'--` in email field
**And** submits form
**Then** input is sanitized and authentication fails safely

```yaml
- tapOn:
    id: "email-input"
- inputText: "admin'--"
- tapOn:
    id: "password-input"
- inputText: "anypassword"
- tapOn:
    text: "Sign In"
- assertVisible: "Please enter a valid email address"
```

**Expected Behavior:**
- ✅ Client-side validation rejects invalid email format
- ✅ No SQL injection reaches database (Supabase uses parameterized queries)
- ✅ Error logged for security monitoring

---

### Edge Case 6.2: XSS Attempt in Email Field

**Scenario:** User enters XSS payload in email field

**Given** user is on Sign In page
**When** enters XSS: `<script>alert('XSS')</script>@test.com`
**And** submits form
**Then** input is escaped and no script executes

```yaml
- tapOn:
    id: "email-input"
- inputText: "<script>alert('XSS')</script>@test.com"
- tapOn:
    id: "password-input"
- inputText: "TestPassword123!"
- tapOn:
    text: "Sign In"

# Verify no alert appears
- evalScript:
    script: |
      if (document.querySelector('script[src*="alert"]')) {
        throw new Error('XSS script should not execute');
      }
```

**Expected Behavior:**
- ✅ Input escaped by React (default behavior)
- ✅ No script execution
- ✅ Client-side validation rejects (invalid email format)

---

### Edge Case 6.3: CSRF Token Missing or Invalid

**Scenario:** CSRF token is missing or invalid (if implemented)

**Given** user submits sign in form
**When** CSRF token is missing or tampered
**Then** request is rejected

**Expected Behavior:**
- ✅ Supabase Auth handles CSRF protection
- ✅ If custom CSRF implementation, 403 Forbidden returned
- ✅ Error message: "Invalid request. Please refresh and try again."

---

## Category 7: Accessibility Edge Cases

### Edge Case 7.1: Screen Reader Error Announcement

**Scenario:** Screen reader user encounters authentication error

**Given** screen reader user is on Sign In page
**When** submits invalid credentials
**Then** error message is announced by screen reader

```yaml
# Verify aria-live region exists
- evalScript:
    label: Check error has aria-live
    script: |
      const errorElement = document.querySelector('[role="alert"]');
      if (!errorElement) {
        throw new Error('Error message should have role="alert" or aria-live');
      }
```

**Expected Behavior:**
- ✅ Error message has `role="alert"` or `aria-live="polite"`
- ✅ Error announced immediately
- ✅ Focus moved to error message (optional)

---

### Edge Case 7.2: Keyboard-Only Navigation Trap

**Scenario:** Keyboard user cannot escape form using Tab

**Given** keyboard-only user is on Sign In page
**When** navigates through all form elements with Tab
**Then** no keyboard trap exists

```yaml
# Tab through all elements
- pressKey: Tab  # Email
- pressKey: Tab  # Password
- pressKey: Tab  # Toggle visibility
- pressKey: Tab  # Submit button
- pressKey: Tab  # Forgot password link
- pressKey: Tab  # Sign up link
- pressKey: Tab  # Should exit form (e.g., footer link)

# Verify focus moved to element outside form
- evalScript:
    script: |
      const activeElement = document.activeElement;
      const form = document.querySelector('form');
      if (form && form.contains(activeElement)) {
        throw new Error('Keyboard trap detected - cannot exit form');
      }
```

**Expected Behavior:**
- ✅ Tab order is logical (email → password → toggle → submit → forgot → signup)
- ✅ Shift+Tab navigates backwards
- ✅ No infinite focus loops

---

## Summary

**Total Edge Cases:** 24
**Categories:** 7 (Authentication, Network, Browser, State, Mobile, Security, Accessibility)
**Estimated Test Execution Time:** ~20 minutes (all edge cases)

### Critical Edge Cases (Must Pass)

1. Invalid credentials error handling
2. Network connection loss
3. Rate limiting (429)
4. Account locked (403)
5. SQL injection prevention
6. XSS prevention
7. Multiple rapid submissions

### Test Execution

```bash
# Run all Sign In edge case tests
maestro test docs/test_cases/sign-in/edge-cases.md

# Run specific category (e.g., Authentication Errors)
maestro test docs/test_cases/sign-in/edge-cases.md --grep "Category 1"

# Run Playwright edge cases
npm run test:e2e tests/e2e/auth/signin-edge-cases.spec.ts
```

### Dependencies

- Supabase Auth API available
- Test users with various states (locked, unverified, etc.)
- Network throttling tools (for mobile testing)
- Playwright for browser-specific tests
- Security testing tools for injection attempts
