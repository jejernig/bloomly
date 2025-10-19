# Sign Up Page - Edge Cases

## Overview

This document contains edge case testing scenarios for the Sign Up page. These tests validate error handling, validation failures, network issues, security vulnerabilities, and accessibility concerns.

**Page:** `/auth/signup`
**Test Priority:** High (Error handling is critical for user experience)
**Framework:** Playwright + Maestro

---

## Category 1: Authentication Errors

### Edge Case 1.1: Email Already Exists

**Scenario:** User attempts to sign up with email that already has an account

```typescript
import { test, expect } from '@playwright/test';

test('Email already exists error', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  // Enter email that already exists
  await page.fill('#email-input', 'existing@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Verify error message
  await expect(page.locator('[role="alert"]')).toContainText(
    'An account with this email already exists'
  );

  // Verify sign in link suggested
  await expect(page.locator('text=Sign in instead?')).toBeVisible();

  // Verify user remains on sign up page
  expect(page.url()).toBe('http://localhost:3060/auth/signup');
});
```

**Expected Result:**
- Error message displayed: "An account with this email already exists"
- Sign in link provided
- User not redirected

---

### Edge Case 1.2: Passwords Don't Match

**Scenario:** Password confirmation doesn't match original password

```typescript
test('Passwords do not match', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'newuser@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'DifferentPassword456!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Verify error on confirm password field
  await expect(page.locator('#confirm-password-error')).toContainText(
    "Passwords don't match"
  );

  // Verify submit button disabled
  await expect(page.locator('button:has-text("Create Account")')).toBeDisabled();
});
```

**Expected Result:**
- Inline error on confirm password field
- Submit button disabled
- Password fields remain filled (not cleared)

---

### Edge Case 1.3: Terms Not Accepted

**Scenario:** User attempts to submit form without accepting terms

```typescript
test('Terms of Service not accepted', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'newuser@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  // Don't check terms checkbox
  await page.click('text=Create Account');

  // Verify error on checkbox
  await expect(page.locator('#accept-terms-error')).toContainText(
    'You must accept the Terms of Service'
  );

  // Verify checkbox border turns red
  await expect(page.locator('#accept-terms-checkbox')).toHaveCSS(
    'border-color',
    'rgb(220, 38, 38)' // Tailwind red-600
  );
});
```

**Expected Result:**
- Error message below checkbox
- Checkbox border turns red
- Form not submitted

---

### Edge Case 1.4: Weak Password

**Scenario:** User enters password < 8 characters

```typescript
test('Password too short', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'newuser@bloomly.io');
  await page.fill('#password-input', 'Short1!');
  await page.fill('#confirm-password-input', 'Short1!');
  await page.check('#accept-terms-checkbox');

  // Verify immediate inline error
  await expect(page.locator('#password-error')).toContainText(
    'Password must be at least 8 characters'
  );

  // Verify submit button disabled
  await expect(page.locator('button:has-text("Create Account")')).toBeDisabled();
});
```

**Expected Result:**
- Inline error on password field (real-time validation)
- Submit button disabled
- Error appears immediately on blur

---

### Edge Case 1.5: Invalid Email Format

**Scenario:** User enters malformed email address

```typescript
test('Invalid email format', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  const invalidEmails = [
    'notanemail',
    'missing@domain',
    '@nodomain.com',
    'spaces in@email.com',
    'double@@domain.com'
  ];

  for (const email of invalidEmails) {
    await page.fill('#email-input', email);
    await page.fill('#password-input', 'SecurePassword123!');
    await page.blur('#email-input'); // Trigger validation

    // Verify error
    await expect(page.locator('#email-error')).toContainText(
      'Please enter a valid email address'
    );

    // Clear for next iteration
    await page.fill('#email-input', '');
  }
});
```

**Expected Result:**
- Error displayed for all invalid formats
- Submit button disabled
- Validation triggered on blur

---

### Edge Case 1.6: Empty Form Submission

**Scenario:** User clicks submit without entering any data

