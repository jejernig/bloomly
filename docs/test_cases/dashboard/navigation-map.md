# Dashboard Page - Navigation Map

**Test Suite:** Dashboard Navigation
**Page:** `/dashboard`
**Purpose:** Document all navigation paths to, from, and within the Dashboard

## Overview

The Dashboard serves as the central hub with navigation to all major features. This document maps:
- **Entry Points** - How users reach the dashboard
- **Internal Navigation** - Links and actions within the dashboard
- **Exit Points** - Where users can navigate from the dashboard
- **URL Parameters** - Query strings affecting dashboard behavior
- **Redirect Logic** - Conditional routing rules

---

## Entry Points

### 1. Post-Authentication Redirect

**From:** `/auth/signin` or `/auth/signup`
**Trigger:** Successful authentication
**URL:** `http://localhost:3060/dashboard`
**Condition:** User completes sign in/sign up successfully

**Flow:**
```
/auth/signin → [Submit credentials] → [Auth success] → /dashboard
/auth/signup → [Create account] → [Verify email] → [Sign in] → /dashboard
```

**Test:**
```typescript
test('Post-authentication redirects to dashboard', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin')
  await page.fill('#email-input', 'user@bloomly.io')
  await page.fill('#password-input', 'SecurePassword123!')
  await page.click('text=Sign In')

  await page.waitForURL('http://localhost:3060/dashboard')
  await expect(page).toHaveURL('http://localhost:3060/dashboard')
})
```

---

### 2. Direct URL Access

**From:** Browser address bar or bookmark
**URL:** `http://localhost:3060/dashboard`
**Condition:** User has valid session

**Scenarios:**
- **Authenticated user** → Dashboard loads
- **Unauthenticated user** → Redirect to `/auth/signin?redirect=/dashboard`
- **Expired session** → Redirect to `/auth/signin` with toast

**Test:**
```typescript
test('Direct dashboard access requires authentication', async ({ page }) => {
  await page.context().clearCookies()
  await page.goto('http://localhost:3060/dashboard')

  await page.waitForURL(/\/auth\/signin/)
  await expect(page).toHaveURL(/redirect=%2Fdashboard/)
})
```

---

### 3. Landing Page CTA

**From:** `/` (landing page)
**Trigger:** Click "Get Started" or "Dashboard" (if authenticated)
**URL:** `http://localhost:3060/dashboard`
**Condition:** User is authenticated

**Flow:**
```
/ → [Click "Dashboard" button] → /dashboard
```

---

### 4. Return from Other Pages

**From:** Any protected page (projects, editor, templates, analytics, settings)
**Trigger:** Click "Dashboard" in navigation header
**URL:** `http://localhost:3060/dashboard`
**Condition:** User navigates via header link

**Flow:**
```
/projects → [Click header "Dashboard"] → /dashboard
/editor → [Click header "Dashboard"] → /dashboard
/templates → [Click header "Dashboard"] → /dashboard
```

---

### 5. Browser Back Button

**From:** Any page visited after dashboard
**Trigger:** Browser back button
**URL:** `http://localhost:3060/dashboard`
**Condition:** Dashboard was previous page in history

**Flow:**
```
/dashboard → /editor → [Browser back] → /dashboard
```

**Test:**
```typescript
test('Browser back returns to dashboard', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')
  await page.click('text=Create with AI')
  await page.waitForURL(/\/editor/)

  await page.goBack()
  await page.waitForURL('http://localhost:3060/dashboard')
})
```

---

### 6. Session Recovery After Expiration

**From:** `/auth/signin?redirect=/dashboard`
**Trigger:** User completes sign in after session expiry
**URL:** `http://localhost:3060/dashboard`
**Condition:** Redirect parameter preserved from expired session

**Flow:**
```
/dashboard → [Session expires] → /auth/signin?redirect=/dashboard → [Sign in] → /dashboard
```

---

## Internal Navigation

### Quick Actions Section

#### 1. Create with AI

**Target:** `/editor?ai=true`
**Element:** Quick Action card "Create with AI"
**Action:** Click card

**Test:**
```typescript
await page.click('text=Create with AI')
await page.waitForURL(/\/editor\?ai=true/)
```

