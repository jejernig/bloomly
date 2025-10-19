# Dashboard Page - Role-Based Access Control Test Cases

**Test Suite:** Dashboard RBAC
**Page:** `/dashboard`
**Purpose:** Validate access control and tier-specific features

## Overview

Dashboard access and features vary by user role and subscription tier:
- **Unauthenticated** - No access (redirect to sign in)
- **Free Tier** - Limited features with upgrade CTAs
- **Professional Tier** - Enhanced features, no upgrade CTAs
- **Enterprise Tier** - Full features + team collaboration
- **Admin** - All features + admin controls
- **Suspended** - No access

---

## Access Control Matrix

| User Type | Dashboard Access | Quick Actions | Stats | Usage Limits | Upgrade CTA |
|-----------|-----------------|---------------|-------|--------------|-------------|
| Unauthenticated | ❌ Redirect | ❌ | ❌ | ❌ | ❌ |
| Free Tier | ✅ Full | ✅ All | ✅ All | ✅ Visible | ✅ Visible |
| Professional | ✅ Full | ✅ All | ✅ All | ✅ Visible | ❌ Hidden |
| Enterprise | ✅ Full | ✅ All + Team | ✅ All | ✅ Visible | ❌ Hidden |
| Admin | ✅ Full | ✅ All + Admin | ✅ All + Admin | ✅ Visible | ❌ Hidden |
| Suspended | ❌ Redirect | ❌ | ❌ | ❌ | ❌ |

---

## Test Scenarios

### Scenario 1: Unauthenticated User

**Test ID:** `dashboard-rbac-001`
**Priority:** Critical

```typescript
test('Unauthenticated user redirected to sign in', async ({ page }) => {
  await page.context().clearCookies()
  await page.goto('http://localhost:3060/dashboard')

  await page.waitForURL(/\/auth\/signin\?redirect=%2Fdashboard/)
  await expect(page.locator('text=Dashboard')).not.toBeVisible()
})
```

**Expected:** Immediate redirect to `/auth/signin?redirect=/dashboard`

---

### Scenario 2: Free Tier User

**Test ID:** `dashboard-rbac-002`
**Priority:** Critical

```typescript
test('Free tier user sees upgrade CTAs', async ({ page }) => {
  // Sign in as Free tier user
  await signInAs(page, 'free-user@bloomly.io')

  await page.goto('http://localhost:3060/dashboard')

  // Verify access granted
  await expect(page.locator('h1')).toContainText('Dashboard')

  // Verify usage limits shown
  await expect(page.locator('text=5 of 5')).toBeVisible() // AI gen limit
  await expect(page.locator('text=3 of 3')).toBeVisible() // Project limit

  // Verify upgrade CTA visible
  await expect(page.locator('text=Unlock unlimited potential')).toBeVisible()
  await expect(page.locator('text=View Plans')).toBeVisible()

  // Verify header upgrade button
  await expect(page.locator('header').locator('text=Upgrade')).toBeVisible()
})
```

**Expected:** Full access + Upgrade CTAs visible

---

### Scenario 3: Professional Tier User

**Test ID:** `dashboard-rbac-003`
**Priority:** High

```typescript
test('Professional tier user no upgrade CTAs', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')

  await page.goto('http://localhost:3060/dashboard')

  // Verify access granted
  await expect(page.locator('h1')).toContainText('Dashboard')

  // Verify higher usage limits
  await expect(page.locator('text=100 of 100')).toBeVisible() // AI gen
  await expect(page.locator('text=50 of 50')).toBeVisible() // Projects

  // Verify NO upgrade CTA
  await expect(page.locator('text=Unlock unlimited potential')).not.toBeVisible()
  await expect(page.locator('header').locator('text=Upgrade')).not.toBeVisible()

  // Verify tier badge
  await expect(page.locator('text=Professional Plan')).toBeVisible()
})
```

**Expected:** Full access, no upgrade CTAs, higher limits

---

### Scenario 4: Enterprise Tier User

**Test ID:** `dashboard-rbac-004`
**Priority:** High

```typescript
test('Enterprise tier user sees unlimited limits', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')

  await page.goto('http://localhost:3060/dashboard')

  // Verify unlimited AI generations
  await expect(page.locator('text=Unlimited')).toBeVisible()

  // Verify Enterprise badge
  await expect(page.locator('text=Enterprise Plan')).toBeVisible()

  // Verify team features (if applicable)
  await expect(page.locator('text=Team Projects')).toBeVisible()
})
```

**Expected:** Unlimited limits, team features visible

---

### Scenario 5: Admin User

**Test ID:** `dashboard-rbac-005`
**Priority:** Medium

