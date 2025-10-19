# Reset Password Page - Test Documentation

**Page URL:** `/auth/reset-password`
**Authentication:** Public (requires valid reset token)
**Purpose:** Password reset flow - final step after receiving reset email

## Feature Overview

The Reset Password page allows users to set a new password after requesting a password reset. Users arrive here via email link with a one-time reset token.

### Key Features

- **Token-Based Access** - Valid JWT token required via URL parameter (`?token={jwt}&type=recovery`)
- **Password Validation** - Enforces strong password requirements
- **Real-Time Feedback** - Password strength indicator and validation messages
- **Security Hardening** - Single-use token, 1-hour expiration, CSRF protection
- **Error Handling** - Expired token, invalid token, network errors
- **Success Flow** - Auto sign-in after successful reset
- **Accessibility** - WCAG 2.2 AA compliant, keyboard navigation

---

## URL Parameters

| Parameter | Type | Required | Description | Example |
|-----------|------|----------|-------------|---------|
| `token` | string (JWT) | Yes | Reset token from email | `?token=eyJhbGc...` |
| `type` | string | Yes | Token type identifier | `?type=recovery` |

**Example URL:**
```
http://localhost:3060/auth/reset-password?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9&type=recovery
```

**Missing Parameters:**
- Missing `token`: Shows error "Invalid or missing reset token"
- Missing `type`: Shows error "Invalid reset link"
- Invalid token format: Shows error "Invalid token format"

---

## Password Requirements

### Validation Rules

| Rule | Requirement | Error Message |
|------|-------------|---------------|
| Minimum Length | 8 characters | "Password must be at least 8 characters" |
| Maximum Length | 72 characters | "Password is too long (max 72 characters)" |
| Uppercase | At least 1 | "Password must contain an uppercase letter" |
| Lowercase | At least 1 | "Password must contain a lowercase letter" |
| Number | At least 1 | "Password must contain a number" |
| Special Character | At least 1 | "Password must contain a special character (!@#$%^&*)" |
| Confirmation | Matches password | "Passwords do not match" |

### Password Strength Indicator

| Strength | Color | Criteria |
|----------|-------|----------|
| Weak | Red | Meets minimum requirements only |
| Fair | Orange | 8-11 characters, all requirements met |
| Good | Yellow | 12-15 characters, all requirements met |
| Strong | Green | 16+ characters, all requirements met |

---

## Form Fields

### 1. New Password Input

```typescript
{
  id: 'new-password',
  type: 'password',
  label: 'New Password',
  placeholder: 'Enter new password',
  required: true,
  autoComplete: 'new-password',
  minLength: 8,
  maxLength: 72,
  validation: 'Real-time on input',
  showStrength: true,
  showToggle: true // Show/hide password
}
```

### 2. Confirm Password Input

```typescript
{
  id: 'confirm-password',
  type: 'password',
  label: 'Confirm Password',
  placeholder: 'Confirm new password',
  required: true,
  autoComplete: 'new-password',
  validation: 'On blur and submit',
  showToggle: true
}
```

### 3. Submit Button

```typescript
{
  text: 'Reset Password',
  loadingText: 'Resetting...',
  disabled: !isValid || isLoading,
  type: 'submit'
}
```

---

## User Flows

### Happy Path: Successful Password Reset

```
1. User clicks reset link from email
2. Page loads with token pre-validated
3. User enters new password
4. Real-time strength indicator shows "Strong"
5. User enters matching confirmation
6. User clicks "Reset Password"
7. Success message: "Password reset successfully"
8. Auto sign-in after 2 seconds
9. Redirect to /dashboard
```

### Token Expired

```
1. User clicks reset link from email (>1 hour old)
2. Page validates token
3. Error: "Reset link expired. Please request a new one."
4. Button: "Request New Reset Link" → /auth/forgot-password
```

### Invalid Token

```
1. User accesses page with tampered/invalid token
2. Page validates token
3. Error: "Invalid reset link. Please request a new one."
4. Button: "Request New Reset Link" → /auth/forgot-password
```

### Token Already Used

```
1. User clicks reset link after already using it
2. Page validates token
3. Error: "Reset link already used. Request a new one if needed."
4. Link: "Sign In" → /auth/signin
```

---

## API Integration

### POST `/api/auth/reset-password`

**Request:**
```json
{
  "token": "eyJhbGc...",
  "password": "NewPassword123!",
  "confirmPassword": "NewPassword123!"
}
```

**Success Response (200):**
```json
{
  "message": "Password reset successfully",
  "redirectUrl": "/dashboard"
}
```

**Error Responses:**

**Invalid Token (401):**
```json
{
  "error": "INVALID_TOKEN",
  "message": "Invalid or expired reset token"
}
```

**Token Expired (401):**
```json
{
  "error": "TOKEN_EXPIRED",
  "message": "Reset link expired. Please request a new one."
}
```

**Token Used (403):**
```json
{
  "error": "TOKEN_ALREADY_USED",
  "message": "Reset link already used"
}
```

**Weak Password (400):**
```json
{
  "error": "WEAK_PASSWORD",
  "message": "Password does not meet requirements",
  "requirements": [
    "At least 8 characters",
    "1 uppercase letter",
    "1 lowercase letter",
    "1 number",
    "1 special character"
  ]
}
```

---

## Security Features

### Token Security