---

#### 2. Browse Templates

**Target:** `/templates`
**Element:** Quick Action card "Browse Templates"
**Action:** Click card

**Test:**
```typescript
await page.click('text=Browse Templates')
await page.waitForURL('http://localhost:3060/templates')
```

---

#### 3. Connect Instagram

**Target:** `/instagram/connect`
**Element:** Quick Action card "Connect Instagram"
**Action:** Click card

**Test:**
```typescript
await page.click('text=Connect Instagram')
await page.waitForURL('http://localhost:3060/instagram/connect')
```

---

#### 4. View Analytics

**Target:** `/analytics`
**Element:** Quick Action card "View Analytics"
**Action:** Click card

**Test:**
```typescript
await page.click('text=View Analytics')
await page.waitForURL('http://localhost:3060/analytics')
```

---

### Recent Projects Section

#### 5. View All Projects

**Target:** `/projects`
**Element:** "View all" link in Recent Projects header
**Action:** Click link

**Test:**
```typescript
const viewAllLink = page.locator('text=Recent Projects').locator('..').locator('text=View all')
await viewAllLink.click()
await page.waitForURL('http://localhost:3060/projects')
```

---

#### 6. Edit Project

**Target:** `/editor?project={projectId}`
**Element:** Edit button on project card
**Action:** Click edit button

**Test:**
```typescript
const editButton = page.locator('[data-testid="project-card"]').first().locator('[aria-label="Edit project"]')
await editButton.click()
await page.waitForURL(/\/editor\?project=[a-zA-Z0-9-]+/)
```

---

#### 7. Create First Project (Empty State)

**Target:** `/editor`
**Element:** "Create your first post" button (empty state)
**Action:** Click button (only visible when no projects exist)

**Test:**
```typescript
await page.route('**/projects*', route => {
  route.fulfill({ status: 200, body: JSON.stringify({ data: [] }) })
})
await page.goto('http://localhost:3060/dashboard')

await page.click('text=Create your first post')
await page.waitForURL('http://localhost:3060/editor')
```

---

### Popular Templates Section

#### 8. View Template Details

**Target:** `/templates/{templateId}` or `/editor?template={templateId}`
**Element:** Template card in Popular Templates section
**Action:** Click template card

**Test:**
```typescript
const templateCard = page.locator('[data-testid="template-card"]').first()
await templateCard.click()
await page.waitForURL(/\/(templates\/[a-zA-Z0-9-]+|editor\?template=)/)
```

---

### Usage Stats Section (Free Tier Only)

#### 9. Upgrade CTA - Header Button

**Target:** `/settings`
**Element:** "Upgrade" button in header (top-right)
**Action:** Click button (only visible for Free tier)

**Test:**
```typescript
const headerUpgrade = page.locator('header').locator('text=Upgrade')
await headerUpgrade.click()
await page.waitForURL('http://localhost:3060/settings')
```

---

#### 10. Upgrade CTA - Usage Stats Section

**Target:** `/settings`
**Element:** "View Plans" button in Usage Stats upgrade banner
**Action:** Click button (only visible for Free tier)

**Test:**
```typescript
await page.click('text=View Plans')
await page.waitForURL('http://localhost:3060/settings')
```

---

## Exit Points

### Header Navigation

#### 11. Logo Click

**Target:** `/dashboard` (self-refresh) or `/` (if custom behavior)
**Element:** Bloomly logo (top-left)
**Action:** Click logo

---

#### 12. Projects Link

**Target:** `/projects`
**Element:** "Projects" in header navigation
**Action:** Click link

---

#### 13. Templates Link

**Target:** `/templates`
**Element:** "Templates" in header navigation
**Action:** Click link

---

#### 14. Analytics Link

**Target:** `/analytics`
**Element:** "Analytics" in header navigation
**Action:** Click link

---

#### 15. Settings Link

**Target:** `/settings`
**Element:** "Settings" in header navigation or user dropdown
**Action:** Click link

---

#### 16. Sign Out

**Target:** `/` (landing page)
**Element:** "Sign Out" in user dropdown
**Action:** Click link → Clears session → Redirects to landing

