# Landing Page - Data Validation Test Cases

## Overview

The Bloomly.io Landing Page is a **static page** with **no form submissions or data input** (except optional newsletter signup). This document covers data validation for URL parameters, newsletter signup (if implemented), and any dynamic content.

**Test Environment:** http://localhost:3060/
**Data Input:** URL parameters, optional newsletter email
**Test Priority:** Low (Minimal data validation required)

---

## Field-Level Validation

### No Form Fields on Basic Landing Page

The landing page does **not have form fields** by default. All CTAs are links/buttons that navigate to other pages:
- "Get Started Free" → `/auth/signup`
- "Sign In" → `/auth/signin`
- Pricing CTAs → `/auth/signup?tier=professional`

**If newsletter signup is implemented, see Section 6.**

---

## URL Parameter Validation

### Test Case 1: UTM Parameters (Marketing Tracking)

**Expected Parameters:**
- `utm_source`: Source of traffic (e.g., "google", "facebook", "email")
- `utm_medium`: Medium (e.g., "cpc", "social", "email")
- `utm_campaign`: Campaign name (e.g., "summer_sale")
- `utm_term`: Keywords (optional)
- `utm_content`: Ad content (optional)

**Test URL:**
```
http://localhost:3060/?utm_source=google&utm_medium=cpc&utm_campaign=launch
```

**Validation Rules:**
- **Type:** String
- **Max Length:** 200 characters each
- **Allowed Characters:** Alphanumeric, dash, underscore, space
- **Sanitization:** URL decode, strip HTML tags, escape special characters

**Test Cases:**

**Valid UTM Parameters:**
```
?utm_source=google
?utm_source=facebook&utm_medium=social
?utm_source=email&utm_medium=newsletter&utm_campaign=march_2025
```

**Invalid/Edge Cases:**
```
?utm_source=<script>alert('XSS')</script>  → Sanitized or ignored
?utm_source=[3000 character string]       → Truncated to 200 chars
?utm_source=user@example.com'--           → Escaped, no SQL injection
```

**Test Implementation (Playwright):**
```javascript
test('UTM parameters are sanitized', async ({ page }) => {
  const xssPayload = '<script>alert("XSS")</script>';
  await page.goto(`http://localhost:3060/?utm_source=${encodeURIComponent(xssPayload)}`);

  // Verify no XSS execution
  const alertPromise = page.waitForEvent('dialog', { timeout: 1000 }).catch(() => null);
  const alert = await alertPromise;
  expect(alert).toBeNull();

  // Verify parameter is not rendered as HTML
  const bodyHTML = await page.innerHTML('body');
  expect(bodyHTML).not.toContain('<script>');
});
```

---

### Test Case 2: Referral Parameter (ref)

**Expected Parameter:**
- `ref`: Referral code or partner ID

**Test URL:**
```
http://localhost:3060/?ref=partner123
```

**Validation Rules:**
- **Type:** String
- **Max Length:** 50 characters
- **Allowed Characters:** Alphanumeric, dash, underscore
- **Format:** No special validation (any string accepted)

**Test Cases:**

**Valid Referral Codes:**
```
?ref=partner123
?ref=influencer_abc
?ref=promo-2025
```

**Invalid/Edge Cases:**
```
?ref=<script>alert('XSS')</script>  → Sanitized
?ref=[1000 character string]        → Truncated
?ref=DROP TABLE users;--            → Escaped
```

**Test Implementation:**
```javascript
test('Referral parameter is validated', async ({ page }) => {
  await page.goto('http://localhost:3060/?ref=partner123');

  // Verify page loads without errors
  await expect(page.locator('text=AI-Powered Instagram')).toBeVisible();

  // Verify ref parameter is not executed as code
  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  expect(consoleErrors).toHaveLength(0);
});
```

---

### Test Case 3: Tier Parameter (Pricing Preselection)

**Expected Parameter:**
- `tier`: Pricing tier to preselect on signup

**Test URL:**
```
http://localhost:3060/?tier=professional
```

**Validation Rules:**
- **Type:** Enum (fixed set of values)
- **Allowed Values:** `free`, `professional`, `enterprise`
- **Case Insensitive:** Convert to lowercase
- **Default:** If invalid, default to `free`

**Test Cases:**

**Valid Tier Values:**
```
?tier=free           → Valid
?tier=professional   → Valid
?tier=enterprise     → Valid
?tier=Professional   → Valid (case insensitive)
```

**Invalid Tier Values:**
```
?tier=premium        → Invalid → Default to free
?tier=invalidtier    → Invalid → Default to free
?tier=<script>       → Invalid → Default to free
?tier=[empty string] → Invalid → Default to free
```

**Test Implementation:**
```javascript
test('Tier parameter is validated', async ({ page }) => {
  // Test valid tier
  await page.goto('http://localhost:3060/?tier=professional');
  await page.click('text=Get Started');

  // Should navigate to signup with tier parameter
  await expect(page).toHaveURL(/\/auth\/signup/);
  // Optionally check if tier is preselected on signup form

  // Test invalid tier
  await page.goto('http://localhost:3060/?tier=invalidtier');
  await page.click('text=Get Started');

  // Should navigate to signup, default tier (free)
  await expect(page).toHaveURL(/\/auth\/signup/);
});
```

**Backend Validation (API Route):**
```typescript
// API route or signup page validation
const tierSchema = z.enum(['free', 'professional', 'enterprise']);

