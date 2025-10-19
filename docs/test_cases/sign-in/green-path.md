# Sign In Page - Green Path Test Cases

## Overview

This document contains the happy path test scenarios for the Sign In page (`/auth/signin`). These tests validate the core authentication functionality, successful user journeys, and expected navigation flows.

**Test Framework:** Maestro (Mobile E2E)
**Success Criteria:** All green path scenarios pass without errors
**Test Priority:** Critical (Authentication is gateway to application)

---

## Test Flow 1: Successful Sign In with Valid Credentials

**Scenario:** Existing user signs in with correct email and password, successfully accesses dashboard

**Prerequisites:**
- User account exists in database (test user: `test@bloomly.io`, password: `TestPassword123!`)
- User email is verified
- No active session exists
- Browser at `/auth/signin`

**Given** user is on Sign In page
**When** enters valid email and password
**And** clicks "Sign In" button
**Then** authentication succeeds
**And** user is redirected to `/dashboard`
**And** session is created and persisted
**And** no error messages are displayed

### Maestro Test Implementation

```yaml
appId: com.bloomly.web
---
# Test Flow 1: Successful Sign In

- launchApp
- tapOn:
    text: "Sign In"
- extendedWaitUntil:
    visible: "Sign in to your account"
    timeout: 5000

# Enter valid credentials
- tapOn:
    id: "email-input"
- inputText: "test@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "TestPassword123!"

# Submit form
- tapOn:
    text: "Sign In"

# Verify redirect to dashboard
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 10000
- assertVisible: "My Projects"
- assertNotVisible: "Sign In"

# Verify session persistence
- evalScript:
    label: Check session exists
    script: |
      const session = localStorage.getItem('supabase.auth.token');
      if (!session) {
        throw new Error('Session not created');
      }
```

**Acceptance Criteria:**
- ✅ Form submission completes within 3 seconds
- ✅ Supabase Auth API returns `{ data: { session, user }, error: null }`
- ✅ useAuthStore updates with user and session objects
- ✅ Redirect to `/dashboard` occurs automatically
- ✅ No loading spinners remain visible
- ✅ No error messages displayed

---

## Test Flow 2: Invalid Credentials Error Handling

**Scenario:** User attempts to sign in with incorrect password, sees error message, corrects credentials, succeeds

**Prerequisites:**
- User account exists (test user: `test@bloomly.io`)
- User is on Sign In page

**Given** user is on Sign In page
**When** enters valid email but wrong password
**And** clicks "Sign In"
**Then** error message "Invalid email or password" is displayed
**And** form remains on Sign In page
**And** no session is created
**When** corrects password and resubmits
**Then** authentication succeeds and user is redirected

### Maestro Test Implementation

```yaml
appId: com.bloomly.web
---
# Test Flow 2: Invalid Credentials → Correction → Success

- launchApp
- tapOn:
    text: "Sign In"
- extendedWaitUntil:
    visible: "Sign in to your account"
    timeout: 5000

# Enter valid email but wrong password
- tapOn:
    id: "email-input"
- inputText: "test@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "WrongPassword123"

# Submit form
- tapOn:
    text: "Sign In"

# Verify error message displayed
- extendedWaitUntil:
    visible: "Invalid email or password"
    timeout: 3000
- assertVisible:
    text: "Invalid email or password"

# Verify still on Sign In page
- assertVisible: "Sign in to your account"
- assertNotVisible: "Dashboard"

# Correct password and retry
- tapOn:
    id: "password-input"
- clearText
- inputText: "TestPassword123!"
- tapOn:
    text: "Sign In"

# Verify success
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 10000
- assertVisible: "My Projects"
```

**Acceptance Criteria:**
- ✅ Error message appears within 2 seconds of submission
- ✅ Error message is red with sufficient contrast (4.5:1)
- ✅ Error message is announced to screen readers (aria-live="polite")
- ✅ Form fields retain entered email value
- ✅ Password field is cleared on error
- ✅ Submit button re-enables after error
- ✅ User can successfully sign in after correcting password

---

## Test Flow 3: Forgot Password Navigation

**Scenario:** User clicks "Forgot Password?" link and navigates to password reset page

**Prerequisites:**
- User is on Sign In page (`/auth/signin`)

**Given** user is on Sign In page
**When** clicks "Forgot Password?" link
**Then** user is navigated to `/auth/forgot-password`
**And** password reset form is displayed

### Maestro Test Implementation