**Test:**
```typescript
await page.click('text=Sign Out')
await page.waitForURL('http://localhost:3060/')
await expect(page).toHaveURL('http://localhost:3060/')
```

---

## URL Parameters

### Supported Parameters

| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `redirect` | string | Post-auth redirect destination | `?redirect=/dashboard` |
| `welcome` | boolean | Show welcome modal for new users | `?welcome=true` |
| `upgrade` | boolean | Highlight upgrade options | `?upgrade=true` |
| `refresh` | boolean | Force refresh dashboard stats | `?refresh=true` |

### Parameter Behaviors

#### 1. `?welcome=true`

**Trigger:** User completes first sign up and email verification
**Behavior:** Display welcome modal with onboarding tips
**Test:**
```typescript
await page.goto('http://localhost:3060/dashboard?welcome=true')
await expect(page.locator('[role="dialog"]')).toContainText('Welcome to Bloomly!')
```

---

#### 2. `?upgrade=true`

**Trigger:** User clicks upgrade CTA from other pages
**Behavior:** Scroll to Usage Stats section and highlight upgrade banner
**Test:**
```typescript
await page.goto('http://localhost:3060/dashboard?upgrade=true')
await expect(page.locator('text=Unlock unlimited potential')).toBeInViewport()
```

---

#### 3. `?refresh=true`

**Trigger:** User returns from publishing a post
**Behavior:** Force refresh dashboard stats (bypass cache)
**Test:**
```typescript
await page.goto('http://localhost:3060/dashboard?refresh=true')
// Wait for fresh API call
await page.waitForResponse(response =>
  response.url().includes('/dashboard-stats') && response.status() === 200
)
```

---

## Redirect Logic

### Conditional Routing Rules

#### 1. Unauthenticated Access

**Condition:** `!session && pathname === '/dashboard'`
**Redirect:** `/auth/signin?redirect=/dashboard`
**Implementation:**
```typescript
// src/middleware.ts
if (!session && request.nextUrl.pathname === '/dashboard') {
  const redirectUrl = new URL('/auth/signin', request.url)
  redirectUrl.searchParams.set('redirect', '/dashboard')
  return NextResponse.redirect(redirectUrl)
}
```

---

#### 2. Post-Sign In

**Condition:** `session && redirect === '/dashboard'`
**Redirect:** `/dashboard`
**Implementation:**
```typescript
// After successful sign in
const redirectTo = searchParams.get('redirect') || '/dashboard'
router.push(redirectTo)
```

---

#### 3. Suspended Account

**Condition:** `user.status === 'suspended' && pathname === '/dashboard'`
**Redirect:** `/account-suspended`
**Behavior:** Prevent access to dashboard for suspended users

---

#### 4. Required Email Verification

**Condition:** `!user.emailVerified && pathname === '/dashboard'`
**Redirect:** `/auth/verify-email`
**Behavior:** Redirect to verification page if email not verified
**Note:** Depends on application policy (some apps allow unverified access)

---

## Open Redirect Prevention

**Security Measure:** Validate all redirect destinations

```typescript
function validateRedirect(redirect: string | null): string {
  if (!redirect) return '/dashboard'

  // Must start with / (internal route)
  if (!redirect.startsWith('/')) return '/dashboard'

  // Prevent protocol-relative URLs
  if (redirect.startsWith('//')) return '/dashboard'

  // Prevent data/javascript URLs
  if (redirect.startsWith('data:') || redirect.toLowerCase().startsWith('javascript:')) {
    return '/dashboard'
  }

  // Allowed internal routes
  const allowedRoutes = [
    '/dashboard',
    '/projects',
    '/editor',
    '/templates',
    '/analytics',
    '/settings'
  ]

  if (allowedRoutes.some(route => redirect.startsWith(route))) {
    return redirect
  }

  return '/dashboard'
}
```

**Test:**
```typescript
test('Malicious redirect parameter sanitized', async ({ page }) => {
  // Attempt open redirect
  await page.goto('http://localhost:3060/auth/signin?redirect=//evil.com')

  // Complete sign in
  await page.fill('#email-input', 'user@bloomly.io')
  await page.fill('#password-input', 'SecurePassword123!')
  await page.click('text=Sign In')

  // Verify redirect to safe default (dashboard)
  await page.waitForURL('http://localhost:3060/dashboard')
  await expect(page).toHaveURL('http://localhost:3060/dashboard')
})
```

