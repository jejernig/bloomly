# Sign Up Page - Green Path Testing

## Overview

This document contains happy path test scenarios for the Sign Up page. These tests validate successful user registration flows with different subscription tiers, email verification, and post-signup navigation.

**Page:** `/auth/signup`
**Test Priority:** Critical (User registration is essential for platform onboarding)
**Framework:** Maestro (YAML-based E2E testing)

---

## Test Flow 1: Successful Sign Up with Free Tier

**Scenario:** User creates account with Free tier and receives verification email

**Given:** User is on sign up page
**When:** User completes form with valid data and Free tier
**Then:** User redirected to verification page and email sent

```yaml
appId: com.bloomly.web
---
# Test Flow 1: Successful Sign Up with Free Tier

- launchApp
- tapOn:
    text: "Sign Up"
- extendedWaitUntil:
    visible: "Create your account"
    timeout: 5000

# Enter email
- tapOn:
    id: "email-input"
- inputText: "newuser@bloomly.io"

# Enter password
- tapOn:
    id: "password-input"
- inputText: "SecurePassword123!"

# Confirm password
- tapOn:
    id: "confirm-password-input"
- inputText: "SecurePassword123!"

# Select Free tier (default)
- assertVisible:
    id: "tier-select"
- assertVisible:
    text: "Free - $0/month"

# Accept terms
- tapOn:
    id: "accept-terms-checkbox"
- assertVisible:
    id: "accept-terms-checkbox"
    enabled: true

# Submit form
- tapOn:
    text: "Create Account"

# Verify loading state
- assertVisible:
    text: "Creating account..."

# Verify redirect to email verification page
- extendedWaitUntil:
    visible: "Verify your email"
    timeout: 10000

- assertVisible:
    text: "We've sent a verification email to newuser@bloomly.io"

# Verify success toast
- assertVisible:
    text: "Account created successfully"
```

**Expected Result:**
- User account created in Supabase
- Verification email sent to `newuser@bloomly.io`
- User redirected to `/auth/verify-email?email=newuser@bloomly.io`
- Success toast displayed

**Verification:**
```sql
-- Check user created in database
SELECT id, email, email_confirmed_at, subscription_tier
FROM auth.users
WHERE email = 'newuser@bloomly.io';

-- Expected: email_confirmed_at = NULL (pending verification)
-- Expected: subscription_tier = 'free'
```

---

## Test Flow 2: Successful Sign Up with Professional Tier

**Scenario:** User creates account with Professional tier ($29/month)

**Given:** User is on sign up page
**When:** User selects Professional tier
**Then:** Account created with correct tier assigned

```yaml
appId: com.bloomly.web
---
# Test Flow 2: Successful Sign Up with Professional Tier

- launchApp
- tapOn:
    text: "Sign Up"
- extendedWaitUntil:
    visible: "Create your account"
    timeout: 5000

# Enter credentials
- tapOn:
    id: "email-input"
- inputText: "prouser@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "SecurePassword123!"
- tapOn:
    id: "confirm-password-input"
- inputText: "SecurePassword123!"

# Select Professional tier
- tapOn:
    id: "tier-select"
- tapOn:
    text: "Professional - $29/month"
- assertVisible:
    text: "100 AI generations/month"

# Accept terms and submit
- tapOn:
    id: "accept-terms-checkbox"
- tapOn:
    text: "Create Account"

# Verify redirect
- extendedWaitUntil:
    visible: "Verify your email"
    timeout: 10000

- assertVisible:
    text: "Professional tier selected"
```

**Expected Result:**
- User account created with `subscription_tier = 'professional'`
- Professional tier features available after email verification
- Billing setup triggered (Stripe integration)

---

## Test Flow 3: Successful Sign Up with Enterprise Tier

**Scenario:** User creates account with Enterprise tier ($99/month)

**Given:** User is on sign up page
**When:** User selects Enterprise tier
**Then:** Account created with Enterprise access

```yaml
appId: com.bloomly.web
---
# Test Flow 3: Successful Sign Up with Enterprise Tier

- launchApp
- tapOn:
    text: "Sign Up"
- extendedWaitUntil:
    visible: "Create your account"
    timeout: 5000

# Enter credentials
- tapOn:
    id: "email-input"
- inputText: "enterprise@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "SecurePassword123!"
- tapOn:
    id: "confirm-password-input"
- inputText: "SecurePassword123!"

# Select Enterprise tier
- tapOn:
    id: "tier-select"
- tapOn:
    text: "Enterprise - $99/month"
- assertVisible:
    text: "Unlimited AI generations"
- assertVisible:
    text: "Team collaboration"

# Accept terms and submit
- tapOn:
    id: "accept-terms-checkbox"
- tapOn:
    text: "Create Account"

# Verify redirect
- extendedWaitUntil:
    visible: "Verify your email"
    timeout: 10000

- assertVisible:
    text: "Enterprise tier selected"
```

