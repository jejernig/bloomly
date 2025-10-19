# Landing Page - Role-Based Access Control Test Cases

## Overview

The Landing Page is a **public page** with no authentication requirements. However, role-based testing validates different user states (unauthenticated, authenticated) interact appropriately with the page.

**Test Environment:** http://localhost:3060/
**Authentication Required:** No
**Test Priority:** Low (minimal RBAC since page is public)

---

## Access Control Matrix

| User Type | Can Access Page | Can View Content | Can Click CTAs | Redirect/Restrictions |
|-----------|----------------|------------------|----------------|----------------------|
| **Unauthenticated (Guest)** | ✅ Yes | ✅ Full access | ✅ Yes - redirects to signup/signin | None - primary use case |
| **Authenticated (Free Tier)** | ✅ Yes | ✅ Full access | ✅ Yes - may redirect to dashboard | Optional: Show "Go to Dashboard" instead of "Get Started" |
| **Authenticated (Professional)** | ✅ Yes | ✅ Full access | ✅ Yes - may redirect to dashboard | Optional: Show "Go to Dashboard" instead of "Get Started" |
| **Authenticated (Enterprise)** | ✅ Yes | ✅ Full access | ✅ Yes - may redirect to dashboard | Optional: Show "Go to Dashboard" instead of "Get Started" |
| **Authenticated (Admin)** | ✅ Yes | ✅ Full access | ✅ Yes - may redirect to dashboard or admin panel | Optional: Additional admin link in nav |

---

## Role Definitions

### Unauthenticated User (Guest)
- **Description:** Visitor who has not signed in or signed up
- **Primary Use Case:** Discover Bloomly.io, learn about features, sign up
- **Session State:** No auth token, no Supabase session
- **Expected Behavior:**
  - Full access to landing page content
  - "Get Started" CTA → `/auth/signup`
  - "Sign In" CTA → `/auth/signin`
  - No personalized content

---

### Authenticated User (Any Tier)
- **Description:** User with active Supabase session (Free, Professional, or Enterprise)
- **Primary Use Case:** Returning to landing page after authentication (e.g., via logo click or external link)
- **Session State:** Active auth token, Supabase session exists
- **Expected Behavior:**
  - Option 1 (Default): Same experience as guest (no personalization)
  - Option 2 (Enhanced): Show "Go to Dashboard" instead of "Get Started"
  - "Sign In" button hidden or replaced with "Dashboard"

---

## Test Scenarios by Role

### Test Case 1: Unauthenticated User - Default Landing Experience

**Role:** Unauthenticated Guest

**Given** user has no active session
**When** user navigates to `/`
**Then**
- Landing page loads normally
- "Get Started Free" button visible
- "Sign In" button visible
- No personalized content
- No dashboard link in navigation

**Supabase Check:**
```typescript
const { data: { session } } = await supabase.auth.getSession()
// session === null
```

**Expected Navigation:**
- Click "Get Started" → `/auth/signup`
- Click "Sign In" → `/auth/signin`

---

### Test Case 2: Authenticated User (Free Tier) - Landing Page Access

**Role:** Authenticated User (Free Tier)

**Given** user is signed in with Free tier subscription
**When** user navigates to `/` (e.g., via logo click from dashboard)
**Then**
- Landing page loads normally (no redirect)
- User can view all content
- **Option A:** CTAs remain "Get Started" / "Sign In" (unchanged)
- **Option B:** CTAs change to "Go to Dashboard" (personalized)

**Supabase Check:**
```typescript
const { data: { session } } = await supabase.auth.getSession()
// session !== null
// session.user.user_metadata.subscription_tier === 'free'
```

**Expected Behavior:**
- No authentication challenge
- No redirect to dashboard (user can browse landing page)
- If CTA clicked:
  - Option A: Redirects to signup → Signup detects existing session → Redirects to dashboard
  - Option B: "Go to Dashboard" button → `/dashboard`

---

### Test Case 3: Authenticated User (Professional Tier) - Landing Page Access

**Role:** Authenticated User (Professional Tier)

