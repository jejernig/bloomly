# Forgot Password Page - Test Documentation

**Page URL:** `/auth/forgot-password`
**Authentication:** Public (unauthenticated users only)
**Purpose:** Password reset request form for users who forgot their password

## Feature Overview

The Forgot Password page provides a secure password reset flow:
- **Email Input** - Single field form for entering registered email address
- **Email Validation** - Client-side and server-side email format validation
- **Rate Limiting** - 5 requests per hour per email to prevent abuse
- **Success Confirmation** - User-friendly success message after submission
- **Email Delivery** - Password reset link sent to user's email via Supabase Auth
- **Redirect on Auth** - Authenticated users automatically redirected to dashboard
- **Security** - CSRF protection, rate limiting, no user enumeration

---

## URL Structure

| URL | Purpose |
|-----|---------|
| `/auth/forgot-password` | Main password reset request form |
| `/auth/forgot-password?email=user@example.com` | Pre-populated email (from sign in page link) |

---

## User Flow

### Happy Path

1. User navigates to `/auth/forgot-password`
2. User enters registered email address
3. User clicks "Send Reset Link" button
4. Form validates email format
5. API request sent to `/api/auth/forgot-password`
6. Success message displayed: "Check your email for a reset link"
7. User receives email with password reset link
8. User clicks link → redirected to `/auth/reset-password?token=...`

### Edge Cases

1. **Unregistered Email** - Same success message (prevent user enumeration)
2. **Invalid Email Format** - Client-side validation error
3. **Rate Limit Exceeded** - Error: "Too many requests. Try again in X minutes"
4. **Network Error** - Error toast with retry button
5. **Already Authenticated** - Redirect to dashboard

---

## API Integration

### POST `/api/auth/forgot-password`

**Request:**
```json
{
  "email": "user@bloomly.io"
}
```

**Success Response (200):**
```json
{
  "message": "If an account exists, a reset link has been sent"
}
```

**Rate Limited Response (429):**
```json
{
  "error": "Too many requests. Try again in 45 minutes"
}
```

**Validation Error (400):**
```json
{
  "error": "Invalid email format"
}
```

**Implementation:**
- Uses Supabase Auth `supabase.auth.resetPasswordForEmail()`
- Email template configured in Supabase dashboard
- Reset link expires after 1 hour
- Rate limiting: 5 requests/hour per email address

---

## Form Validation

### Email Field

| Rule | Implementation | Error Message |
|------|----------------|---------------|
| Required | Client-side (HTML5) | "Email is required" |
| Email Format | Client-side regex + HTML5 type="email" | "Please enter a valid email address" |
| Max Length | 255 characters | "Email too long" |
| No SQL Injection | Server-side sanitization | N/A |
| No XSS | Server-side escaping | N/A |

---

## Security Considerations

### No User Enumeration

✅ **Same response for registered and unregistered emails**
- Success message: "If an account exists, a reset link has been sent"
- No indication whether email is registered
- Prevents attackers from discovering valid accounts

### Rate Limiting

- **5 requests per hour per email address**
- **Lockout duration:** 1 hour after 5th attempt
- **Error message:** "Too many requests. Try again in X minutes"
- **Implementation:** Server-side IP + email tracking

### CSRF Protection

- CSRF token required for form submission
- Token validated on server-side
- Token rotation after each request

### Email Security

- **Reset link expires after 1 hour**
- **Single-use tokens** - Token invalidated after first use
- **HTTPS only** - Links use secure protocol
- **Email verification** - Link sent only to email on file

---

## UI Components

### Form Elements

**Email Input:**
```tsx
<input
  type="email"
  id="email-input"
  data-testid="email-input"
  placeholder="your-email@example.com"
  required
  maxLength={255}
  autoComplete="email"
/>
```

**Submit Button:**
```tsx
<button
  type="submit"
  data-testid="submit-button"
  disabled={isSubmitting || !isEmailValid}
>
  {isSubmitting ? 'Sending...' : 'Send Reset Link'}
</button>
```

**Success Message:**
```tsx
<div role="alert" data-testid="success-message">
  <p>Check your email for a reset link</p>
  <p>We've sent password reset instructions to your email.</p>
</div>
```

**Error Message:**
```tsx
<div role="alert" data-testid="error-message">
  {errorMessage}
</div>
```

---

## Page Navigation

### Entry Points

