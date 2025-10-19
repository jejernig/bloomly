# Sign In Page - Test Documentation

## Feature Overview

The Sign In page handles user authentication for Bloomly.io. It allows existing users to access their accounts using email/password credentials via Supabase Auth.

**Route:** `/auth/signin`
**Access Level:** Public (unauthenticated users only)
**Primary Purpose:** User authentication, session creation
**Key Actions:** Email/password sign in, password reset link, redirect to dashboard on success

## Feature Scope

### Core Functionality
- Email/password authentication (Supabase Auth)
- Form validation (client and server-side)
- Password visibility toggle
- "Forgot Password?" link → `/auth/forgot-password`
- "Sign up" link → `/auth/signup`
- Success: Redirect to `/dashboard`
- Error handling (invalid credentials, network errors)
- Session creation and persistence
- Mobile-responsive form

### User Flows
1. **Successful Sign In:** Enter valid credentials → Submit → Redirect to dashboard
2. **Invalid Credentials:** Enter wrong password → See error message → Retry
3. **Forgot Password:** Click "Forgot Password?" → Navigate to password reset
4. **New User:** Click "Sign up" → Navigate to signup page
5. **Already Authenticated:** If session exists → Auto-redirect to dashboard

## UI Components Inventory

### Form Elements
- **Email Input** (type="email", required)
- **Password Input** (type="password", required, toggle visibility)
- **Submit Button** ("Sign In")
- **Forgot Password Link** → `/auth/forgot-password`
- **Sign Up Link** → `/auth/signup`

### Validation & Feedback
- **Error Message Banner** (invalid credentials, network errors)
- **Field-Level Errors** (email format, required fields)
- **Loading State** (disabled button, spinner during submission)

### Navigation
- **Logo** → `/` (home)
- **Footer Links** (Terms, Privacy)

## Dependencies

### External Dependencies
- Supabase Auth (`supabase.auth.signInWithPassword`)
- Next.js 14 (App Router, navigation)
- React Hook Form + Zod (form validation)
- Zustand `useAuthStore` (auth state management)

### Internal Dependencies
- `src/lib/supabase.ts` (Supabase client)
- `src/stores/useAuthStore.ts` (auth state)
- `src/lib/api.ts` (error handling utilities)

## Data Model

### Authentication Request
```typescript
{
  email: string; // Valid email format
  password: string; // Min 8 characters
}
```

### Supabase Response (Success)
```typescript
{
  data: {
    session: {
      access_token: string;
      refresh_token: string;
      user: {
        id: string;
        email: string;
        user_metadata: {
          subscription_tier: 'free' | 'professional' | 'enterprise';
        }
      }
    }
  };
  error: null;
}
```

### Supabase Response (Error)
```typescript
{
  data: { session: null };
  error: {
    message: "Invalid login credentials";
    status: 400;
  }
}
```

## State Management

### useAuthStore (Zustand)
- `user`: Current user object (null if unauthenticated)
- `session`: Supabase session object
- `signIn(email, password)`: Authentication function
- `signOut()`: Sign out function
- `isLoading`: Loading state during auth operations

### Local Form State (React Hook Form)
- Email field value
- Password field value
- Field-level validation errors
- Form submission state

## Error Handling

### Common Errors
1. **Invalid Credentials** (400)
   - Message: "Invalid email or password"
   - Recovery: User corrects credentials and retries

2. **Network Error** (No response)
   - Message: "Unable to connect. Please check your internet connection."
   - Recovery: User retries when connected

3. **Rate Limiting** (429)
   - Message: "Too many login attempts. Please try again in a few minutes."
   - Recovery: User waits and retries

4. **Email Not Verified** (400)
   - Message: "Please verify your email address before signing in."
   - Recovery: Resend verification email link

5. **Account Locked** (403)
   - Message: "Your account has been temporarily locked. Contact support."
   - Recovery: User contacts support@bloomly.io

## Accessibility (WCAG 2.2 Level AA)

### Keyboard Navigation
- Tab order: Email → Password → Toggle visibility → Sign In button → Forgot Password → Sign Up
- Enter key submits form
- No keyboard traps

### Screen Reader Support
- Form labels properly associated with inputs
- Error messages announced (aria-live="polite")
- Password visibility toggle has aria-label
- Loading state announced

### Color and Contrast
- Error messages: Red text with sufficient contrast (4.5:1)
- Focus indicators visible (2px blue outline)
- Buttons have adequate contrast

## Security

### Authentication Security
- HTTPS only (enforced by Vercel)
- Password not visible by default (toggle to show)
- No password stored in localStorage
- Session tokens in httpOnly cookies (Supabase)
- Rate limiting (Supabase Auth enforced)

### Input Sanitization
- Email validated and sanitized
- Password accepted as-is (hashed by Supabase)
- No SQL injection risk (Supabase parameterized queries)
- XSS prevention (React escapes user input)

## Performance

### Performance Targets
- Page load: <2s (LCP)
- Form submission: <3s (including Supabase Auth API call)
- Interactive: <3.5s (TTI)

### Optimization
- Form pre-rendered (SSR or SSG)
- Minimal JavaScript (React Hook Form is lightweight)
- No heavy dependencies
- Lazy load non-critical components

## Test Documentation Structure

| Test Category | Status | Priority | Notes |
|---------------|--------|----------|-------|
| Green Path | ⏳ | Critical | Successful sign in flow |
| Edge Cases | ⏳ | Critical | Invalid credentials, network errors |
| Navigation | ⏳ | High | Links to forgot password, signup |
| Role-Based Access | ⏳ | High | Redirect if already authenticated |
| UI Validation | ⏳ | High | Form validation, error messages |
| Backend Integration | ⏳ | Critical | Supabase Auth API integration |
| Performance | ⏳ | Medium | Form submission speed |
| Security | ⏳ | Critical | Password security, session handling |
| Data Validation | ⏳ | Critical | Email/password validation |

### Test Files
- `green-path.md` - Successful authentication flows
- `edge-cases.md` - Error handling, network failures
- `navigation-map.md` - Navigation paths and redirects
- `role-based.md` - Access control (public/authenticated)
- `ui-validation.md` - Form UI and error display
- `backend-integration.md` - Supabase Auth API testing
- `performance.md` - Form submission performance
- `security.md` - Authentication security testing
- `data-validation.md` - Input validation testing

## Known Issues
- Next.js Suspense warning (pre-existing, does not affect functionality)

## Future Enhancements
1. **Social Sign-In:** Google, Facebook OAuth
2. **Two-Factor Authentication (2FA):** SMS or authenticator app
3. **Remember Me:** Persistent sessions
4. **Biometric Sign-In:** Touch ID, Face ID (mobile)
5. **Login History:** Show recent login activity
6. **Magic Link Sign-In:** Passwordless email authentication