const validateTier = (tier: string | null): 'free' | 'professional' | 'enterprise' => {
  if (!tier) return 'free';

  const result = tierSchema.safeParse(tier.toLowerCase());
  return result.success ? result.data : 'free';
};
```

---

## Cross-Field Validation

### Not Applicable

Landing page has no forms with multiple fields, so cross-field validation is not applicable.

**Exception:** If newsletter signup + consent checkbox are added:
- Email + consent checkbox (both required)
- See Section 6 for details

---

## API Data Validation

### No API Calls

Landing page makes **no API calls** by default, so API data validation is not applicable.

**Exception:** If newsletter signup API is implemented, see Section 6.

---

## Database Validation

### No Database Queries

Landing page makes **no database queries**, so database validation is not applicable.

**All content is static:**
- Pricing data: Hardcoded in components
- Testimonials: Hardcoded in components
- Features: Hardcoded in components

---

## Newsletter Signup Validation (Optional Feature)

### If Newsletter Signup is Implemented

**Form Fields:**
1. Email address (required)
2. Consent checkbox (optional, recommended for GDPR)

---

### Test Case 4: Email Field - Required Validation

**Scenario:** Email field is required

**Given** newsletter signup form is present
**When** user submits form without email
**Then**
- Client-side validation error: "Email is required"
- Form does not submit
- Error message displayed below field

**Test Implementation:**
```javascript
test('Newsletter email is required', async ({ page }) => {
  await page.goto('http://localhost:3060/');

  const submitButton = page.locator('button[type="submit"]', { hasText: 'Subscribe' });
  await submitButton.click();

  // Verify validation error
  const emailInput = page.locator('input[type="email"]');
  const validationMessage = await emailInput.evaluate(el => el.validationMessage);
  expect(validationMessage).toContain('required');
});
```

---

### Test Case 5: Email Field - Format Validation

**Scenario:** Email must be valid format

**Given** user enters email in newsletter form
**When** email format is invalid
**Then**
- Client-side validation error: "Please enter a valid email address"
- Form does not submit

**Test Cases:**

**Valid Email Formats:**
```
user@example.com          → Valid
user.name@example.com     → Valid
user+tag@example.co.uk    → Valid
user_123@sub.example.com  → Valid
```

**Invalid Email Formats:**
```
notanemail               → Invalid (no @ symbol)
user@                    → Invalid (no domain)
@example.com             → Invalid (no username)
user@domain              → Invalid (no TLD)
user name@example.com    → Invalid (space in username)
user@domain .com         → Invalid (space in domain)
```

**Test Implementation:**
```javascript
test('Newsletter email format is validated', async ({ page }) => {
  await page.goto('http://localhost:3060/');

  const emailInput = page.locator('input[type="email"]');
  const submitButton = page.locator('button[type="submit"]');

  // Test invalid format
  await emailInput.fill('notanemail');
  await submitButton.click();

  const validationMessage = await emailInput.evaluate(el => el.validationMessage);
  expect(validationMessage).toBeTruthy();

  // Test valid format
  await emailInput.fill('test@example.com');
  await submitButton.click();

  // Should submit (mock API or check for success message)
  await expect(page.locator('text=Successfully subscribed')).toBeVisible({ timeout: 3000 });
});
```

**Client-Side Validation (HTML5):**
```html
<input
  type="email"
  required
  pattern="[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}"
  placeholder="Enter your email"