**Expected Result:**
- User account created with `subscription_tier = 'enterprise'`
- Enterprise features available after verification
- Team collaboration enabled
- API access granted

---

## Test Flow 4: Password Visibility Toggle

**Scenario:** User toggles password visibility while typing

**Given:** User is filling out sign up form
**When:** User clicks "Show password" icon
**Then:** Password text becomes visible

```yaml
appId: com.bloomly.web
---
# Test Flow 4: Password Visibility Toggle

- launchApp
- tapOn:
    text: "Sign Up"
- extendedWaitUntil:
    visible: "Create your account"
    timeout: 5000

# Enter password
- tapOn:
    id: "password-input"
- inputText: "SecurePassword123!"

# Verify password hidden by default
- assertVisible:
    id: "password-input"
    type: "password"

# Click show password toggle
- tapOn:
    id: "toggle-password-visibility"

# Verify password now visible
- assertVisible:
    id: "password-input"
    type: "text"

# Verify password text displayed
- assertVisible:
    text: "SecurePassword123!"

# Toggle back to hidden
- tapOn:
    id: "toggle-password-visibility"

# Verify password hidden again
- assertVisible:
    id: "password-input"
    type: "password"
```

**Expected Result:**
- Password toggles between hidden (•••) and visible text
- Confirm password field also has toggle
- Toggle icon changes (eye → eye-slash)

---

## Test Flow 5: Navigate to Sign In

**Scenario:** Existing user navigates to sign in page

**Given:** User is on sign up page
**When:** User clicks "Already have an account? Sign in"
**Then:** User navigated to `/auth/signin`

```yaml
appId: com.bloomly.web
---
# Test Flow 5: Navigate to Sign In

- launchApp
- tapOn:
    text: "Sign Up"
- extendedWaitUntil:
    visible: "Create your account"
    timeout: 5000

# Click sign in link
- assertVisible:
    text: "Already have an account?"
- tapOn:
    text: "Sign in"

# Verify redirect to sign in page
- extendedWaitUntil:
    visible: "Sign in to your account"
    timeout: 5000

- assertVisible:
    id: "email-input"
- assertVisible:
    id: "password-input"
- assertNotVisible:
    id: "confirm-password-input"
```

**Expected Result:**
- Navigation to `/auth/signin`
- Sign in form displayed (no password confirmation field)
- URL updated in browser

---

## Test Flow 6: Already Authenticated User Redirect

**Scenario:** Authenticated user attempts to access sign up page

**Given:** User is already signed in
**When:** User navigates to `/auth/signup`
**Then:** User auto-redirected to `/dashboard`

```yaml
appId: com.bloomly.web
---
# Test Flow 6: Already Authenticated User Redirect

# Sign in first
- launchApp
- tapOn:
    text: "Sign In"
- tapOn:
    id: "email-input"
- inputText: "existing@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "ExistingPassword123!"
- tapOn:
    text: "Sign In"

# Wait for dashboard
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 10000

# Attempt to navigate to sign up page
- tapOn:
    id: "browser-url-bar"
- inputText: "http://localhost:3060/auth/signup"
- pressKey: "Enter"

# Verify auto-redirect back to dashboard
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 3000

- assertNotVisible:
    text: "Create your account"

# Verify toast message
- assertVisible:
    text: "You are already signed in"
```

**Expected Result:**
- Authenticated user cannot access sign up page
- Auto-redirect to `/dashboard`
- Informational toast displayed

---

## Test Flow 7: Mobile Sign Up Flow

**Scenario:** User creates account on mobile device

**Given:** User on mobile device (Pixel 5, iPhone 12)
**When:** User completes sign up form
**Then:** Mobile-optimized experience with touch gestures

```yaml
appId: com.bloomly.web
device: Pixel 5
---
# Test Flow 7: Mobile Sign Up Flow

- launchApp
- tapOn:
    text: "Sign Up"
- extendedWaitUntil:
    visible: "Create your account"
    timeout: 5000

# Verify mobile layout (single column)
- assertVisible:
    id: "mobile-form-container"

# Enter email (mobile keyboard)
- tapOn:
    id: "email-input"
- inputText: "mobile@bloomly.io"

# Verify email keyboard type
- assertVisible:
    id: "email-input"
    inputType: "email"

# Enter password
- tapOn:
    id: "password-input"
- inputText: "SecurePassword123!"

# Scroll to view confirm password (may be below fold)
- scroll:
    direction: "down"
    distance: 200

- tapOn:
    id: "confirm-password-input"
- inputText: "SecurePassword123!"

# Scroll to view tier select
- scroll:
    direction: "down"
    distance: 200

# Select tier (mobile picker)
- tapOn:
    id: "tier-select"
- tapOn:
    text: "Free - $0/month"

# Accept terms
- scroll:
    direction: "down"
    distance: 200
- tapOn:
    id: "accept-terms-checkbox"

# Submit form
- tapOn:
    text: "Create Account"

# Verify redirect
- extendedWaitUntil:
    visible: "Verify your email"
    timeout: 10000
```

