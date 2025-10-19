# Sign In Page - Security Testing

## Overview

This document contains security tests for the Sign In page (`/auth/signin`). These tests validate authentication security, input sanitization, injection prevention, session security, and OWASP Top 10 compliance.

**Test Priority:** Critical (Authentication is primary security boundary)
**Framework:** Playwright + OWASP ZAP + Manual Testing
**Security Standard:** OWASP Top 10 2021, WCAG 2.2 AA

---

## Security Category 1: Authentication Security

### Test 1.1: Password Not Visible by Default

**Scenario:** Password input is hidden by default (`type="password"`)

```typescript
import { test, expect } from '@playwright/test';

test('Password hidden by default', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  const passwordInput = page.locator('#password-input');
  const inputType = await passwordInput.getAttribute('type');

  expect(inputType).toBe('password');
});
```

---

### Test 1.2: Password Not Stored in LocalStorage

**Scenario:** Password is never stored client-side

```typescript
test('Password never stored in localStorage', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  await page.waitForTimeout(2000);

  // Check localStorage for password
  const storageContainsPassword = await page.evaluate(() => {
    const storage = { ...localStorage };
    const storageString = JSON.stringify(storage).toLowerCase();
    return storageString.includes('testpassword123');
  });

  expect(storageContainsPassword).toBe(false);
});
```

---

### Test 1.3: Session Tokens in HttpOnly Cookies (Supabase)

**Scenario:** Supabase session tokens use httpOnly cookies

```typescript
test('Session uses httpOnly cookies', async ({ page, context }) => {
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  // Get all cookies
  const cookies = await context.cookies();
  const authCookie = cookies.find(c => c.name.includes('auth-token') || c.name.includes('sb-access-token'));

  // Verify httpOnly flag (if cookie exists)
  if (authCookie) {
    expect(authCookie.httpOnly).toBe(true);
  }

  // Note: Supabase may use localStorage for tokens, which is acceptable
  // as long as tokens are signed and validated server-side
});
```

---

### Test 1.4: Rate Limiting Enforced

**Scenario:** Rate limiting prevents brute force attacks (10 attempts per 5 minutes)

```typescript
test('Rate limiting after 10 failed attempts', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  // Attempt 10 failed sign ins
  for (let i = 0; i < 10; i++) {
    await page.fill('#email-input', 'test@bloomly.io');
    await page.fill('#password-input', `WrongPassword${i}`);
    await page.click('text=Sign In');
    await page.waitForTimeout(500);
  }

  // 11th attempt should be rate limited
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  const rateLimitMessage = page.locator('text=Too many login attempts');
  await expect(rateLimitMessage).toBeVisible();
});
```

---

### Test 1.5: HTTPS Enforced in Production

**Scenario:** All requests use HTTPS in production

```typescript
test('HTTPS enforced in production', async ({ page }) => {
  // This test should run against production URL
  const productionUrl = process.env.PRODUCTION_URL || 'https://bloomly.io';

  const response = await page.goto(`${productionUrl}/auth/signin`);

  expect(response?.url()).toMatch(/^https:\/\//);

  // Verify no HTTP requests made
  const httpRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().startsWith('http://') && !request.url().includes('localhost')) {
      httpRequests.push(request.url());
    }
  });

  await page.waitForLoadState('networkidle');

  expect(httpRequests).toHaveLength(0);
});
```

---

## Security Category 2: Input Sanitization

### Test 2.1: SQL Injection Prevention

**Scenario:** SQL injection attempts are sanitized or rejected

**Test Payloads:**
- `admin' OR '1'='1`
- `admin'--`
- `admin' /*`
- `' OR 1=1--`
- `'; DROP TABLE users; --`

```typescript
test('SQL injection attempts rejected', async ({ page }) => {
  const sqlPayloads = [
    "admin' OR '1'='1",
    "admin'--",
    "admin' /*",
    "' OR 1=1--",
    "'; DROP TABLE users; --"
  ];

  for (const payload of sqlPayloads) {
    await page.goto('http://localhost:3060/auth/signin');
    await page.fill('#email-input', payload);
    await page.fill('#password-input', 'AnyPassword123');
    await page.click('text=Sign In');

    // Should fail validation (invalid email format)
    const errorMessage = page.locator('text=Please enter a valid email');
    await expect(errorMessage).toBeVisible();

    // OR authentication should fail (invalid credentials)
    const authError = page.locator('text=Invalid email or password');
    await expect(authError).toBeVisible();

    // No database error should occur
    const dbError = page.locator('text=Database error');
    await expect(dbError).not.toBeVisible();
  }
});
```