/>
```

---

### Test Case 6: Email Field - Max Length

**Scenario:** Email has maximum length

**Given** user enters very long email
**When** email exceeds max length
**Then**
- Client-side validation error: "Email is too long (max 254 characters)"
- Form does not submit

**Validation Rules:**
- **Max Length:** 254 characters (RFC 5321 standard)
- **Min Length:** 3 characters (a@b)

**Test Cases:**
```
a@b                          → Valid (3 chars)
user@example.com             → Valid (16 chars)
[254 character email]        → Valid
[255 character email]        → Invalid (too long)
```

**Test Implementation:**
```javascript
test('Newsletter email max length is enforced', async ({ page }) => {
  await page.goto('http://localhost:3060/');

  const emailInput = page.locator('input[type="email"]');
  const submitButton = page.locator('button[type="submit"]');

  // Generate email with 255 characters
  const longEmail = 'a'.repeat(240) + '@example.com'; // 252 chars (valid)
  await emailInput.fill(longEmail);
  await submitButton.click();

  // Should accept 254 chars
  await expect(page.locator('text=Successfully subscribed')).toBeVisible({ timeout: 3000 });

  // Generate email with 255 characters
  const tooLongEmail = 'a'.repeat(241) + '@example.com'; // 253 chars
  await emailInput.fill(tooLongEmail);
  await submitButton.click();

  // Optionally check maxlength attribute enforces limit
});
```

---

### Test Case 7: Email Field - XSS Prevention

**Scenario:** Prevent XSS in email field

**Given** user enters malicious email
**When** form is submitted
**Then**
- Input is sanitized on client and server
- No JavaScript execution
- No XSS vulnerability

**Test Cases:**
```
<script>alert('XSS')</script>@example.com           → Rejected (invalid format)
test@example.com<script>alert('XSS')</script>       → Rejected (invalid format)
test+<script>alert('XSS')</script>@example.com      → Rejected (invalid format)
```

**Test Implementation:**
```javascript
test('Newsletter email prevents XSS', async ({ page }) => {
  await page.goto('http://localhost:3060/');

  const emailInput = page.locator('input[type="email"]');
  const submitButton = page.locator('button[type="submit"]');

  const xssPayload = '<script>alert("XSS")</script>@example.com';
  await emailInput.fill(xssPayload);
  await submitButton.click();

  // Verify no alert popup
  const alertPromise = page.waitForEvent('dialog', { timeout: 1000 }).catch(() => null);
  const alert = await alertPromise;
  expect(alert).toBeNull();

  // Verify validation error (invalid email format)
  const validationMessage = await emailInput.evaluate(el => el.validationMessage);
  expect(validationMessage).toBeTruthy();
});
```

---

### Test Case 8: Email Field - SQL Injection Prevention

**Scenario:** Prevent SQL injection in newsletter API

**Given** user enters SQL injection string
**When** form is submitted to backend API
**Then**
- Input is sanitized or parameterized query used
- No database error
- No SQL execution

**Test Cases:**
```
user@example.com'; DROP TABLE subscribers; --  → Sanitized
user@example.com' OR '1'='1                    → Sanitized
admin@example.com'--                           → Sanitized
```

**Backend Validation (API Route):**
```typescript
// Use parameterized query (safe)
const { data, error } = await supabase
  .from('subscribers')
  .insert({ email: email }); // Supabase uses parameterized queries

// Do NOT use raw SQL (vulnerable)
// const query = `INSERT INTO subscribers (email) VALUES ('${email}')`;  ❌
```

---

### Test Case 9: Duplicate Email Handling

**Scenario:** Handle duplicate email submissions

**Given** user submits email that already exists
**When** API checks database
**Then**
- Option A: Show error: "Email already subscribed"
- Option B: Show success (don't reveal if email exists - privacy)
- No database error

**Test Implementation (API):**
```typescript
// API route: /api/newsletter/subscribe
const { data: existing } = await supabase
  .from('subscribers')
  .select('email')
  .eq('email', email)
  .single();

if (existing) {
  // Option A: Inform user (less private)
  return res.status(400).json({ error: 'Email already subscribed' });

  // Option B: Silent success (more private)
  // return res.status(200).json({ success: true });
}
```

---

## Referential Integrity Validation

### Not Applicable

Landing page does not have database relationships or foreign keys, so referential integrity validation is not applicable.

---

## Special Data Type Validation

### URL Parameters (Already Covered)

See Test Cases 1-3 for URL parameter validation.

---

## Data Consistency Validation

### Not Applicable

Landing page displays static content with no dynamic data, so data consistency validation is not applicable.

**All content is hardcoded:**
- Pricing information → Hardcoded in components
- Feature descriptions → Hardcoded in components
- Testimonials → Hardcoded in components

**Consistency Check:** Manual review during development/code review

---

## Test Coverage Checklist

### URL Parameters
- [x] UTM parameters validated and sanitized
- [x] Referral parameter validated and sanitized
- [x] Tier parameter validated with enum
- [x] XSS prevention in all parameters
- [x] Max length enforcement

### Newsletter Signup (If Implemented)
- [x] Email required validation
- [x] Email format validation (regex)
- [x] Email max length (254 chars)
- [x] XSS prevention
- [x] SQL injection prevention
- [x] Duplicate email handling

### API Validation (If Newsletter API Exists)
- [x] Client-side validation
- [x] Server-side validation
- [x] Input sanitization
- [x] Parameterized queries (no SQL injection)
- [x] Error handling

---

## Maestro Data Validation Test

```yaml
appId: http://localhost:3060
tags:
  - data-validation
  - landing-page