1. **Sign In Page** - "Forgot password?" link below password field
2. **Direct URL** - `/auth/forgot-password`
3. **Sign Up Page** - Link in error message for existing accounts

### Exit Points

1. **Sign In Page** - "Back to Sign In" link
2. **Dashboard** - Auto-redirect if already authenticated
3. **Reset Password** - After clicking email link

---

## Accessibility (WCAG 2.2 AA)

### Keyboard Navigation

- Tab through form fields
- Enter to submit form
- Escape to clear error message

### Screen Reader Support

```html
<label for="email-input">Email address</label>
<input
  id="email-input"
  type="email"
  aria-required="true"
  aria-invalid="false"
  aria-describedby="email-error"
/>
<span id="email-error" role="alert" aria-live="polite"></span>
```

### Focus Management

- Focus on email input on page load
- Focus on error message after validation error
- Focus on success message after successful submission

### Color Contrast

- Text: 4.5:1 minimum
- Error message: Red (#DC2626) with 4.5:1 contrast
- Success message: Green (#16A34A) with 4.5:1 contrast

---

## Responsive Design

### Breakpoints

| Device | Width | Form Width | Button Size |
|--------|-------|------------|-------------|
| Mobile | 320-639px | 100% | Full width |
| Tablet | 640-1023px | 400px | Full width |
| Desktop | 1024px+ | 400px | Full width |

### Mobile Optimizations

- Large touch targets (44x44px minimum)
- Single column layout
- Auto-zoom disabled on input focus
- Optimized keyboard appearance

---

## Performance Requirements

| Metric | Target | Measurement |
|--------|--------|-------------|
| Page Load Time | <1s | Initial render to interactive |
| Form Submission | <2s | Button click to success message |
| Email Delivery | <30s | API request to email received |
| TTFB | <500ms | Server response time |

---

## Error Handling

### Client-Side Errors

```typescript
const errors = {
  REQUIRED: 'Email is required',
  INVALID_FORMAT: 'Please enter a valid email address',
  TOO_LONG: 'Email must be less than 255 characters',
  NETWORK_ERROR: 'Connection error. Please try again'
}
```

### Server-Side Errors

```typescript
const errors = {
  RATE_LIMITED: 'Too many requests. Try again in {minutes} minutes',
  INVALID_EMAIL: 'Invalid email format',
  SERVER_ERROR: 'Something went wrong. Please try again later'
}
```

### Retry Logic

- Network errors: Auto-retry up to 3 times with exponential backoff (1s, 2s, 4s)
- Server errors (5xx): Show retry button
- Rate limit errors: Show countdown timer

---

## Email Template

**Subject:** Reset your Bloomly password

**Body:**
```
Hi there,

You requested a password reset for your Bloomly account.

Click the link below to reset your password:
[Reset Password Button]

This link expires in 1 hour.

If you didn't request this, you can safely ignore this email.

Best,
The Bloomly Team
```

**Reset Link Format:**
```
https://bloomly.io/auth/reset-password?token={jwt_token}
```

---

## Testing Strategy

### Unit Tests (Jest)
- Email validation logic
- Form state management
- Error message display
- Rate limit calculation

### Integration Tests (Playwright)
- Form submission flow
- Success message display
- Error handling
- Redirect logic

### E2E Tests (Playwright)
- Complete password reset flow (forgot → email → reset)
- Rate limiting enforcement
- User enumeration prevention
- Email delivery (via email testing service)

### Security Tests
- CSRF token validation
- SQL injection prevention
- XSS attack prevention
- Rate limiting bypass attempts

---

## Related Documentation

- [Sign In Test Cases](../signin/README.md) - Authentication flow
- [Reset Password Test Cases](../reset-password/README.md) - Password reset completion
- [Sign Up Test Cases](../signup/README.md) - Account creation

---

## Summary

The Forgot Password page provides a secure, user-friendly password reset request flow:

**Key Features:**
- ✅ Simple single-field form
- ✅ Real-time email validation
- ✅ Rate limiting (5 requests/hour)
- ✅ No user enumeration vulnerability
- ✅ CSRF protection
- ✅ Email delivery via Supabase Auth
- ✅ 1-hour token expiration
- ✅ WCAG 2.2 AA compliant
- ✅ Mobile-optimized
- ✅ <1s page load time

**Total Components:** 5 (Form, Input, Button, Success Message, Error Message)
**Total Test Categories:** 10 (per README template)
**Critical User Flows:** 3 (Happy path, Rate limit, Error handling)