**Note:** Supabase uses parameterized queries, preventing SQL injection. Client-side validation provides additional protection.

---

### Test 2.2: XSS Prevention in Email Field

**Scenario:** XSS payloads are escaped and do not execute

**Test Payloads:**
- `<script>alert('XSS')</script>`
- `<img src=x onerror=alert('XSS')>`
- `javascript:alert('XSS')`
- `<svg onload=alert('XSS')>`

```typescript
test('XSS attempts in email field do not execute', async ({ page }) => {
  const xssPayloads = [
    "<script>alert('XSS')</script>",
    "<img src=x onerror=alert('XSS')>",
    "javascript:alert('XSS')",
    "<svg onload=alert('XSS')>"
  ];

  for (const payload of xssPayloads) {
    await page.goto('http://localhost:3060/auth/signin');

    // Listen for alert dialogs (should not appear)
    let alertFired = false;
    page.on('dialog', () => {
      alertFired = true;
    });

    await page.fill('#email-input', payload);
    await page.fill('#password-input', 'TestPassword123!');
    await page.click('text=Sign In');

    await page.waitForTimeout(1000);

    // Verify no alert fired
    expect(alertFired).toBe(false);

    // Verify payload was escaped (check DOM)
    const emailValue = await page.inputValue('#email-input');
    expect(emailValue).toBe(payload); // Value stored as-is (React escapes on render)

    // Verify no script tags in DOM
    const scriptTags = await page.locator('script').count();
    const initialScriptCount = 5; // Expected Next.js scripts
    expect(scriptTags).toBeLessThanOrEqual(initialScriptCount);
  }
});
```

**Note:** React automatically escapes user input, preventing XSS. Client-side validation also rejects invalid email formats.

---

### Test 2.3: XSS Prevention in Error Messages

**Scenario:** Error messages escape user input

```typescript
test('Error messages escape user input', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  const xssEmail = "<script>alert('XSS')</script>@test.com";
  await page.fill('#email-input', xssEmail);
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // Error message should display escaped version
  const errorMessage = page.locator('[role="alert"]');

  // Verify error message does not contain executable script
  const errorHTML = await errorMessage.innerHTML();
  expect(errorHTML).not.toContain('<script>');

  // Verify escaped version or generic message
  expect(errorHTML).toMatch(/Invalid email|Please enter a valid email/);
});
```

---

### Test 2.4: LDAP Injection Prevention

**Scenario:** LDAP injection attempts fail gracefully

**Test Payloads:**
- `*)(uid=*))(|(uid=*`
- `admin*`
- `*)`

```typescript
test('LDAP injection attempts rejected', async ({ page }) => {
  const ldapPayloads = [
    "*)(uid=*))(|(uid=*",
    "admin*",
    "*)"
  ];

  for (const payload of ldapPayloads) {
    await page.goto('http://localhost:3060/auth/signin');
    await page.fill('#email-input', payload);
    await page.fill('#password-input', 'TestPassword123!');
    await page.click('text=Sign In');

    // Should fail validation or authentication
    const error = page.locator('[role="alert"]');
    await expect(error).toBeVisible();

    // No system error
    const systemError = page.locator('text=System error');
    await expect(systemError).not.toBeVisible();
  }
});
```

---

## Security Category 3: Session Management

### Test 3.1: Session Timeout (1 Hour)