**Given** user is signed in with Professional tier subscription
**When** user navigates to `/`
**Then**
- Landing page loads normally
- All content accessible
- No restrictions
- Optional: Personalized CTAs

**Expected Behavior:** Same as Free tier (no tier-based restrictions on landing page)

---

### Test Case 4: Authenticated User (Enterprise Tier) - Landing Page Access

**Role:** Authenticated User (Enterprise Tier)

**Given** user is signed in with Enterprise tier subscription
**When** user navigates to `/`
**Then**
- Landing page loads normally
- All content accessible
- Optional: Personalized CTAs or additional links (e.g., "Admin Panel")

**Expected Behavior:** Same as other authenticated users

---

### Test Case 5: Authenticated User Clicks "Get Started"

**Role:** Authenticated User (Any Tier)

**Given** user is signed in
**When** user clicks "Get Started Free" button
**Then**
- **Option A:** Navigates to `/auth/signup`
  - Signup page detects existing session
  - Redirects to `/dashboard`
- **Option B:** Button shows "Go to Dashboard" instead
  - Navigates directly to `/dashboard`

**Recommendation:** Implement Option B for better UX (avoid unnecessary redirect)

---

### Test Case 6: Authenticated User Clicks "Sign In"

**Role:** Authenticated User (Any Tier)

**Given** user is signed in
**When** user clicks "Sign In" button (if still visible)
**Then**
- **Option A:** Navigates to `/auth/signin`
  - Sign in page detects existing session
  - Redirects to `/dashboard`
- **Option B:** "Sign In" button hidden or replaced with "Dashboard" link

**Recommendation:** Implement Option B (hide "Sign In" when authenticated)

---

## Role-Specific Features

### Feature 1: Dynamic Navigation Based on Auth State

**Implementation:**
```typescript
// In Navigation component
const { data: { session } } = await supabase.auth.getSession()

{session ? (
  // Authenticated user
  <Link href="/dashboard">Dashboard</Link>
) : (
  // Unauthenticated user
  <>
    <Link href="/auth/signin">Sign In</Link>
    <Link href="/auth/signup">Get Started</Link>
  </>
)}
```

**Expected Behavior:**
- Unauthenticated: Show "Sign In" + "Get Started"
- Authenticated: Show "Dashboard" link

---

### Feature 2: Personalized Hero CTA

**Implementation:**
```typescript
{session ? (
  <Button href="/dashboard">Go to Dashboard</Button>
) : (
  <Button href="/auth/signup">Get Started Free</Button>
)}
```

**Expected Behavior:**
- Unauthenticated: "Get Started Free" → Signup
- Authenticated: "Go to Dashboard" → Dashboard

---

## Access Restrictions

### No Restrictions on Landing Page

- ✅ All users can access landing page (authenticated or not)
- ✅ No redirect to login
- ✅ No permission checks required
- ✅ No role-based content hiding

**Rationale:** Landing page is marketing material, should remain public and accessible to all.

---

## Backend API Role Validation

### No API Calls on Landing Page

The landing page is **entirely static** with no API calls, so there are no backend role validation requirements.

**If newsletter signup is added in the future:**
- API endpoint: `POST /api/newsletter/subscribe`
- Authentication: Optional (can accept unauthenticated signups)
- Rate limiting: Apply rate limiting to prevent abuse
- Validation: Validate email format, check for duplicates

---

## Data Scope Restrictions

### No Data Scope Restrictions

Landing page displays **static content only**:
- No user-specific data
- No project data
- No analytics data
- No personalized recommendations

**All content is identical for all users** (unless dynamic CTAs implemented).

---

## Test Coverage by Role

### Unauthenticated User
- [x] Can access landing page without signin
- [x] Sees "Get Started" and "Sign In" CTAs
- [x] Can click CTAs → Navigate to signup/signin
- [x] No personalized content
- [x] No dashboard link

### Authenticated User (Free Tier)
- [x] Can access landing page
- [x] No redirect to dashboard (optional behavior)
- [x] Optional: Sees "Go to Dashboard" instead of "Get Started"
- [x] Can navigate back to dashboard via link
- [x] No restrictions on content viewing