```typescript
test('Admin user sees admin controls', async ({ page }) => {
  await signInAs(page, 'admin@bloomly.io')

  await page.goto('http://localhost:3060/dashboard')

  // Verify admin quick action
  await expect(page.locator('text=Admin Panel')).toBeVisible()

  // Verify admin stats
  await expect(page.locator('text=Total Users')).toBeVisible()
  await expect(page.locator('text=Active Subscriptions')).toBeVisible()

  // Verify standard features still available
  await expect(page.locator('text=Create with AI')).toBeVisible()
})
```

**Expected:** Admin controls + all standard features

---

### Scenario 6: Suspended User

**Test ID:** `dashboard-rbac-006`
**Priority:** Critical

```typescript
test('Suspended user redirected to suspension page', async ({ page }) => {
  await signInAs(page, 'suspended-user@bloomly.io')

  await page.goto('http://localhost:3060/dashboard')

  // Verify redirect to account suspended page
  await page.waitForURL(/\/account-suspended/)

  // Verify suspension message
  await expect(page.locator('text=Account Suspended')).toBeVisible()
  await expect(page.locator('text=contact support')).toBeVisible()
})
```

**Expected:** Redirect to `/account-suspended`, no dashboard access

---

### Scenario 7: Expired Session (Treated as Unauthenticated)

**Test ID:** `dashboard-rbac-007`
**Priority:** High

```typescript
test('Expired session redirects like unauthenticated', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  await page.goto('http://localhost:3060/dashboard')

  // Clear session
  await page.context().clearCookies()
  await page.reload()

  // Verify redirect
  await page.waitForURL(/\/auth\/signin\?redirect=%2Fdashboard/)
  await expect(page.locator('[role="alert"]')).toContainText('expired')
})
```

**Expected:** Redirect + session expiration toast

---

## Feature Availability Matrix

### Quick Actions

| Action | Free | Pro | Enterprise | Admin |
|--------|------|-----|------------|-------|
| Create with AI | ✅ | ✅ | ✅ | ✅ |
| Browse Templates | ✅ | ✅ | ✅ | ✅ |
| Connect Instagram | ✅ (1 account) | ✅ (3 accounts) | ✅ (10 accounts) | ✅ |
| View Analytics | ✅ (basic) | ✅ (advanced) | ✅ (advanced) | ✅ |
| Admin Panel | ❌ | ❌ | ❌ | ✅ |
| Team Dashboard | ❌ | ❌ | ✅ | ✅ |

### Dashboard Stats

| Stat | Free | Pro | Enterprise | Admin |
|------|------|-----|------------|-------|
| Posts Created | ✅ | ✅ | ✅ | ✅ + All Users |
| Engagement Rate | ✅ | ✅ | ✅ | ✅ + Platform Avg |
| Followers | ✅ | ✅ | ✅ | ✅ + All Users |
| AI Generations | ✅ (5/month) | ✅ (100/month) | ✅ (unlimited) | ✅ (unlimited) |

### Usage Limits

| Resource | Free | Pro | Enterprise | Admin |
|----------|------|-----|------------|-------|
| AI Generations | 5/month | 100/month | Unlimited | Unlimited |
| Projects | 3 total | 50 total | Unlimited | Unlimited |
| Instagram Accounts | 1 | 3 | 10 | Unlimited |
| Team Members | 0 | 0 | 10 | Unlimited |
| Brand Kits | 0 | 3 | Unlimited | Unlimited |

---

## Middleware Implementation

```typescript
// src/middleware.ts
export async function middleware(request: NextRequest) {
  const { data: { session } } = await supabase.auth.getSession()

  // 1. Check authentication
  if (!session && request.nextUrl.pathname.startsWith('/dashboard')) {
    const redirectUrl = new URL('/auth/signin', request.url)
    redirectUrl.searchParams.set('redirect', request.nextUrl.pathname)
    return NextResponse.redirect(redirectUrl)
  }

  // 2. Check user status
  const { data: user } = await supabase
    .from('users')
    .select('status, subscription_tier, role')
    .eq('id', session.user.id)
    .single()

  if (user.status === 'suspended') {
    return NextResponse.redirect(new URL('/account-suspended', request.url))
  }

  // 3. Attach user metadata to headers (for client)
  const response = NextResponse.next()
  response.headers.set('X-User-Tier', user.subscription_tier)
  response.headers.set('X-User-Role', user.role || 'user')

  return response
}
```

---

## Summary

**Total RBAC Scenarios:** 7
**Critical Tests:** 3 (Unauthenticated, Free, Suspended)
**High Priority:** 3 (Pro, Enterprise, Expired)
**Medium Priority:** 1 (Admin)

**Key Security Rules:**
1. No access without valid session
2. Suspended users always blocked
3. Tier limits enforced server-side
4. Upgrade CTAs only for Free tier
5. Admin features isolated by role check