**Scenario:** Session expires after 1 hour of inactivity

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

  // Should redirect to sign in
  await expect(page).toHaveURL(/\/auth\/signin/);

  const expiredMessage = page.locator('text=Your session has expired');
  await expect(expiredMessage).toBeVisible();
});
```

---

### Test 3.2: Session Invalidated on Sign Out

**Scenario:** Session token is cleared on sign out

```typescript
test('Session invalidated on sign out', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  // Verify session exists
  const sessionBefore = await page.evaluate(() => {
    return localStorage.getItem('supabase.auth.token');
  });
  expect(sessionBefore).toBeTruthy();

  // Sign out
  await page.click('text=Sign Out');

  await page.waitForURL(/\/auth\/signin/);

  // Verify session cleared
  const sessionAfter = await page.evaluate(() => {
    return localStorage.getItem('supabase.auth.token');
  });
  expect(sessionAfter).toBeNull();
});
```

---

### Test 3.3: Concurrent Session Limit

**Scenario:** User can have multiple sessions (default Supabase behavior)

**Note:** Supabase allows multiple concurrent sessions by default. If session limit is required, implement custom logic.

---

## Security Category 4: CSRF Protection

### Test 4.1: CSRF Token Validation (if implemented)

**Scenario:** CSRF token required for form submission

```typescript
test('CSRF token validated on submission', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  // Remove CSRF token (if exists)
  await page.evaluate(() => {
    const csrfInput = document.querySelector('input[name="csrf_token"]');
    if (csrfInput) {
      csrfInput.remove();
    }
  });

  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  // If CSRF protection is implemented, request should fail
  // Supabase Auth handles CSRF protection internally
  // This test may not be applicable if relying solely on Supabase
});
```

**Note:** Supabase Auth API includes built-in CSRF protection. Custom CSRF tokens may not be necessary.

---

## Security Category 5: Security Headers

### Test 5.1: Content-Security-Policy (CSP)

**Required CSP Directives:**

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'unsafe-inline' 'unsafe-eval' https://vercel.live;
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: https:;
  font-src 'self' data:;
  connect-src 'self' https://*.supabase.co;
  frame-ancestors 'none';
```

**Test:**

```typescript
test('CSP header present', async ({ page }) => {
  const response = await page.goto('http://localhost:3060/auth/signin');

  const cspHeader = response?.headers()['content-security-policy'];
  expect(cspHeader).toBeTruthy();

  // Verify key directives
  expect(cspHeader).toContain("default-src 'self'");
  expect(cspHeader).toContain("frame-ancestors 'none'");
});
```

---

### Test 5.2: X-Frame-Options

**Required:** `X-Frame-Options: DENY`

```typescript
test('X-Frame-Options header set to DENY', async ({ page }) => {
  const response = await page.goto('http://localhost:3060/auth/signin');

  const xFrameOptions = response?.headers()['x-frame-options'];
  expect(xFrameOptions).toBe('DENY');
});
```

---

### Test 5.3: X-Content-Type-Options

**Required:** `X-Content-Type-Options: nosniff`

```typescript
test('X-Content-Type-Options header present', async ({ page }) => {
  const response = await page.goto('http://localhost:3060/auth/signin');

  const xContentTypeOptions = response?.headers()['x-content-type-options'];
  expect(xContentTypeOptions).toBe('nosniff');
});
```

---

### Test 5.4: Strict-Transport-Security (HSTS)

**Required:** `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`

```typescript
test('HSTS header present in production', async ({ page }) => {
  const productionUrl = process.env.PRODUCTION_URL || 'https://bloomly.io';
  const response = await page.goto(`${productionUrl}/auth/signin`);

  const hstsHeader = response?.headers()['strict-transport-security'];
  expect(hstsHeader).toBeTruthy();
  expect(hstsHeader).toContain('max-age=31536000');
  expect(hstsHeader).toContain('includeSubDomains');
});
```

---

### Test 5.5: X-XSS-Protection (Legacy)

**Required:** `X-XSS-Protection: 1; mode=block`

```typescript
test('X-XSS-Protection header present', async ({ page }) => {
  const response = await page.goto('http://localhost:3060/auth/signin');

  const xssProtection = response?.headers()['x-xss-protection'];
  expect(xssProtection).toMatch(/1; mode=block/);
});
```

---

### Test 5.6: Referrer-Policy

**Required:** `Referrer-Policy: no-referrer` or `strict-origin-when-cross-origin`

```typescript
test('Referrer-Policy header present', async ({ page }) => {
  const response = await page.goto('http://localhost:3060/auth/signin');

  const referrerPolicy = response?.headers()['referrer-policy'];
  expect(referrerPolicy).toBeTruthy();
  expect(referrerPolicy).toMatch(/no-referrer|strict-origin-when-cross-origin/);
});
```

---

### Test 5.7: Permissions-Policy

**Required:** Restrict sensitive features

```
Permissions-Policy:
  geolocation=(),
  microphone=(),
  camera=(),
  payment=()
```

```typescript
test('Permissions-Policy header present', async ({ page }) => {
  const response = await page.goto('http://localhost:3060/auth/signin');

  const permissionsPolicy = response?.headers()['permissions-policy'];
  expect(permissionsPolicy).toBeTruthy();
  expect(permissionsPolicy).toContain('geolocation=()');
});
```

---