```yaml
appId: com.bloomly.web
---
# Test Flow 3: Forgot Password Navigation

- launchApp
- tapOn:
    text: "Sign In"
- extendedWaitUntil:
    visible: "Sign in to your account"
    timeout: 5000

# Click forgot password link
- tapOn:
    text: "Forgot Password?"

# Verify navigation to forgot password page
- extendedWaitUntil:
    visible: "Reset your password"
    timeout: 3000
- assertVisible: "Enter your email address"
- assertVisible:
    id: "email-input"

# Verify URL changed
- evalScript:
    label: Check URL is forgot-password
    script: |
      if (!window.location.pathname.includes('/auth/forgot-password')) {
        throw new Error('Did not navigate to forgot password page');
      }
```

**Acceptance Criteria:**
- ✅ Link is keyboard accessible (Tab → Enter)
- ✅ Link has visible focus indicator
- ✅ Navigation occurs within 1 second
- ✅ Forgot Password page loads successfully
- ✅ No form data is lost if user navigates back (browser back button)

---

## Test Flow 4: New User Sign Up Navigation

**Scenario:** New user clicks "Sign up" link and navigates to signup page

**Prerequisites:**
- User is on Sign In page (`/auth/signin`)

**Given** user is on Sign In page
**When** clicks "Don't have an account? Sign up" link
**Then** user is navigated to `/auth/signup`
**And** signup form is displayed

### Maestro Test Implementation

```yaml
appId: com.bloomly.web
---
# Test Flow 4: Sign Up Navigation

- launchApp
- tapOn:
    text: "Sign In"
- extendedWaitUntil:
    visible: "Sign in to your account"
    timeout: 5000

# Click sign up link
- tapOn:
    text: "Sign up"

# Verify navigation to signup page
- extendedWaitUntil:
    visible: "Create your account"
    timeout: 3000
- assertVisible: "Email"
- assertVisible: "Password"
- assertVisible: "Confirm Password"

# Verify URL changed
- evalScript:
    label: Check URL is signup
    script: |
      if (!window.location.pathname.includes('/auth/signup')) {
        throw new Error('Did not navigate to signup page');
      }
```

**Acceptance Criteria:**
- ✅ Link is visible and clearly labeled
- ✅ Link is keyboard accessible
- ✅ Navigation occurs within 1 second
- ✅ Signup page loads with all form fields visible
- ✅ No authentication session is created during navigation

---

## Test Flow 5: Already Authenticated Auto-Redirect

**Scenario:** User with active session attempts to access Sign In page, automatically redirected to dashboard

**Prerequisites:**
- User has active Supabase session (already signed in)
- User navigates directly to `/auth/signin` via URL

**Given** user has active session
**When** attempts to navigate to `/auth/signin`
**Then** user is automatically redirected to `/dashboard`
**And** Sign In form is never displayed

### Maestro Test Implementation

```yaml
appId: com.bloomly.web
---
# Test Flow 5: Already Authenticated Redirect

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

# Now attempt to navigate back to Sign In page
- evalScript:
    script: |
      window.location.href = '/auth/signin';

# Verify automatic redirect to dashboard
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 3000
- assertVisible: "My Projects"
- assertNotVisible: "Sign in to your account"

# Verify URL is dashboard
- evalScript:
    label: Check URL is dashboard
    script: |
      if (!window.location.pathname.includes('/dashboard')) {
        throw new Error('Did not redirect to dashboard');
      }
```

**Acceptance Criteria:**
- ✅ Redirect occurs within 1 second of page load
- ✅ No flash of Sign In form before redirect
- ✅ Dashboard loads immediately with user data
- ✅ Session remains valid after redirect
- ✅ Browser history is correctly updated (back button works)

---

## Test Flow 6: Password Visibility Toggle

**Scenario:** User toggles password visibility to verify entered password

**Prerequisites:**
- User is on Sign In page
- Password field has text entered

**Given** user is on Sign In page
**When** enters password into password field
**Then** password is hidden by default (type="password")
**When** clicks "Show password" icon
**Then** password becomes visible (type="text")
**When** clicks "Hide password" icon
**Then** password becomes hidden again

### Maestro Test Implementation

```yaml
appId: com.bloomly.web
---
# Test Flow 6: Password Visibility Toggle

- launchApp
- tapOn:
    text: "Sign In"
- extendedWaitUntil:
    visible: "Sign in to your account"
    timeout: 5000

# Enter password
- tapOn:
    id: "password-input"
- inputText: "TestPassword123!"

# Verify password is hidden by default
- evalScript:
    label: Check password is hidden
    script: |
      const passwordInput = document.getElementById('password-input');
      if (passwordInput.type !== 'password') {
        throw new Error('Password should be hidden by default');
      }

# Toggle to show password
- tapOn:
    id: "toggle-password-visibility"

# Verify password is now visible
- evalScript:
    label: Check password is visible
    script: |
      const passwordInput = document.getElementById('password-input');
      if (passwordInput.type !== 'text') {
        throw new Error('Password should be visible after toggle');
      }

# Toggle to hide password
- tapOn:
    id: "toggle-password-visibility"

# Verify password is hidden again
- evalScript:
    label: Check password is hidden
    script: |
      const passwordInput = document.getElementById('password-input');
      if (passwordInput.type !== 'password') {
        throw new Error('Password should be hidden after second toggle');
      }
```