**Expected Result:**
- Mobile-responsive layout (single column)
- Appropriate keyboard types (email, password)
- Smooth scrolling on small screens
- Touch-friendly button sizes (min 44x44px)

---

## Test Flow 8: Email Verification Flow

**Scenario:** User verifies email after sign up

**Given:** User has created account and received verification email
**When:** User clicks verification link in email
**Then:** Email verified and user redirected to dashboard

```yaml
appId: com.bloomly.web
---
# Test Flow 8: Email Verification Flow

# Note: This test requires email interception
# Use tools like MailHog or Mailtrap for testing

# Step 1: Sign up
- launchApp
- tapOn:
    text: "Sign Up"
- tapOn:
    id: "email-input"
- inputText: "verify@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "SecurePassword123!"
- tapOn:
    id: "confirm-password-input"
- inputText: "SecurePassword123!"
- tapOn:
    id: "accept-terms-checkbox"
- tapOn:
    text: "Create Account"

# Step 2: Wait on verification page
- extendedWaitUntil:
    visible: "Verify your email"
    timeout: 10000

# Step 3: Simulate clicking verification link
# (In real test, extract link from email and navigate)
- tapOn:
    id: "browser-url-bar"
- inputText: "http://localhost:3060/auth/callback?token=<verification-token>&type=signup"
- pressKey: "Enter"

# Step 4: Verify redirect to dashboard
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 10000

# Step 5: Verify welcome toast
- assertVisible:
    text: "Welcome to Bloomly.io!"

# Step 6: Verify email confirmed in database
# (SQL verification in separate test)
```

**Expected Result:**
- Email verification link clicked
- Token validated by Supabase
- Session created and stored in localStorage
- User redirected to `/dashboard`
- Welcome toast displayed

**Database Verification:**
```sql
-- Check email verified
SELECT id, email, email_confirmed_at
FROM auth.users
WHERE email = 'verify@bloomly.io';

-- Expected: email_confirmed_at IS NOT NULL
```

---

## Test Flow 9: Resend Verification Email

**Scenario:** User didn't receive verification email and requests resend

**Given:** User on verification page
**When:** User clicks "Resend verification email"
**Then:** New verification email sent

```yaml
appId: com.bloomly.web
---
# Test Flow 9: Resend Verification Email

# Sign up first
- launchApp
- tapOn:
    text: "Sign Up"
- tapOn:
    id: "email-input"
- inputText: "resend@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "SecurePassword123!"
- tapOn:
    id: "confirm-password-input"
- inputText: "SecurePassword123!"
- tapOn:
    id: "accept-terms-checkbox"
- tapOn:
    text: "Create Account"

# Wait on verification page
- extendedWaitUntil:
    visible: "Verify your email"
    timeout: 10000

# Click resend button
- assertVisible:
    text: "Didn't receive the email?"
- tapOn:
    text: "Resend verification email"

# Verify loading state
- assertVisible:
    text: "Sending..."

# Verify success message
- extendedWaitUntil:
    visible: "Verification email sent"
    timeout: 5000

# Verify button disabled (rate limiting)
- assertVisible:
    text: "Resend verification email"
    enabled: false

# Wait 1 minute for rate limit reset
- wait: 60000

# Verify button re-enabled
- assertVisible:
    text: "Resend verification email"
    enabled: true
```

**Expected Result:**
- Resend button triggers new email
- Rate limiting prevents spam (1 email per minute)
- Success toast displayed
- Button disabled for 60 seconds

---

## Summary

**Total Green Path Tests:** 9

### Test Coverage
✅ Successful signup with Free tier
✅ Successful signup with Professional tier
✅ Successful signup with Enterprise tier
✅ Password visibility toggle
✅ Navigation to sign in page
✅ Already authenticated redirect
✅ Mobile signup flow
✅ Email verification flow
✅ Resend verification email

### Dependencies
- Supabase Auth API (user creation and email verification)
- Supabase Email Service (verification emails)
- Zustand `useAuthStore` (session management)
- React Hook Form + Zod (form validation)
- Next.js App Router (navigation)

### Test Execution

```bash
# Run all green path tests
npm run test:e2e tests/e2e/auth/signup-green-path.spec.ts

# Run specific test flow
npm run test:e2e tests/e2e/auth/signup-green-path.spec.ts:42

# Run on mobile devices
npm run test:mobile tests/e2e/auth/signup-green-path.spec.ts
```

### Success Criteria
- All 9 test flows pass
- No console errors
- No accessibility violations
- Form submission <3 seconds
- Email verification flow completes successfully