- **JWT Format** - Signed with server secret key
- **1-Hour Expiration** - Token expires 1 hour after email sent
- **Single-Use** - Token invalidated after successful password reset
- **Type Validation** - Must include `type=recovery` parameter
- **HTTPS Only** - Production links use HTTPS (dev allows HTTP localhost)

### Password Security

- **Bcrypt Hashing** - Password hashed with bcrypt (cost factor 10)
- **No Plain Text Storage** - Password never stored in plain text
- **Password History** - Cannot reuse last 3 passwords (optional feature)
- **Complexity Requirements** - Enforced server-side and client-side
- **No Weak Passwords** - Common passwords blocked (e.g., "Password123!")

### CSRF Protection

- **CSRF Token Required** - Token in request header
- **SameSite Cookies** - Set to 'Lax'
- **Origin Validation** - Verify request origin matches expected domain

---

## Error Handling

### Client-Side Errors

| Error | Display Location | User Action |
|-------|------------------|-------------|
| Missing token | Alert banner | Request new reset link |
| Expired token | Alert banner | Request new reset link |
| Invalid token | Alert banner | Request new reset link |
| Weak password | Below password input | Strengthen password |
| Passwords don't match | Below confirm input | Re-enter confirmation |
| Network error | Alert banner | Retry |

### Server-Side Errors

| Status | Error Code | Message | User Action |
|--------|------------|---------|-------------|
| 400 | WEAK_PASSWORD | Password requirements not met | Update password |
| 400 | PASSWORDS_MISMATCH | Passwords do not match | Verify passwords |
| 401 | INVALID_TOKEN | Invalid reset token | Request new link |
| 401 | TOKEN_EXPIRED | Reset link expired | Request new link |
| 403 | TOKEN_ALREADY_USED | Reset link already used | Sign in or request new |
| 500 | INTERNAL_ERROR | Server error occurred | Retry or contact support |

---

## Accessibility (WCAG 2.2 AA)

### Keyboard Navigation

| Key | Action |
|-----|--------|
| Tab | Navigate between inputs |
| Shift + Tab | Navigate backwards |
| Enter | Submit form |
| Escape | Clear errors |
| Space | Toggle password visibility |

### Screen Reader Support

```html
<form role="form" aria-label="Reset password form">
  <label for="new-password" id="new-password-label">New Password</label>
  <input 
    id="new-password" 
    type="password"
    aria-labelledby="new-password-label"
    aria-required="true"
    aria-describedby="password-requirements password-strength"
  />
  
  <div id="password-requirements" role="region" aria-label="Password requirements">
    <!-- Requirements list -->
  </div>
  
  <div id="password-strength" role="status" aria-live="polite">
    Password strength: Strong
  </div>
  
  <div role="alert" aria-live="assertive" id="error-message">
    <!-- Error messages -->
  </div>
</form>
```

### Focus Management

- Auto-focus on first password input on page load
- Visible focus indicators (2px blue outline)
- Focus trapped within form during submission
- Error messages receive focus when displayed

---

## Responsive Design

### Breakpoints

| Device | Width | Form Width | Button Width |
|--------|-------|------------|--------------|
| Mobile | 320-639px | 100% | 100% |
| Tablet | 640-1023px | 400px | 400px |
| Desktop | 1024px+ | 400px | 400px |

### Mobile Optimizations

- Larger touch targets (44x44px minimum)
- Bottom sheet for password requirements
- Simplified strength indicator (emoji + text)
- Native password manager integration
- Responsive text sizes (16px minimum to prevent zoom)

---

## Performance Requirements

| Metric | Target |
|--------|--------|
| Page Load Time | <1.5s |
| Token Validation | <500ms |
| Password Reset API | <2s |
| FID (First Input Delay) | <100ms |
| LCP (Largest Contentful Paint) | <2.5s |
| CLS (Cumulative Layout Shift) | <0.1 |

---

## Testing Strategy

### Unit Tests (Jest)
- Password validation logic
- Token parsing and validation
- Password strength calculation
- Form submission handlers

### E2E Tests (Playwright)
- Token validation flows
- Password reset success
- Error handling (expired, invalid, used tokens)
- Keyboard navigation
- Password visibility toggle
- Form validation

### Security Tests
- Token tampering attempts
- XSS prevention
- CSRF protection
- SQL injection prevention
- Rate limiting (5 attempts per IP per hour)

---

## Related Documentation

- [Forgot Password Test Cases](../forgot-password/README.md) - Password reset request flow
- [Sign In Test Cases](../signin/README.md) - Post-reset sign-in flow
- [Dashboard Test Cases](../dashboard/README.md) - Post-reset destination

---

## Summary

The Reset Password page is a critical security flow that allows users to regain account access:

- ✅ **Secure Tokens** - JWT, 1-hour expiration, single-use
- ✅ **Strong Passwords** - Enforced complexity requirements
- ✅ **Real-Time Feedback** - Password strength indicator
- ✅ **Error Handling** - Expired, invalid, used tokens
- ✅ **Auto Sign-In** - Seamless transition to dashboard
- ✅ **WCAG 2.2 AA** - Keyboard navigation, screen readers
- ✅ **Mobile-First** - Responsive design, touch-optimized
- ✅ **Security Hardened** - CSRF, XSS, SQL injection prevention
- ✅ **High Performance** - <1.5s page load, <2s password reset

**Total Test Categories:** 10
**Critical User Flows:** 4 (Success, Expired Token, Invalid Token, Token Used)
**Security Measures:** 8 (Token expiration, single-use, CSRF, bcrypt, etc.)