```typescript
test('Submit empty form', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  // Click submit immediately
  await page.click('text=Create Account');

  // Verify all required field errors
  await expect(page.locator('#email-error')).toContainText('Email is required');
  await expect(page.locator('#password-error')).toContainText('Password is required');
  await expect(page.locator('#confirm-password-error')).toContainText(
    'Please confirm your password'
  );
  await expect(page.locator('#accept-terms-error')).toContainText(
    'You must accept the Terms of Service'
  );

  // Verify focus on first invalid field (email)
  await expect(page.locator('#email-input')).toBeFocused();
});
```

**Expected Result:**
- All 4 field errors displayed
- Focus set to first invalid field
- Form not submitted

---

### Edge Case 1.7: Email Not Verified After Timeout

**Scenario:** User doesn't verify email within reasonable timeframe

```typescript
test('Email verification timeout', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  // Create account
  await page.fill('#email-input', 'timeout@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Wait on verification page
  await page.waitForURL(/\/auth\/verify-email/);

  // Simulate waiting 24 hours (mock system time)
  await page.evaluate(() => {
    const now = Date.now() + (24 * 60 * 60 * 1000); // +24 hours
    jest.setSystemTime(now);
  });

  // Attempt to verify with expired token
  await page.goto('http://localhost:3060/auth/callback?token=expired-token');

  // Verify error message
  await expect(page.locator('[role="alert"]')).toContainText(
    'Verification link has expired. Please request a new one.'
  );

  // Verify resend button available
  await expect(page.locator('text=Resend verification email')).toBeVisible();
});
```

**Expected Result:**
- Expired token detected
- Error message displayed
- Resend option provided

---

## Category 2: Network and API Errors

### Edge Case 2.1: Network Timeout

**Scenario:** Supabase API request times out (>30 seconds)

```typescript
test('Network timeout during signup', async ({ page, context }) => {
  // Intercept and delay API request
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

  // Verify form still filled (user doesn't lose data)
  await expect(page.locator('#email-input')).toHaveValue('timeout@bloomly.io');
});
```

**Expected Result:**
- Timeout error after 30 seconds
- Form data preserved
- Retry button available

---

### Edge Case 2.2: Offline Mode

**Scenario:** User attempts signup with no internet connection

```typescript
test('Sign up while offline', async ({ page, context }) => {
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

  // Verify retry button
  await expect(page.locator('text=Retry')).toBeVisible();

  // Restore connection
  await context.setOffline(false);

  // Click retry
  await page.click('text=Retry');

  // Verify successful submission
  await page.waitForURL(/\/auth\/verify-email/);
});
```

**Expected Result:**
- Offline detected immediately
- Error message with retry option
- Form data preserved
- Successful submission after reconnection

---

### Edge Case 2.3: Server Error (503 Service Unavailable)

**Scenario:** Supabase service temporarily unavailable

```typescript
test('503 Service Unavailable', async ({ page, context }) => {
  await context.route('**/auth/v1/signup', (route) =>
    route.fulfill({
      status: 503,
      body: JSON.stringify({
        error: 'Service Unavailable',
        message: 'Supabase Auth is temporarily unavailable'
      })
    })
  );

  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'unavailable@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Verify service unavailable error
  await expect(page.locator('[role="alert"]')).toContainText(
    'Service temporarily unavailable. Please try again in a few minutes.'
  );

  // Verify retry after delay message
  await expect(page.locator('text=Retrying in 30 seconds...')).toBeVisible();
});
```

**Expected Result:**
- Service unavailable error displayed
- Automatic retry after 30 seconds
- User can manually retry earlier

---

### Edge Case 2.4: Rate Limiting (429 Too Many Requests)

**Scenario:** User exceeds signup rate limit (10 attempts per 5 minutes)

```typescript
test('Rate limiting on signup attempts', async ({ page, context }) => {
  await context.route('**/auth/v1/signup', (route) =>
    route.fulfill({
      status: 429,
      body: JSON.stringify({
        error: 'Too Many Requests',
        message: 'Rate limit exceeded. Please try again later.'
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

  // Verify rate limit error
  await expect(page.locator('[role="alert"]')).toContainText(
    'Too many signup attempts. Please try again in 5 minutes.'
  );

  // Verify countdown timer
  await expect(page.locator('text=Retry in 4:59')).toBeVisible();

  // Verify submit button disabled
  await expect(page.locator('button:has-text("Create Account")')).toBeDisabled();
});
```

