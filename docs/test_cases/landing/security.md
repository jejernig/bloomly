# Landing Page - Security Test Cases

## Overview

This document covers security testing for the Bloomly.io Landing Page. While the landing page is a static, public page with no user authentication or data submission, it must still protect against common web vulnerabilities and ensure proper security headers are in place.

**Test Environment:** http://localhost:3060/
**Security Focus:** XSS prevention, CSP, external links, security headers
**Test Priority:** Medium (Public page with minimal attack surface)

---

## Security Scope

### What Landing Page Does NOT Have:
- No user authentication (public page)
- No form submissions (except optional newsletter)
- No sensitive data display
- No API endpoints
- No database queries
- No file uploads

### Security Concerns for Landing Page:
1. Cross-Site Scripting (XSS) in URL parameters
2. External link security (target="_blank" vulnerabilities)
3. Missing security headers
4. Content Security Policy (CSP)
5. Clickjacking protection
6. HTTPS enforcement

---

## Input Validation & Injection Protection

### Test Case 1: XSS in URL Parameters

**Scenario:** Attacker attempts XSS via URL parameters

**Test URL:**
```
http://localhost:3060/?ref=<script>alert('XSS')</script>
http://localhost:3060/?utm_source=<img src=x onerror=alert('XSS')>
```

**Given** attacker provides malicious URL parameter
**When** landing page loads
**Then**
- Parameter is sanitized or not rendered in DOM
- No JavaScript execution occurs
- No XSS popup or alert
- Console shows no errors related to invalid scripts

**Test Implementation (Playwright):**
```javascript
test('XSS in URL parameters is prevented', async ({ page }) => {
  const xssPayload = '<script>alert("XSS")</script>';
  await page.goto(`http://localhost:3060/?ref=${encodeURIComponent(xssPayload)}`);

  // Verify no alert popup
  const alertPromise = page.waitForEvent('dialog', { timeout: 1000 }).catch(() => null);
  const alert = await alertPromise;

  expect(alert).toBeNull(); // No alert should trigger

  // Verify XSS payload not in DOM as executable code
  const bodyText = await page.textContent('body');
  expect(bodyText).not.toContain('<script>');
});
```

**Expected Behavior:**
- Next.js/React automatically escapes user input
- URL parameters should not be rendered directly in DOM
- If analytics uses UTM parameters, they should be sanitized

---

### Test Case 2: SQL Injection (Not Applicable)

**Scenario:** SQL injection is not applicable to landing page

**Rationale:**
- Landing page makes no database queries
- No form submissions (except optional newsletter)
- All content is static

**If newsletter signup is implemented:**
- Backend API must use parameterized queries
- Input validation required on both client and server
- See data-validation.md for input validation tests

---

### Test Case 3: Command Injection (Not Applicable)

**Scenario:** Command injection is not applicable

**Rationale:**
- Landing page executes no server-side commands
- No file operations
- No system calls

---

### Test Case 4: Path Traversal (Not Applicable)

**Scenario:** Path traversal is not applicable

**Rationale:**
- No file access on landing page
- No user-provided file paths
- All assets served from CDN

---

## External Link Security

### Test Case 5: External Links Have Security Attributes

**Scenario:** Verify all external links have proper security attributes

**Given** landing page has external links (social media, partners)
**When** links are rendered
**Then**
- All external links have `target="_blank"`
- All external links have `rel="noopener noreferrer"`

**Security Attributes:**
- `target="_blank"`: Opens in new tab
- `rel="noopener"`: Prevents new page from accessing window.opener
- `rel="noreferrer"`: Prevents referrer information from being sent

**Test Implementation (Playwright):**
```javascript
test('External links have security attributes', async ({ page }) => {
  await page.goto('http://localhost:3060/');

  // Find all external links (href starting with http/https)
  const externalLinks = await page.locator('a[href^="http"]').all();

  for (const link of externalLinks) {
    const href = await link.getAttribute('href');
    const target = await link.getAttribute('target');
    const rel = await link.getAttribute('rel');

    // Verify target="_blank"
    expect(target).toBe('_blank');

    // Verify rel contains "noopener" and "noreferrer"
    expect(rel).toContain('noopener');
    expect(rel).toContain('noreferrer');
  }
});
```

**Vulnerable Example:**
```html
<!-- VULNERABLE: Missing rel attributes -->
<a href="https://example.com" target="_blank">Link</a>
```

**Secure Example:**
```html
<a href="https://example.com" target="_blank" rel="noopener noreferrer">Link</a>
```

---

### Test Case 6: mailto: Links Do Not Expose Email Headers

**Scenario:** Verify mailto links do not allow header injection

**Given** landing page has mailto links for support/legal
**When** links are rendered
**Then**
- Links are simple `mailto:email@example.com`
- No CC, BCC, or Subject parameters (to prevent abuse)
- No user-controlled input in mailto parameters

**Safe Example:**
```html
<a href="mailto:support@bloomly.io">support@bloomly.io</a>
```

**Vulnerable Example (Avoid):**
```html
<!-- AVOID: User can manipulate subject, cc, etc. -->
<a href="mailto:support@bloomly.io?cc=attacker@evil.com&subject=spam">Email</a>
```

---

## Security Headers

### Test Case 7: Content Security Policy (CSP)

**Scenario:** Verify CSP header is present and restrictive

**Expected CSP Header:**
```
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'unsafe-inline' 'unsafe-eval';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: https:;
  font-src 'self' data:;
  connect-src 'self' https://supabase.co;
  frame-ancestors 'none';