**Acceptance Criteria:**
- ✅ Toggle button has clear aria-label ("Show password" / "Hide password")
- ✅ Toggle icon changes between eye and eye-slash
- ✅ Password visibility changes instantly (no delay)
- ✅ Keyboard accessible (Tab → Enter)
- ✅ Toggle state resets when form is submitted

---

## Test Flow 7: Mobile Sign In Flow

**Scenario:** User signs in successfully on mobile device (iPhone/Android)

**Prerequisites:**
- Mobile device (or mobile viewport 375x667px)
- User has valid credentials
- User is on Sign In page

**Given** user is on Sign In page on mobile
**When** taps email field
**Then** mobile keyboard appears with email keyboard layout
**When** enters email and taps password field
**Then** keyboard switches to password mode (obscured characters)
**When** submits form
**Then** authentication succeeds and redirects to dashboard

### Maestro Test Implementation

```yaml
appId: com.bloomly.web
---
# Test Flow 7: Mobile Sign In

- launchApp
- tapOn:
    text: "Sign In"
- extendedWaitUntil:
    visible: "Sign in to your account"
    timeout: 5000

# Tap email field (mobile)
- tapOn:
    id: "email-input"
- inputText: "test@bloomly.io"

# Verify email keyboard (email layout)
- evalScript:
    label: Check email input type
    script: |
      const emailInput = document.getElementById('email-input');
      if (emailInput.type !== 'email') {
        throw new Error('Email input should have type="email" for mobile keyboard');
      }

# Tap password field
- tapOn:
    id: "password-input"
- inputText: "TestPassword123!"

# Submit form (mobile tap)
- tapOn:
    text: "Sign In"

# Verify redirect to dashboard
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 10000
- assertVisible: "My Projects"

# Verify mobile layout
- evalScript:
    label: Check mobile responsive layout
    script: |
      const form = document.querySelector('form');
      const width = form.offsetWidth;
      if (width > 450) {
        throw new Error('Form should be mobile-optimized width');
      }
```

**Acceptance Criteria:**
- ✅ Email field has `type="email"` for mobile keyboard optimization
- ✅ Password field has `type="password"` for secure input
- ✅ Form fields are at least 44x44px touch targets
- ✅ No horizontal scrolling required
- ✅ Submit button is easily tappable (full width on mobile)
- ✅ Form submission works with mobile keyboard "Go" button

---

## Test Flow 8: Session Persistence After Browser Refresh

**Scenario:** User signs in, refreshes browser, session persists and user remains authenticated

**Prerequisites:**
- User is not currently signed in
- User has valid credentials

**Given** user signs in successfully
**When** refreshes browser window
**Then** session persists
**And** user remains on dashboard
**And** no re-authentication is required

### Maestro Test Implementation

```yaml
appId: com.bloomly.web
---
# Test Flow 8: Session Persistence

# Sign in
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

# Refresh browser
- evalScript:
    script: |
      window.location.reload();

# Wait for page reload
- waitForAnimationToEnd

# Verify still on dashboard (not redirected to sign in)
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 5000
- assertVisible: "My Projects"
- assertNotVisible: "Sign in to your account"

# Verify session token still exists
- evalScript:
    label: Check session persists
    script: |
      const session = localStorage.getItem('supabase.auth.token');
      if (!session) {
        throw new Error('Session should persist after refresh');
      }
```

**Acceptance Criteria:**
- ✅ Session tokens stored in localStorage persist across refresh
- ✅ Supabase `autoRefreshToken` is enabled
- ✅ User is not redirected to sign in page
- ✅ Dashboard loads with user's projects immediately
- ✅ No loading spinner longer than 1 second

---

## Summary

**Total Green Path Tests:** 8
**Estimated Execution Time:** ~5 minutes (all tests)
**Success Criteria:** All 8 tests pass without errors

### Coverage

✅ Successful authentication with valid credentials
✅ Error handling and recovery (invalid credentials)
✅ Navigation to password reset
✅ Navigation to signup
✅ Auto-redirect for authenticated users
✅ Password visibility toggle
✅ Mobile device authentication
✅ Session persistence

### Test Execution

```bash
# Run all Sign In green path tests
maestro test docs/test_cases/sign-in/green-path.md

# Run specific test flow
maestro test docs/test_cases/sign-in/green-path.md --flow "Test Flow 1"
```

### Dependencies

- Supabase Auth API available
- Test user account exists: `test@bloomly.io` / `TestPassword123!`
- Database is seeded with test data
- Network connectivity
- Local dev server running on `http://localhost:3060`