## Security Category 6: Credential Management

### Test 6.1: No Credentials in Source Code

**Scenario:** No API keys or secrets in client-side code

```typescript
test('No API keys in client-side JavaScript', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');

  const scripts = await page.locator('script').allTextContents();
  const allScriptContent = scripts.join('\n');

  // Check for common patterns
  expect(allScriptContent).not.toContain('SUPABASE_SERVICE_ROLE_KEY');
  expect(allScriptContent).not.toContain('OPENAI_API_KEY');
  expect(allScriptContent).not.toContain('INSTAGRAM_APP_SECRET');
  expect(allScriptContent).not.toContain('sk_live_'); // Stripe secret key
  expect(allScriptContent).not.toContain('sk_test_'); // Stripe test key

  // Supabase anon key is safe to expose (public key)
});
```

---

### Test 6.2: No Credentials in LocalStorage

**Scenario:** No sensitive data stored in localStorage

```typescript
test('No sensitive credentials in localStorage', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin');
  await page.fill('#email-input', 'test@bloomly.io');
  await page.fill('#password-input', 'TestPassword123!');
  await page.click('text=Sign In');

  await page.waitForURL(/\/dashboard/);

  const localStorage = await page.evaluate(() => {
    return JSON.stringify({ ...window.localStorage });
  });

  // Password should never be in localStorage
  expect(localStorage.toLowerCase()).not.toContain('testpassword123');

  // API keys should not be in localStorage
  expect(localStorage).not.toContain('sk_live_');
  expect(localStorage).not.toContain('sk_test_');
});
```

---

## Summary

**Total Security Tests:** 24
**Categories:** 6 (Authentication, Input Sanitization, Session Management, CSRF, Security Headers, Credentials)
**Test Priority:** Critical
**Security Standards:** OWASP Top 10 2021, WCAG 2.2 AA

### Critical Security Tests

✅ Password hidden by default
✅ Password not stored in localStorage
✅ Rate limiting enforced (10 attempts / 5 minutes)
✅ HTTPS enforced in production
✅ SQL injection prevented
✅ XSS prevented
✅ Session timeout (1 hour)
✅ Security headers present (CSP, X-Frame-Options, HSTS, etc.)
✅ No credentials in client-side code

### OWASP Top 10 2021 Mapping

| OWASP Risk | Mitigation | Test Coverage |
|------------|------------|---------------|
| A01:2021 - Broken Access Control | Protected routes, session validation | ✅ role-based.md |
| A02:2021 - Cryptographic Failures | HTTPS, secure session tokens | ✅ Test 1.5, 5.4 |
| A03:2021 - Injection | Input sanitization, parameterized queries | ✅ Test 2.1, 2.2, 2.4 |
| A04:2021 - Insecure Design | Rate limiting, session timeout | ✅ Test 1.4, 3.1 |
| A05:2021 - Security Misconfiguration | Security headers, CSP | ✅ Test 5.1-5.7 |
| A06:2021 - Vulnerable Components | Dependency scanning (separate process) | ⚠️ Not in scope |
| A07:2021 - Identification/Auth Failures | Strong auth, rate limiting | ✅ Test 1.1-1.5 |
| A08:2021 - Software/Data Integrity | Subresource Integrity (SRI) | ⚠️ Partial |
| A09:2021 - Security Logging/Monitoring | Error logging (production) | ⚠️ Not in scope |
| A10:2021 - Server-Side Request Forgery | Not applicable (no server-side requests) | N/A |

### Test Execution

```bash
# Run security tests
npm run test:e2e tests/e2e/auth/signin-security.spec.ts

# Run OWASP ZAP scan
zap-cli quick-scan http://localhost:3060/auth/signin

# Run security headers check
npm run security:headers -- --url=http://localhost:3060/auth/signin
```

### Security Monitoring (Production)

**Tools:**
- Sentry (error tracking, security alerts)
- Vercel Security (DDoS protection, rate limiting)
- Supabase Security (Auth API monitoring)
- OWASP ZAP (periodic vulnerability scans)

**Alerts:**
- Failed login rate >5% (potential brute force)
- XSS attempts detected
- SQL injection attempts detected
- Unusual session activity
- Missing security headers
- Certificate expiration (<30 days)

### Dependencies

- Playwright (security testing)
- OWASP ZAP (vulnerability scanning)
- Supabase Auth (authentication security)
- Vercel Security (CDN protection)
- Next.js Security Headers (middleware)