```

**Test Implementation (Playwright):**
```javascript
test('CSP header is present', async ({ page }) => {
  const response = await page.goto('http://localhost:3060/');

  const csp = response.headers()['content-security-policy'];
  expect(csp).toBeTruthy();

  // Verify key directives
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain('frame-ancestors');
});
```

**Note:** `'unsafe-inline'` and `'unsafe-eval'` may be required for Next.js in development. Production should have stricter CSP with nonces.

---

### Test Case 8: X-Frame-Options Header

**Scenario:** Prevent clickjacking attacks

**Expected Header:**
```
X-Frame-Options: DENY
```

**Test Implementation:**
```javascript
test('X-Frame-Options header is DENY', async ({ page }) => {
  const response = await page.goto('http://localhost:3060/');

  const xFrameOptions = response.headers()['x-frame-options'];
  expect(xFrameOptions).toBe('DENY');
});
```

**Purpose:** Prevents landing page from being embedded in iframes (clickjacking protection)

---

### Test Case 9: X-Content-Type-Options Header

**Scenario:** Prevent MIME sniffing attacks

**Expected Header:**
```
X-Content-Type-Options: nosniff
```

**Test Implementation:**
```javascript
test('X-Content-Type-Options header is nosniff', async ({ page }) => {
  const response = await page.goto('http://localhost:3060/');

  const xContentTypeOptions = response.headers()['x-content-type-options'];
  expect(xContentTypeOptions).toBe('nosniff');
});
```

**Purpose:** Forces browsers to respect declared Content-Type (prevents MIME sniffing)

---

### Test Case 10: Strict-Transport-Security (HSTS) Header

**Scenario:** Enforce HTTPS connections

**Expected Header:**
```
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
```

**Test Implementation:**
```javascript
test('HSTS header is present', async ({ page }) => {
  const response = await page.goto('https://bloomly.io/'); // Production URL

  const hsts = response.headers()['strict-transport-security'];
  expect(hsts).toBeTruthy();
  expect(hsts).toContain('max-age=31536000');
  expect(hsts).toContain('includeSubDomains');
});
```

**Purpose:** Forces browsers to always use HTTPS (prevents downgrade attacks)

**Note:** Only works over HTTPS. Localhost testing will not have HSTS.

---

### Test Case 11: X-XSS-Protection Header

**Scenario:** Enable browser XSS filtering

**Expected Header:**
```
X-XSS-Protection: 1; mode=block
```

**Test Implementation:**
```javascript
test('X-XSS-Protection header is present', async ({ page }) => {
  const response = await page.goto('http://localhost:3060/');

  const xssProtection = response.headers()['x-xss-protection'];
  expect(xssProtection).toBe('1; mode=block');
});
```

**Purpose:** Enables browser's built-in XSS filter (legacy, but still useful)

---

### Test Case 12: Referrer-Policy Header

**Scenario:** Control referrer information sent to external sites

**Expected Header:**
```
Referrer-Policy: strict-origin-when-cross-origin
```

**Test Implementation:**
```javascript
test('Referrer-Policy header is present', async ({ page }) => {
  const response = await page.goto('http://localhost:3060/');

  const referrerPolicy = response.headers()['referrer-policy'];
  expect(referrerPolicy).toBe('strict-origin-when-cross-origin');
});
```

**Purpose:** Limits referrer information sent to third parties (privacy protection)

---

### Test Case 13: Permissions-Policy Header

**Scenario:** Control browser features and APIs

**Expected Header:**
```
Permissions-Policy: geolocation=(), microphone=(), camera=()
```

**Test Implementation:**
```javascript
test('Permissions-Policy header is present', async ({ page }) => {
  const response = await page.goto('http://localhost:3060/');

  const permissionsPolicy = response.headers()['permissions-policy'];
  expect(permissionsPolicy).toBeTruthy();
  expect(permissionsPolicy).toContain('geolocation=()');
  expect(permissionsPolicy).toContain('microphone=()');
  expect(permissionsPolicy).toContain('camera=()');
});
```

**Purpose:** Disables unnecessary browser features (reduces attack surface)

---

## HTTPS Enforcement

### Test Case 14: HTTPS Redirect (Production)

**Scenario:** Verify HTTP requests redirect to HTTPS

**Test URL:** `http://bloomly.io` (production)