### Authenticated User (Professional Tier)
- [x] Same behavior as Free tier
- [x] No tier-specific restrictions on landing page

### Authenticated User (Enterprise Tier)
- [x] Same behavior as other authenticated users
- [x] No tier-specific restrictions on landing page

### Admin User (If applicable)
- [x] Same behavior as other authenticated users
- [x] Optional: Additional "Admin Panel" link in navigation
- [x] No special landing page content for admins

---

## Maestro RBAC Test

```yaml
appId: http://localhost:3060
tags:
  - rbac
  - landing-page
  - role-based

---
# Test: Unauthenticated User Access

- launchApp

- extendedWaitUntil:
    visible: "AI-Powered Instagram Content Creation"
    timeout: 5000

# Verify guest user sees CTAs
- assertVisible: "Get Started Free"
- assertVisible: "Sign In"

# Verify no dashboard link (unauthenticated)
- assertNotVisible: "Dashboard"

# Success
- assertTrue: true

---
# Test: Authenticated User Access (Requires login first)

# Step 1: Login
- launchApp:
    appId: "http://localhost:3060/auth/signin"

- tapOn:
    id: "email-input"
- inputText: "testuser@example.com"

- tapOn:
    id: "password-input"
- inputText: "testpassword123"

- tapOn:
    text: "Sign In"

- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 5000

# Step 2: Navigate to landing page
- tapOn:
    text: "Home"

- extendedWaitUntil:
    visible: "AI-Powered Instagram Content Creation"
    timeout: 5000

# Verify authenticated user sees dashboard link
- assertVisible: "Dashboard"

# Optional: Verify "Sign In" is hidden
# - assertNotVisible: "Sign In"

# Success
- assertTrue: true
```

---

## Test Coverage Checklist

### Access Control
- [x] Unauthenticated users can access landing page
- [x] Authenticated users can access landing page
- [x] No redirect for authenticated users (optional behavior)
- [x] No permission errors

### Role-Specific Navigation
- [x] Unauthenticated: "Get Started" + "Sign In" visible
- [x] Authenticated: Optional "Dashboard" link visible
- [x] Authenticated: Optional "Sign In" hidden
- [x] All roles: Footer links accessible

### CTA Behavior
- [x] Unauthenticated: CTAs navigate to signup/signin
- [x] Authenticated: CTAs navigate to dashboard or signup (with redirect)

### No Restrictions
- [x] All content visible to all users
- [x] No hidden sections based on role
- [x] No tier-based content restrictions

---

## Recommendations for Implementation

### Current Implementation (Simple)
- Keep landing page entirely static
- No role-based personalization
- All users see identical content

**Pros:** Simple, no complexity, no auth checks required
**Cons:** Authenticated users see redundant "Get Started" CTA

### Enhanced Implementation (Recommended)
- Add auth state detection on client side
- Show "Dashboard" link for authenticated users
- Hide "Sign In" button for authenticated users
- Replace "Get Started" with "Go to Dashboard" for authenticated users

**Pros:** Better UX, avoids redundant signups, personalized experience
**Cons:** Slight complexity, requires auth check on page load

**Implementation:**
```typescript
// In Landing Page component
const { data: { session } } = await supabase.auth.getSession()
const isAuthenticated = !!session

{isAuthenticated ? (
  <Link href="/dashboard">Go to Dashboard</Link>
) : (
  <Link href="/auth/signup">Get Started Free</Link>
)}
```

---

## Known Limitations

1. **No RBAC on Landing Page:** Landing page is public by design
2. **Minimal Role Testing:** Limited role-based scenarios due to public nature
3. **No Protected Content:** All content visible to everyone
4. **Optional Personalization:** Dynamic CTAs are optional, not required

---

## Future Enhancements

1. **Personalized Hero Message:** "Welcome back, [User Name]!"
2. **Tier-Specific Messaging:** Show different features based on user's tier
3. **Dashboard Quick Actions:** For authenticated users, show recent projects
4. **Admin Banner:** For admin users, show admin panel link in navigation
5. **A/B Testing:** Show different landing page variants based on user segment