---

## Navigation Flow Diagrams

### Primary Navigation Flow

```
┌─────────────────────────────────────────────┐
│           Landing Page (/)                  │
│         [Sign In / Sign Up]                 │
└───────────────┬─────────────────────────────┘
                │ (auth success)
                ▼
┌─────────────────────────────────────────────┐
│          Dashboard (/dashboard)              │
│  ┌───────────────────────────────────────┐  │
│  │ Quick Actions                         │  │
│  │ • Create with AI → /editor?ai=true    │  │
│  │ • Browse Templates → /templates       │  │
│  │ • Connect Instagram → /instagram/...  │  │
│  │ • View Analytics → /analytics         │  │
│  └───────────────────────────────────────┘  │
│  ┌───────────────────────────────────────┐  │
│  │ Recent Projects                       │  │
│  │ [View all → /projects]                │  │
│  │ [Edit → /editor?project={id}]         │  │
│  └───────────────────────────────────────┘  │
│  ┌───────────────────────────────────────┐  │
│  │ Popular Templates                     │  │
│  │ [Template → /templates/{id}]          │  │
│  └───────────────────────────────────────┘  │
│  ┌───────────────────────────────────────┐  │
│  │ Usage Stats (Free Tier)               │  │
│  │ [Upgrade → /settings]                 │  │
│  └───────────────────────────────────────┘  │
└─────────────────────────────────────────────┘
```

### Error Navigation Flow

```
┌─────────────────────────────────────────────┐
│         Dashboard (/dashboard)               │
│          [Session expires]                   │
└───────────────┬─────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────┐
│   /auth/signin?redirect=/dashboard          │
│     [Sign in again]                          │
└───────────────┬─────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────┐
│         Dashboard (/dashboard)               │
│       [Restored to previous state]           │
└─────────────────────────────────────────────┘
```

---

## Navigation Testing Matrix

| From | To | Trigger | Auth Required | Test Priority |
|------|----|----|---------------|---------------|
| /auth/signin | /dashboard | Sign in success | Yes | Critical |
| /dashboard | /editor?ai=true | Quick Action click | Yes | Critical |
| /dashboard | /templates | Quick Action click | Yes | High |
| /dashboard | /instagram/connect | Quick Action click | Yes | High |
| /dashboard | /analytics | Quick Action click | Yes | High |
| /dashboard | /projects | View all link | Yes | High |
| /dashboard | /editor?project={id} | Edit button | Yes | Critical |
| /dashboard | /settings | Upgrade CTA | Yes | High |
| /dashboard | /auth/signin | Session expire | No | Critical |
| /dashboard | / | Sign out | Yes | High |

**Total Navigation Paths:** 16 entry points + 10 internal + 6 exit = **32 total**

---

## Accessibility Navigation

### Keyboard Navigation Order

**Tab Order:**
1. Skip to content link (hidden until focused)
2. Header logo
3. Header navigation links (Projects, Templates, Analytics, Settings)
4. User dropdown toggle
5. Quick Action cards (1-4)
6. Dashboard stat cards (1-4)
7. Usage Stats section
8. Recent Projects "View all" link
9. Recent Project cards (1-3) + Edit/Menu buttons
10. Popular Templates section
11. Template cards (1-4)

### Screen Reader Navigation

**Landmarks:**
```html
<header role="banner">
<nav role="navigation" aria-label="Main navigation">
<main role="main">
  <section aria-label="Quick actions">
  <section aria-label="Dashboard overview statistics">
  <section aria-label="Usage overview">
  <section aria-label="Recent projects">
  <section aria-label="Popular templates">
</main>
```

---

## Related Documentation

- [Dashboard Green Path](./green-path.md) - Successful navigation flows
- [Dashboard Edge Cases](./edge-cases.md) - Navigation error handling
- [Dashboard Role-Based](./role-based.md) - Role-specific navigation
- [Dashboard Backend Integration](./backend-integration.md) - API-driven navigation
- [Dashboard Security](./security.md) - Navigation security testing