**Expected Behavior:**
- HTTP request redirects to HTTPS (301 or 302)
- Final URL is `https://bloomly.io`
- All subsequent requests use HTTPS

**Test Implementation (cURL):**
```bash
curl -I http://bloomly.io

# Expected:
# HTTP/1.1 301 Moved Permanently
# Location: https://bloomly.io
```

**Test Implementation (Playwright):**
```javascript
test('HTTP redirects to HTTPS', async ({ page }) => {
  const response = await page.goto('http://bloomly.io');

  // Verify final URL is HTTPS
  expect(page.url()).toMatch(/^https:\/\//);
});
```

**Note:** Vercel automatically enforces HTTPS redirects

---

### Test Case 15: Mixed Content Prevention

**Scenario:** Verify no mixed content warnings (HTTP content on HTTPS page)

**Test URL:** `https://bloomly.io`

**Expected Behavior:**
- All resources (images, CSS, JS) loaded over HTTPS
- No mixed content warnings in console
- All links relative or HTTPS

**Test Implementation (Playwright):**
```javascript
test('No mixed content warnings', async ({ page }) => {
  const mixedContentWarnings = [];

  page.on('console', msg => {
    if (msg.text().includes('Mixed Content')) {
      mixedContentWarnings.push(msg.text());
    }
  });

  await page.goto('https://bloomly.io');
  await page.waitForLoadState('networkidle');

  expect(mixedContentWarnings).toHaveLength(0);
});
```

---

## Sensitive Data Protection

### Test Case 16: No Sensitive Data in Client-Side Code

**Scenario:** Verify no API keys or secrets in JavaScript

**Given** landing page JavaScript is downloaded
**When** code is inspected
**Then**
- No Supabase service role key (only anon key is safe)
- No API keys exposed
- No hardcoded passwords or tokens
- Only public configuration exposed

**Test Implementation (Manual):**
```bash
# Build Next.js app
npm run build

# Search for potential secrets in JS bundles
grep -r "sk_" .next/static/chunks/
grep -r "secret" .next/static/chunks/
grep -r "password" .next/static/chunks/

# Should return no results
```