**Expected Result:**
- Rate limit error displayed
- Countdown timer shown
- Submit button disabled
- Automatic re-enable after 5 minutes

---

### Edge Case 2.5: Malformed JSON Response

**Scenario:** API returns invalid JSON

```typescript
test('Malformed JSON response from API', async ({ page, context }) => {
  await context.route('**/auth/v1/signup', (route) =>
    route.fulfill({
      status: 200,
      body: 'This is not JSON{malformed'
    })
  );

  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'malformed@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Verify parsing error
  await expect(page.locator('[role="alert"]')).toContainText(
    'Unexpected error occurred. Please try again.'
  );

  // Log error to console for debugging
  const consoleMessages = [];
  page.on('console', (msg) => consoleMessages.push(msg.text()));

  expect(consoleMessages).toContain('Failed to parse API response');
});
```

**Expected Result:**
- Generic error message (don't expose parsing details)
- Error logged to console for debugging
- Retry option available

---

## Category 3: Browser and Client-Side Issues

### Edge Case 3.1: JavaScript Disabled

**Scenario:** User has JavaScript disabled in browser

```typescript
test('JavaScript disabled', async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false
  });
  const page = await context.newPage();

  await page.goto('http://localhost:3060/auth/signup');

  // Verify noscript message
  await expect(page.locator('noscript')).toContainText(
    'JavaScript is required to use Bloomly.io. Please enable JavaScript and refresh the page.'
  );

  // Verify form not functional
  await expect(page.locator('#email-input')).not.toBeEditable();

  await context.close();
});
```

**Expected Result:**
- Noscript warning displayed
- Form disabled
- Instructions to enable JavaScript

---

### Edge Case 3.2: LocalStorage Unavailable

**Scenario:** Browser blocks localStorage (privacy mode)

```typescript
test('LocalStorage unavailable', async ({ page }) => {
  // Block localStorage
  await page.addInitScript(() => {
    delete window.localStorage;
  });

  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'nostorage@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Verify warning about session persistence
  await expect(page.locator('[role="alert"]')).toContainText(
    'Your browser is blocking local storage. You may be signed out after closing this tab.'
  );

  // Still allow signup to proceed
  await page.waitForURL(/\/auth\/verify-email/);
});
```

**Expected Result:**
- Warning displayed
- Signup still allowed
- Session stored in memory (not persisted)

---

### Edge Case 3.3: Browser Auto-Fill Conflict

**Scenario:** Browser auto-fills incorrect password

```typescript
test('Auto-fill password conflict', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  // Simulate browser auto-fill with saved password
  await page.evaluate(() => {
    const passwordInput = document.querySelector('#password-input') as HTMLInputElement;
    const confirmInput = document.querySelector('#confirm-password-input') as HTMLInputElement;

    passwordInput.value = 'AutoFilledPassword123!';
    confirmInput.value = 'DifferentPassword456!';

    // Trigger change events
    passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
    confirmInput.dispatchEvent(new Event('input', { bubbles: true }));
  });

  // Wait for validation
  await page.waitForTimeout(500);

  // Verify mismatch error
  await expect(page.locator('#confirm-password-error')).toContainText(
    "Passwords don't match"
  );
});
```

**Expected Result:**
- Validation detects mismatch even with auto-fill
- Error displayed
- Submit button disabled

---

### Edge Case 3.4: Multiple Form Submissions

**Scenario:** User double-clicks submit button

```typescript
test('Prevent double submission', async ({ page }) => {
  let requestCount = 0;

  await page.route('**/auth/v1/signup', (route) => {
    requestCount++;
    route.continue();
  });

  await page.goto('http://localhost:3060/auth/signup');

  await page.fill('#email-input', 'double@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');

  // Double click submit
  await page.click('text=Create Account', { clickCount: 2 });

  // Wait for any duplicate requests
  await page.waitForTimeout(2000);

  // Verify only 1 API request made
  expect(requestCount).toBe(1);

  // Verify button disabled after first click
  await expect(page.locator('button:has-text("Create Account")')).toBeDisabled();
});
```

**Expected Result:**
- Only 1 API request made
- Button disabled immediately after first click
- Loading state prevents duplicate submission

---

## Category 4: State Management Issues

### Edge Case 4.1: Zustand Store Sync Failure

**Scenario:** useAuthStore fails to update after signup

```typescript
test('Auth store sync failure', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  // Mock store update failure
  await page.evaluate(() => {
    window.mockAuthStoreFail = true;
  });

  await page.fill('#email-input', 'storesync@bloomly.io');
  await page.fill('#password-input', 'SecurePassword123!');
  await page.fill('#confirm-password-input', 'SecurePassword123!');
  await page.check('#accept-terms-checkbox');
  await page.click('text=Create Account');

  // Wait for API success but store failure
  await page.waitForTimeout(3000);

  // Verify fallback behavior (redirect to verification page still works)
  await page.waitForURL(/\/auth\/verify-email/);

  // Verify console warning logged
  const consoleMessages = [];
  page.on('console', (msg) => {
    if (msg.type() === 'warn') consoleMessages.push(msg.text());
  });

  expect(consoleMessages).toContain('Failed to update auth store');
});
```

**Expected Result:**
- Store sync failure logged
- User flow continues (failsafe)
- Verification page still accessible

---

## Category 5: Mobile and Touch-Specific

### Edge Case 5.1: Keyboard Covers Submit Button

**Scenario:** Mobile keyboard obscures submit button

```typescript
test('Mobile keyboard obscures submit button', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 }); // iPhone SE

  await page.goto('http://localhost:3060/auth/signup');

  // Focus on password field (keyboard appears)
  await page.click('#password-input');

  // Verify submit button still accessible via scroll
  await page.evaluate(() => {
    const submitButton = document.querySelector('button:has-text("Create Account")');
    submitButton?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // Wait for scroll animation
  await page.waitForTimeout(500);

  // Verify button is in viewport
  const submitButton = page.locator('button:has-text("Create Account")');
  await expect(submitButton).toBeInViewport();
});
```

**Expected Result:**
- Submit button scrolls into view automatically
- Button remains accessible with keyboard open
- No layout shift when keyboard appears

---

### Edge Case 5.2: Accidental Touch on Terms Link

**Scenario:** User accidentally taps Terms link instead of checkbox

```typescript
test('Accidental terms link tap', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });

  await page.goto('http://localhost:3060/auth/signup');

  // Tap on Terms link (inside label)
  await page.click('text=Terms of Service');

  // Verify opens in new tab (doesn't navigate away)
  const [newPage] = await Promise.all([
    page.context().waitForEvent('page'),
    page.click('text=Terms of Service')
  ]);

  expect(newPage.url()).toContain('/terms');

  // Verify original page still on signup
  expect(page.url()).toBe('http://localhost:3060/auth/signup');

  // Verify form data preserved
  await page.fill('#email-input', 'touch@bloomly.io');
  await expect(page.locator('#email-input')).toHaveValue('touch@bloomly.io');
});
```

**Expected Result:**
- Terms link opens in new tab
- Original page remains on signup
- Form data preserved

---

## Category 6: Security Vulnerabilities

### Edge Case 6.1: SQL Injection Attempt

**Scenario:** Malicious user attempts SQL injection in email field

```typescript
test('SQL injection in email field', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  const sqlInjections = [
    "' OR '1'='1",
    "'; DROP TABLE users; --",
    "admin'--",
    "' UNION SELECT * FROM users--"
  ];

  for (const injection of sqlInjections) {
    await page.fill('#email-input', injection);
    await page.fill('#password-input', 'SecurePassword123!');
    await page.fill('#confirm-password-input', 'SecurePassword123!');
    await page.check('#accept-terms-checkbox');
    await page.click('text=Create Account');

    // Verify sanitized and rejected
    await expect(page.locator('#email-error')).toContainText(
      'Please enter a valid email address'
    );

    // Clear for next iteration
    await page.fill('#email-input', '');
  }
});
```

**Expected Result:**
- All SQL injection attempts rejected
- Email validation catches malicious input
- Supabase parameterized queries prevent execution

---

### Edge Case 6.2: XSS Attempt

**Scenario:** Malicious user attempts XSS in form fields

```typescript
test('XSS attempt in email field', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  const xssPayloads = [
    '<script>alert("XSS")</script>',
    '<img src=x onerror=alert("XSS")>',
    'javascript:alert("XSS")',
    '<iframe src="javascript:alert(\'XSS\')"></iframe>'
  ];

  for (const payload of xssPayloads) {
    await page.fill('#email-input', payload);
    await page.blur('#email-input');

    // Verify React escapes HTML
    const emailValue = await page.inputValue('#email-input');
    expect(emailValue).toBe(payload); // Stored as plain text, not executed

    // Verify no alert dialog appears
    page.on('dialog', () => {
      throw new Error('XSS payload executed!');
    });

    // Clear for next iteration
    await page.fill('#email-input', '');
  }
});
```

**Expected Result:**
- XSS payloads treated as plain text
- React auto-escaping prevents execution
- No alert dialogs or script execution

---

## Category 7: Accessibility Issues

### Edge Case 7.1: Keyboard Trap in Form

**Scenario:** User gets trapped in form (cannot escape with keyboard)

```typescript
test('No keyboard trap in form', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  // Tab through all form elements
  await page.keyboard.press('Tab'); // Email
  await page.keyboard.press('Tab'); // Password
  await page.keyboard.press('Tab'); // Confirm password
  await page.keyboard.press('Tab'); // Tier select
  await page.keyboard.press('Tab'); // Terms checkbox
  await page.keyboard.press('Tab'); // Submit button
  await page.keyboard.press('Tab'); // Should exit form

  // Verify focus moved past form
  const focusedElement = await page.evaluate(() => document.activeElement?.tagName);
  expect(focusedElement).not.toBe('INPUT');
  expect(focusedElement).not.toBe('BUTTON');
});
```

**Expected Result:**
- Tab navigation moves through form sequentially
- User can escape form with keyboard
- No infinite loop or trap

---

### Edge Case 7.2: Screen Reader Announces Errors

**Scenario:** Error messages announced to screen reader users

```typescript
test('Screen reader error announcements', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup');

  // Submit empty form
  await page.click('text=Create Account');

  // Verify error has role="alert" (announced by screen readers)
  const emailError = page.locator('#email-error');
  await expect(emailError).toHaveAttribute('role', 'alert');
  await expect(emailError).toHaveAttribute('aria-live', 'assertive');

  // Verify error linked to input via aria-describedby
  const emailInput = page.locator('#email-input');
  const describedBy = await emailInput.getAttribute('aria-describedby');
  expect(describedBy).toContain('email-error');
});
```

**Expected Result:**
- Errors have `role="alert"` and `aria-live="assertive"`
- Errors linked to inputs via `aria-describedby`
- Screen readers announce errors immediately

---

## Summary

**Total Edge Cases:** 27

### Category Breakdown
- Authentication Errors: 7 cases
- Network/API Errors: 5 cases
- Browser/Client-Side: 4 cases
- State Management: 1 case
- Mobile/Touch: 2 cases
- Security Vulnerabilities: 2 cases
- Accessibility: 2 cases

### Critical Edge Cases (Must Pass)
✅ Email already exists
✅ Passwords don't match
✅ Terms not accepted
✅ Network timeout
✅ Rate limiting
✅ SQL injection prevention
✅ XSS prevention
✅ Keyboard accessibility

### Test Execution

```bash
# Run all edge case tests
npm run test:e2e tests/e2e/auth/signup-edge-cases.spec.ts

# Run specific category
npm run test:e2e tests/e2e/auth/signup-edge-cases.spec.ts -- --grep "Authentication Errors"

# Run critical edge cases only
npm run test:e2e tests/e2e/auth/signup-edge-cases.spec.ts -- --grep "@critical"
```

### Dependencies
- Playwright (browser automation)
- Supabase Auth API (user validation)
- React Hook Form + Zod (client-side validation)
- Jest (unit testing of validation logic)