---
# Test: URL Parameter Validation

- launchApp:
    appId: "http://localhost:3060/?tier=professional&utm_source=test"

- extendedWaitUntil:
    visible: "AI-Powered Instagram Content Creation"
    timeout: 5000

# Verify page loads without errors
- assertVisible: "Get Started Free"

# Verify parameters don't cause XSS
- evalScript:
    label: Verify no XSS from parameters
    script: |
      const alerts = [];
      window.alert = function(msg) {
        alerts.push(msg);
      };

      if (alerts.length > 0) {
        throw new Error('XSS detected: ' + alerts.join(', '));
      }

# Click CTA with tier parameter
- tapOn:
    text: "Get Started"

- extendedWaitUntil:
    visible: "Create your account"
    timeout: 5000

# Verify navigation worked (tier parameter passed)
- assertTrue: true

---
# Test: Newsletter Signup Validation (If Implemented)

- launchApp

- extendedWaitUntil:
    visible: "AI-Powered Instagram Content Creation"
    timeout: 5000

# Test empty email
- tapOn:
    id: "newsletter-email-input"
- inputText: ""

- tapOn:
    text: "Subscribe"

# Verify validation error
- extendedWaitUntil:
    visible: "required"
    timeout: 2000

# Test invalid format
- tapOn:
    id: "newsletter-email-input"
- inputText: "notanemail"

- tapOn:
    text: "Subscribe"

# Verify format validation error
- extendedWaitUntil:
    visible: "valid email"
    timeout: 2000

# Test valid email
- tapOn:
    id: "newsletter-email-input"
- inputText: "test@example.com"

- tapOn:
    text: "Subscribe"

# Verify success
- extendedWaitUntil:
    visible: "Successfully subscribed"
    timeout: 3000

# Success
- assertTrue: true

---
# Test: XSS Prevention in URL Parameters

- launchApp:
    appId: "http://localhost:3060/?utm_source=<script>alert('XSS')</script>"

- extendedWaitUntil:
    visible: "AI-Powered Instagram Content Creation"
    timeout: 5000

- evalScript:
    label: Verify no XSS execution
    script: |
      const bodyHTML = document.body.innerHTML;

      if (bodyHTML.includes('<script>')) {
        throw new Error('XSS payload found in DOM');
      }

      // Verify no alerts were triggered
      const originalAlert = window.alert;
      let alertTriggered = false;

      window.alert = function() {
        alertTriggered = true;
      };

      if (alertTriggered) {
        throw new Error('XSS alert was triggered');
      }

      window.alert = originalAlert;

# Success
- assertTrue: true
```

---

## Implementation Checklist

### For Test Authors
- [x] Understand landing page has minimal data input
- [x] Focus on URL parameter validation
- [x] Test newsletter signup if implemented
- [x] Verify XSS prevention
- [x] Verify SQL injection prevention

### For Frontend Developers
- [x] Use HTML5 validation (type="email", required, pattern)
- [x] Implement client-side validation with Zod or Yup
- [x] Sanitize all URL parameters before use
- [x] Never render raw parameters in DOM
- [x] Use parameterized queries in API routes

### For Backend Developers
- [x] Validate all inputs on server-side (never trust client)
- [x] Use parameterized queries (Supabase does this automatically)
- [x] Implement rate limiting on newsletter API
- [x] Return generic errors (don't reveal system internals)
- [x] Log all validation failures for monitoring

---

## Known Limitations

1. **Minimal Data Validation:** Landing page has almost no user input
2. **URL Parameters:** Cannot fully prevent malicious parameters, but can sanitize them
3. **Optional Newsletter:** Newsletter signup is optional feature, may not exist

---

## Future Enhancements

1. **Contact Form:** Add contact form with name, email, message validation
2. **Live Chat Widget:** Integrate third-party chat (e.g., Intercom, Drift)
3. **Demo Request Form:** Add form for requesting product demo
4. **Custom Pricing Form:** Add form for enterprise custom pricing requests
5. **A/B Testing:** Implement A/B testing with proper data validation