**Environment Variables:**
- ✅ Safe: `NEXT_PUBLIC_SUPABASE_URL`
- ✅ Safe: `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- ❌ Unsafe: `SUPABASE_SERVICE_ROLE_KEY` (server-only)
- ❌ Unsafe: `OPENAI_API_KEY` (server-only)

---

### Test Case 17: No Sensitive Data in HTML Source

**Scenario:** Verify no secrets in HTML source code

**Given** landing page HTML is viewed
**When** source is inspected
**Then**
- No API keys in HTML comments
- No internal URLs or dev server URLs
- No debug information

**Test Implementation:**
```javascript
test('No secrets in HTML source', async ({ page }) => {
  await page.goto('http://localhost:3060/');

  const htmlSource = await page.content();

  // Check for common secret patterns
  expect(htmlSource).not.toMatch(/sk_[a-zA-Z0-9]{32,}/); // Stripe secret key pattern
  expect(htmlSource).not.toMatch(/service_role_key/);
  expect(htmlSource).not.toMatch(/password.*=.*["'][^"']+["']/i);
});
```

---

## Client-Side Security

### Test Case 18: No localStorage/sessionStorage Abuse

**Scenario:** Verify no sensitive data stored in browser storage

**Given** landing page loads
**When** localStorage/sessionStorage is inspected
**Then**
- No sensitive data stored (passwords, tokens)
- Only non-sensitive data (theme preference, analytics ID)

**Test Implementation:**
```javascript
test('No sensitive data in localStorage', async ({ page }) => {
  await page.goto('http://localhost:3060/');

  const localStorage = await page.evaluate(() => {
    return JSON.stringify(window.localStorage);
  });

  const sessionStorage = await page.evaluate(() => {
    return JSON.stringify(window.sessionStorage);
  });

  // Verify no password patterns
  expect(localStorage).not.toMatch(/password/i);
  expect(sessionStorage).not.toMatch(/password/i);

  // Verify no API keys
  expect(localStorage).not.toMatch(/sk_/);
  expect(sessionStorage).not.toMatch(/service_role_key/);
});
```

---

## Newsletter Signup Security (If Implemented)

### Test Case 19: Email Validation and Sanitization

**Scenario:** Verify email input is validated and sanitized

**Given** newsletter signup form is present
**When** user submits email
**Then**
- Client-side HTML5 email validation
- Server-side regex validation
- Input sanitized before database insertion
- No SQL injection vulnerability

**Test Implementation:**
```javascript
test('Newsletter signup validates email', async ({ page }) => {
  await page.goto('http://localhost:3060/');

  const emailInput = page.locator('input[type="email"]');
  const submitButton = page.locator('button[type="submit"]');

  // Test invalid email
  await emailInput.fill('notanemail');
  await submitButton.click();

  // Verify validation error
  const validationMessage = await emailInput.evaluate(el => el.validationMessage);
  expect(validationMessage).toBeTruthy();

  // Test valid email
  await emailInput.fill('test@example.com');
  await submitButton.click();

  // Verify submission (or mock API response)
  await expect(page.locator('text=Successfully subscribed')).toBeVisible({ timeout: 3000 });
});
```

---

### Test Case 20: Rate Limiting (API Endpoint)

**Scenario:** Verify newsletter API has rate limiting

**Given** newsletter signup endpoint exists
**When** multiple requests are sent rapidly
**Then**
- After N requests, API returns 429 Too Many Requests
- User sees error message: "Too many requests. Please try again later."

**Expected Rate Limit:** 5 requests per minute per IP

**Test Implementation (API Test):**
```javascript
test('Newsletter API has rate limiting', async ({ request }) => {
  const endpoint = 'http://localhost:3060/api/newsletter/subscribe';

  // Send 6 requests rapidly
  const requests = [];
  for (let i = 0; i < 6; i++) {
    requests.push(
      request.post(endpoint, {
        data: { email: `test${i}@example.com` }
      })
    );
  }

  const responses = await Promise.all(requests);

  // Last request should be rate limited
  const lastResponse = responses[responses.length - 1];
  expect(lastResponse.status()).toBe(429);
});
```

---

## OWASP Top 10 Coverage

### Coverage Summary

| OWASP Top 10 (2021) | Applicable to Landing Page | Test Coverage |
|---------------------|---------------------------|---------------|
| A01: Broken Access Control | No (public page) | N/A |
| A02: Cryptographic Failures | No (no sensitive data) | N/A |
| A03: Injection | Yes (XSS) | ✅ Tested |
| A04: Insecure Design | Partial | ✅ Tested |
| A05: Security Misconfiguration | Yes (headers) | ✅ Tested |
| A06: Vulnerable Components | Yes (dependencies) | ✅ npm audit |
| A07: Authentication Failures | No (no auth) | N/A |
| A08: Software & Data Integrity | Yes (CSP) | ✅ Tested |
| A09: Logging & Monitoring | Partial | ⚠️ Manual |
| A10: SSRF | No (no backend requests) | N/A |

---

## Security Testing Checklist

### Input Validation
- [x] XSS in URL parameters
- [x] No SQL injection (not applicable)
- [x] No command injection (not applicable)
- [x] Email validation (if newsletter)

### External Links
- [x] All external links have target="_blank"
- [x] All external links have rel="noopener noreferrer"
- [x] mailto links are simple (no header injection)

### Security Headers
- [x] Content-Security-Policy present
- [x] X-Frame-Options: DENY
- [x] X-Content-Type-Options: nosniff
- [x] Strict-Transport-Security (HTTPS only)
- [x] X-XSS-Protection: 1; mode=block
- [x] Referrer-Policy present
- [x] Permissions-Policy present

### HTTPS
- [x] HTTP redirects to HTTPS (production)
- [x] No mixed content warnings
- [x] All resources loaded over HTTPS

### Sensitive Data
- [x] No secrets in client-side code
- [x] No secrets in HTML source
- [x] No sensitive data in localStorage/sessionStorage
- [x] Environment variables properly scoped

### Newsletter Signup (If Implemented)
- [x] Email validation
- [x] Input sanitization
- [x] Rate limiting
- [x] No SQL injection

---

## Known Security Limitations

1. **CSP with 'unsafe-inline':** Next.js requires `'unsafe-inline'` in development. Production should use nonces for stricter CSP.
2. **No Authentication:** Landing page is public by design (no security concerns).
3. **Minimal Attack Surface:** Static content with no user input (except optional newsletter).

---

## Security Best Practices

### Recommendations for Implementation

1. **Use Next.js Security Headers Config:**
```javascript
// next.config.js
const securityHeaders = [
  {
    key: 'X-Frame-Options',
    value: 'DENY'
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff'
  },
  {
    key: 'X-XSS-Protection',
    value: '1; mode=block'
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin'
  },
  {
    key: 'Permissions-Policy',
    value: 'geolocation=(), microphone=(), camera=()'
  }
];

