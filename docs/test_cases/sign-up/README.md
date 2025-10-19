# Sign Up Page - Test Documentation

## Overview

The Sign Up page (`/auth/signup`) allows new users to create a Bloomly.io account. Users select a subscription tier, provide email and password credentials, accept terms of service, and complete email verification.

**URL:** `/auth/signup`
**Method:** Email/Password via Supabase Auth
**Access:** Public (unauthenticated users only)
**Framework:** Next.js 14 (App Router)

---

## Feature Summary

### Primary Function
User registration with tier selection, email verification, and account creation.

### Key Components
1. **Email Input** - Email address for account creation (validated, unique)
2. **Password Input** - Secure password (min 8 chars, visibility toggle)
3. **Password Confirmation** - Password confirmation field (must match)
4. **Tier Selection** - Subscription tier dropdown (Free, Professional, Enterprise)
5. **Terms Checkbox** - Required acceptance of Terms of Service
6. **Submit Button** - "Create Account" button (disabled during submission)
7. **Sign In Link** - Navigation to `/auth/signin` for existing users

### Authentication Provider
- **Supabase Auth API** - `POST /auth/v1/signup`
- **Session Creation** - Access token + refresh token stored in localStorage
- **Email Verification** - Confirmation email sent to user's email address

### Validation (React Hook Form + Zod)
```typescript
import { z } from 'zod';

const signUpSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .max(254, 'Email must be 254 characters or less')
    .email('Please enter a valid email address')
    .trim()
    .toLowerCase(),
  password: z
    .string()
    .min(1, 'Password is required')
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be 72 characters or less'),
  confirmPassword: z
    .string()
    .min(1, 'Please confirm your password'),
  tier: z.enum(['free', 'professional', 'enterprise']),
  acceptTerms: z
    .boolean()
    .refine((val) => val === true, 'You must accept the Terms of Service')
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword']
});

type SignUpFormData = z.infer<typeof signUpSchema>;
```

---

## User Flow

### Happy Path
1. User navigates to `/auth/signup`
2. User enters email address
3. User enters password
4. User confirms password
5. User selects subscription tier (default: Free)
6. User checks "I accept the Terms of Service" checkbox
7. User clicks "Create Account" button
8. System validates input
9. System calls Supabase `signUp()` API
10. System sends verification email
11. System redirects to `/auth/verify-email` page with success message
12. User checks email and clicks verification link
13. System redirects to `/dashboard` with welcome message

### Error Scenarios
1. **Email Already Exists** - "An account with this email already exists"
2. **Passwords Don't Match** - "Passwords don't match" on confirmPassword field
3. **Terms Not Accepted** - "You must accept the Terms of Service"
4. **Weak Password** - "Password must be at least 8 characters"
5. **Invalid Email** - "Please enter a valid email address"
6. **Network Error** - "Unable to create account. Please try again."
7. **Rate Limiting** - "Too many signup attempts. Please try again later."

---

## Supabase Integration

### API Endpoint
```
POST https://<project>.supabase.co/auth/v1/signup
```

### Request Body
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "data": {
    "subscription_tier": "free"
  },
  "options": {
    "emailRedirectTo": "http://localhost:3060/auth/callback"
  }
}
```

### Success Response (200 OK)
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "email_confirmed_at": null,
    "created_at": "2024-01-15T10:30:00Z"
  },
  "session": null
}
```

**Note:** Session is `null` until email verification is complete.

### Error Response (400 Bad Request)
```json
{
  "error": "User already registered",
  "error_description": "A user with this email already exists"
}
```

---

## Subscription Tiers

### Free Tier (Default)
- **Price:** $0/month
- **Features:**
  - 5 AI generations/month
  - 3 projects
  - 1 Instagram account
  - Basic templates

### Professional Tier
- **Price:** $29/month
- **Features:**
  - 100 AI generations/month
  - 50 projects
  - 3 Instagram accounts
  - Brand kits
  - Advanced templates
  - Priority support

### Enterprise Tier
- **Price:** $99/month
- **Features:**
  - Unlimited AI generations
  - Unlimited projects
  - Unlimited Instagram accounts
  - Team collaboration
  - API access
  - Dedicated support

**Note:** Tier selection is stored in `users.subscription_tier` column. Billing is handled separately via Stripe (not in signup flow).

---

## State Management

### Zustand Store (`useAuthStore`)
```typescript
interface AuthStore {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  signUp: (email: string, password: string, tier: string) => Promise<void>;
  signOut: () => Promise<void>;
}
```

### Store Updates on Sign Up
1. `set({ isLoading: true })`
2. Call Supabase `signUp()`
3. `set({ user, session: null, isLoading: false })`
4. Navigate to `/auth/verify-email`

---

## Email Verification Flow

### Verification Email
- **Subject:** "Confirm your Bloomly.io email address"
- **Sender:** `noreply@bloomly.io`
- **Contains:** Magic link to verify email
- **Link Format:** `https://bloomly.io/auth/callback?token=<token>&type=signup`