module.exports = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders
      }
    ];
  }
};
```

2. **External Links Component:**
```typescript
// components/ExternalLink.tsx
export function ExternalLink({ href, children, ...props }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      {...props}
    >
      {children}
    </a>
  );
}
```

3. **Newsletter Signup with Validation:**
```typescript
// API route: pages/api/newsletter/subscribe.ts
import { z } from 'zod';

const emailSchema = z.string().email();

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Validate email
  const result = emailSchema.safeParse(req.body.email);
  if (!result.success) {
    return res.status(400).json({ error: 'Invalid email address' });
  }

  const email = result.data;

  // Rate limiting (implement with Redis or in-memory cache)
  // ...

  // Sanitize and save email
  // Use parameterized query (no SQL injection)
  // ...

  res.status(200).json({ success: true });
}
```

4. **Regular Security Audits:**
```bash
# Check for vulnerable dependencies
npm audit

# Fix vulnerabilities
npm audit fix

# Update dependencies regularly
npm outdated
npm update
```

---

## Future Security Enhancements

1. **Stricter CSP with Nonces:** Implement nonce-based CSP for production
2. **Subresource Integrity (SRI):** Add integrity attributes to external scripts
3. **Security.txt:** Add `/.well-known/security.txt` for vulnerability disclosure
4. **WAF Integration:** Use Vercel Firewall or Cloudflare WAF for DDoS protection
5. **Bot Protection:** Implement reCAPTCHA or Turnstile for newsletter signup