### Verification Process
1. User clicks link in email
2. Link redirects to `/auth/callback` with token
3. Callback handler verifies token with Supabase
4. Session is created and stored in localStorage
5. User is redirected to `/dashboard` with welcome toast

### Resend Verification Email
- Available on `/auth/verify-email` page
- Rate limited to 1 request per minute per email
- Uses Supabase `resend()` API

---

## Security Features

### Input Sanitization
- **Email:** Trimmed, lowercased, regex validated
- **Password:** Not trimmed (allows leading/trailing spaces), supports unicode
- **XSS Prevention:** React escapes all user input automatically
- **SQL Injection:** Supabase uses parameterized queries

### Rate Limiting
- **10 signup attempts per 5 minutes per IP address**
- **1 signup per email per minute** (prevents spam)
- **429 Too Many Requests** response when limit exceeded

### Password Security
- **Minimum length:** 8 characters
- **Maximum length:** 72 characters (bcrypt limit)
- **No complexity requirements** (NIST guidelines)
- **Not stored in plain text** (Supabase handles hashing)
- **Visibility toggle** for user convenience

### CSRF Protection
- Next.js CSRF tokens on form submission
- Supabase Auth handles CSRF validation

---

## Accessibility (WCAG 2.2 Level AA)

### Keyboard Navigation
- Tab order: Email → Password → Confirm Password → Tier dropdown → Terms checkbox → Submit button
- Enter key submits form (when all fields valid)
- Escape key clears form (if no data entered)

### Screen Reader Support
- Proper labels for all inputs
- Error messages announced via `role="alert"`
- Loading state announced via `aria-live="polite"`
- Password visibility toggle announced

### Visual Accessibility
- Minimum contrast ratio: 4.5:1 (normal text), 3:1 (large text)
- Focus indicators: 2px solid blue outline
- Error text: Red (#DC2626) with sufficient contrast

---

## Performance Targets

- **Page Load Time:** <2s on mobile (LCP)
- **Form Submission:** <3s (includes API call)
- **API Response Time:** <1s (Supabase Auth)
- **JavaScript Bundle:** <200KB
- **Core Web Vitals:** LCP <2.5s, FID <100ms, CLS <0.1

---

## Test Categories

This page has the following test documentation files:

1. **green-path.md** - Happy path scenarios (successful sign up)
2. **edge-cases.md** - Error handling and edge cases
3. **navigation-map.md** - Navigation flows and routes
4. **role-based.md** - Role-based access control (RBAC)
5. **ui-validation.md** - UI/UX validation and responsive design
6. **backend-integration.md** - Supabase Auth API integration
7. **performance.md** - Performance benchmarks and load testing
8. **security.md** - Security vulnerabilities and OWASP compliance
9. **data-validation.md** - Input validation and data integrity

---

## Dependencies

- **Next.js 14** - App Router, SSG
- **Supabase Auth** - User registration and email verification
- **React Hook Form** - Form state management
- **Zod** - Schema validation
- **Zustand** - Global state management
- **Tailwind CSS** - Styling and responsive design

---

## Related Pages

- `/auth/signin` - Sign in for existing users
- `/auth/verify-email` - Email verification status page
- `/auth/callback` - Email verification callback handler
- `/dashboard` - Post-signup destination
- `/terms` - Terms of Service (linked from checkbox)
- `/privacy` - Privacy Policy (linked from footer)

---

## Test Execution

```bash
# Run all Sign Up tests
npm run test:e2e tests/e2e/auth/signup.spec.ts

# Run with specific browser
npm run test:e2e tests/e2e/auth/signup.spec.ts -- --project=chromium

# Run smoke tests only
npm run test:e2e tests/e2e/auth/signup.spec.ts -- --grep "@smoke"

# Run accessibility tests
npm run test:accessibility tests/e2e/auth/signup.spec.ts
```

---

## Known Issues

1. **Supabase Email Rate Limiting** - Verification emails limited to 3 per hour per email address (Supabase free tier limitation)
2. **Email Delivery Delays** - Verification emails can take 1-5 minutes to arrive
3. **Next.js useSearchParams Warning** - `/auth/verify-email` has Suspense boundary warning (does not affect functionality)

---

## Acceptance Criteria

✅ User can create account with valid email and password
✅ User must select subscription tier (default: Free)
✅ User must accept Terms of Service
✅ Passwords must match
✅ Verification email sent successfully
✅ Email uniqueness validated (no duplicate accounts)
✅ User redirected to `/auth/verify-email` after signup
✅ User redirected to `/dashboard` after email verification
✅ Form validation errors displayed inline
✅ Loading state shown during submission
✅ Already authenticated users auto-redirect to `/dashboard`
✅ WCAG 2.2 Level AA compliance
✅ Core Web Vitals targets met (LCP <2.5s, FID <100ms, CLS <0.1)
