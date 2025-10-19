# Role Matrix

**Project:** Bloomly.io  
**Document Version:** 2.1  
**Last Updated:** January 2025  

---

## Table of Contents

1. [User Roles Overview](#user-roles-overview)
2. [Permission Matrix](#permission-matrix)
3. [Page Access Matrix](#page-access-matrix)
4. [Feature Access Matrix](#feature-access-matrix)
5. [API Access Matrix](#api-access-matrix)
6. [Tier Limits](#tier-limits)
7. [Role-Based Test Scenarios](#role-based-test-scenarios)

---

## User Roles Overview

### Public (Unauthenticated)
**Description:** Visitors who have not signed up or signed in  
**Authentication Required:** ❌ No  
**Subscription Required:** ❌ No  

**Use Cases:**
- Browse marketing pages
- View legal documents (Terms, Privacy)
- Sign up for new account
- Sign in to existing account
- Reset forgotten password

---

### Free Tier (Authenticated)
**Description:** Users with free account  
**Authentication Required:** ✅ Yes  
**Subscription Required:** ❌ No  
**Cost:** $0/month  

**Limits:**
- 3 projects maximum
- 5 AI generations per month
- 1 Instagram account
- No analytics
- No brand kits
- No team collaboration

**Use Cases:**
- Create and edit projects
- Basic canvas editing
- Limited AI generation
- Publish to single Instagram account
- Manage account settings

---

### Professional Tier (Authenticated)
**Description:** Users with professional subscription  
**Authentication Required:** ✅ Yes  
**Subscription Required:** ✅ Yes  
**Cost:** $29/month  

**Limits:**
- 50 projects maximum
- 100 AI generations per month
- 3 Instagram accounts
- Analytics included
- Brand kits included
- No team collaboration

**Use Cases:**
- All Free tier features
- Advanced analytics
- Multiple Instagram accounts
- Brand kit management
- Higher AI usage
- Priority support

---

### Enterprise Tier (Authenticated)
**Description:** Users with enterprise subscription  
**Authentication Required:** ✅ Yes  
**Subscription Required:** ✅ Yes  
**Cost:** $99/month  

**Limits:**
- Unlimited projects
- Unlimited AI generations
- Unlimited Instagram accounts
- Team collaboration
- API access
- White-label options

**Use Cases:**
- All Professional tier features
- Team collaboration
- API integration
- White-label branding
- Dedicated account manager

---

### Admin (Internal)
**Description:** Bloomly staff with administrative privileges  
**Authentication Required:** ✅ Yes  
**Subscription Required:** ❌ No (internal)  
**Cost:** N/A (internal)  

**Use Cases:**
- User management
- Content moderation
- System configuration
- Support ticket management
- Analytics and reporting
- Edit Terms/Privacy policies

---

## Permission Matrix

### Authentication & Account Management

| Permission | Public | Free | Professional | Enterprise | Admin |
|------------|--------|------|--------------|------------|-------|
| **Sign up** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Sign in** | ✅ | ❌ | ❌ | ❌ | ✅ |
| **Sign out** | ❌ | ✅ | ✅ | ✅ | ✅ |
| **Reset password** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Update profile** | ❌ | ✅ | ✅ | ✅ | ✅ |
| **Delete account** | ❌ | ✅ | ✅ | ✅ | ⚠️ Support only |
| **Change email** | ❌ | ✅ | ✅ | ✅ | ✅ |
| **View profile** | ❌ | ✅ | ✅ | ✅ | ✅ |

---

### Project Management

| Permission | Public | Free | Professional | Enterprise | Admin |
|------------|--------|------|--------------|------------|-------|
| **Create project** | ❌ | ✅ (3 max) | ✅ (50 max) | ✅ Unlimited | ✅ |
| **Edit project** | ❌ | ✅ Own | ✅ Own | ✅ Own + Team | ✅ All |
| **Delete project** | ❌ | ✅ Own | ✅ Own | ✅ Own + Team | ✅ All |
| **Clone project** | ❌ | ✅ Own | ✅ Own | ✅ Own + Team | ✅ |
| **Share project** | ❌ | ❌ | ❌ | ✅ | ✅ |
| **View project** | ❌ | ✅ Own | ✅ Own | ✅ Own + Team | ✅ All |
| **Export project** | ❌ | ✅ PNG/JPEG | ✅ PNG/JPEG | ✅ PNG/JPEG/SVG | ✅ |
| **Archive project** | ❌ | ✅ | ✅ | ✅ | ✅ |

---

### Canvas Editor

| Permission | Public | Free | Professional | Enterprise | Admin |
|------------|--------|------|--------------|------------|-------|
| **Add text** | ❌ | ✅ | ✅ | ✅ | ✅ |
| **Add image** | ❌ | ✅ | ✅ | ✅ | ✅ |
| **Add shape** | ❌ | ✅ | ✅ | ✅ | ✅ |
| **Object manipulation** | ❌ | ✅ | ✅ | ✅ | ✅ |
| **Undo/redo** | ❌ | ✅ (20 steps) | ✅ (20 steps) | ✅ (50 steps) | ✅ |
| **Layers panel** | ❌ | ✅ | ✅ | ✅ | ✅ |
| **Brand kit** | ❌ | ❌ | ✅ | ✅ | ✅ |
| **Templates** | ❌ | ✅ View only | ✅ | ✅ | ✅ |
| **Auto-save** | ❌ | ✅ (30s) | ✅ (10s) | ✅ (5s) | ✅ |

---

### AI Generation

| Permission | Public | Free | Professional | Enterprise | Admin |
|------------|--------|------|--------------|------------|-------|
| **Generate caption (GPT-4)** | ❌ | ✅ (5/mo) | ✅ (100/mo) | ✅ Unlimited | ✅ |
| **Generate image (DALL-E 3)** | ❌ | ✅ (5/mo) | ✅ (100/mo) | ✅ Unlimited | ✅ |
| **Refine prompt** | ❌ | ✅ | ✅ | ✅ | ✅ |
| **AI history** | ❌ | ✅ Last 10 | ✅ Last 100 | ✅ All | ✅ |
| **Custom AI settings** | ❌ | ❌ | ✅ | ✅ | ✅ |

---

### Instagram Integration

| Permission | Public | Free | Professional | Enterprise | Admin |
|------------|--------|------|--------------|------------|-------|
| **Connect account** | ❌ | ✅ (1 max) | ✅ (3 max) | ✅ Unlimited | ✅ |
| **Disconnect account** | ❌ | ✅ | ✅ | ✅ | ✅ |
| **Publish post** | ❌ | ✅ | ✅ | ✅ | ✅ |
| **Publish story** | ❌ | ✅ | ✅ | ✅ | ✅ |
| **Schedule post** | ❌ | ❌ | ✅ | ✅ | ✅ |
| **View insights** | ❌ | ❌ | ✅ | ✅ | ✅ |
| **Bulk publish** | ❌ | ❌ | ❌ | ✅ | ✅ |

---

### Analytics & Reporting

| Permission | Public | Free | Professional | Enterprise | Admin |
|------------|--------|------|--------------|------------|-------|
| **View analytics** | ❌ | ❌ | ✅ | ✅ | ✅ All users |
| **Engagement metrics** | ❌ | ❌ | ✅ | ✅ | ✅ |
| **Follower growth** | ❌ | ❌ | ✅ | ✅ | ✅ |
| **Post performance** | ❌ | ❌ | ✅ | ✅ | ✅ |
| **Export reports** | ❌ | ❌ | ✅ PDF | ✅ PDF/CSV/Excel | ✅ |
| **Custom dashboards** | ❌ | ❌ | ❌ | ✅ | ✅ |

---

### Subscription Management

| Permission | Public | Free | Professional | Enterprise | Admin |
|------------|--------|------|--------------|------------|-------|
| **View plans** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Upgrade tier** | ❌ | ✅ | ✅ | ✅ | ⚠️ Support only |
| **Downgrade tier** | ❌ | ❌ | ✅ | ✅ | ⚠️ Support only |
| **Cancel subscription** | ❌ | ❌ | ✅ | ✅ | ⚠️ Support only |
| **View billing history** | ❌ | ✅ | ✅ | ✅ | ✅ All users |
| **Update payment method** | ❌ | ❌ | ✅ | ✅ | ⚠️ Support only |

---

### Team Collaboration (Enterprise Only)

| Permission | Public | Free | Professional | Enterprise | Admin |
|------------|--------|------|--------------|------------|-------|
| **Invite team member** | ❌ | ❌ | ❌ | ✅ | ✅ |
| **Remove team member** | ❌ | ❌ | ❌ | ✅ Owner | ✅ |
| **Assign roles** | ❌ | ❌ | ❌ | ✅ Owner | ✅ |
| **Share projects** | ❌ | ❌ | ❌ | ✅ | ✅ |
| **Collaborate real-time** | ❌ | ❌ | ❌ | ✅ | ✅ |

---

### Admin Functions

| Permission | Public | Free | Professional | Enterprise | Admin |
|------------|--------|------|--------------|------------|-------|
| **View all users** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Edit user profile** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Suspend user** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Delete user** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **View all projects** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Moderate content** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Edit Terms/Privacy** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **System configuration** | ❌ | ❌ | ❌ | ❌ | ✅ |

---

## Page Access Matrix

### Public Pages

| Page | Public | Free | Professional | Enterprise | Admin |
|------|--------|------|--------------|------------|-------|
| **Landing** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Terms of Service** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Privacy Policy** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Sign In** | ✅ | ⚠️ Redirect | ⚠️ Redirect | ⚠️ Redirect | ✅ |
| **Sign Up** | ✅ | ⚠️ Redirect | ⚠️ Redirect | ⚠️ Redirect | ⚠️ Redirect |
| **Forgot Password** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Reset Password** | ✅ | ✅ | ✅ | ✅ | ✅ |

---

### Protected Pages

| Page | Public | Free | Professional | Enterprise | Admin |
|------|--------|------|--------------|------------|-------|
| **Dashboard** | ⛔ `/auth/signin` | ✅ | ✅ | ✅ | ✅ |
| **Projects** | ⛔ `/auth/signin` | ✅ | ✅ | ✅ | ✅ All |
| **Templates** | ⛔ `/auth/signin` | ✅ View | ✅ | ✅ | ✅ |
| **Editor** | ⛔ `/auth/signin` | ✅ | ✅ | ✅ | ✅ |
| **Instagram Connect** | ⛔ `/auth/signin` | ✅ (1 max) | ✅ (3 max) | ✅ Unlimited | ✅ |
| **Settings** | ⛔ `/auth/signin` | ✅ | ✅ | ✅ | ✅ |
| **Analytics** | ⛔ `/auth/signin` | ⛔ Upgrade | ✅ | ✅ | ✅ All |

---

### Admin Pages

| Page | Public | Free | Professional | Enterprise | Admin |
|------|--------|------|--------------|------------|-------|
| **Admin Dashboard** | ⛔ 403 | ⛔ 403 | ⛔ 403 | ⛔ 403 | ✅ |
| **User Management** | ⛔ 403 | ⛔ 403 | ⛔ 403 | ⛔ 403 | ✅ |
| **Content Moderation** | ⛔ 403 | ⛔ 403 | ⛔ 403 | ⛔ 403 | ✅ |
| **System Logs** | ⛔ 403 | ⛔ 403 | ⛔ 403 | ⛔ 403 | ✅ |

---

## Feature Access Matrix

### Project Limits

| Feature | Free | Professional | Enterprise |
|---------|------|--------------|------------|
| **Max Projects** | 3 | 50 | Unlimited |
| **Max Storage** | 500MB | 50GB | Unlimited |
| **Project Templates** | 10 free | All | All + Custom |
| **Project History** | 30 days | 1 year | Forever |
| **Export Formats** | PNG, JPEG | PNG, JPEG | PNG, JPEG, SVG, PSD |

---

### AI Generation Limits

| Feature | Free | Professional | Enterprise |
|---------|------|--------------|------------|
| **GPT-4 Captions** | 5/month | 100/month | Unlimited |
| **DALL-E 3 Images** | 5/month | 100/month | Unlimited |
| **Prompt Refinement** | ✅ | ✅ | ✅ |
| **AI History** | Last 10 | Last 100 | All |
| **Custom AI Settings** | ❌ | ✅ | ✅ |

---

### Instagram Integration Limits

| Feature | Free | Professional | Enterprise |
|---------|------|--------------|------------|
| **Connected Accounts** | 1 | 3 | Unlimited |
| **Publish Post** | ✅ | ✅ | ✅ |
| **Publish Story** | ✅ | ✅ | ✅ |
| **Schedule Post** | ❌ | ✅ | ✅ |
| **Bulk Publish** | ❌ | ❌ | ✅ |
| **Engagement Insights** | ❌ | ✅ | ✅ |

---

### Canvas Editor Limits

| Feature | Free | Professional | Enterprise |
|---------|------|--------------|------------|
| **Max Objects** | 50 | 200 | Unlimited |
| **Undo/Redo Steps** | 20 | 20 | 50 |
| **Auto-Save Interval** | 30s | 10s | 5s |
| **Brand Kit** | ❌ | ✅ (1 kit) | ✅ (10 kits) |
| **Custom Fonts** | ❌ | ✅ (10 fonts) | ✅ (50 fonts) |

---

## API Access Matrix

### Public API Endpoints (No Auth Required)

| Endpoint | Method | Public | Authenticated |
|----------|--------|--------|---------------|
| `/api/health` | GET | ✅ | ✅ |
| `/api/terms` | GET | ✅ | ✅ |
| `/api/privacy` | GET | ✅ | ✅ |
| `/api/plans` | GET | ✅ | ✅ |

---

### Authenticated API Endpoints

| Endpoint | Method | Free | Professional | Enterprise | Admin |
|----------|--------|------|--------------|------------|-------|
| `/api/auth/signin` | POST | ✅ | ✅ | ✅ | ✅ |
| `/api/auth/signup` | POST | ✅ | ✅ | ✅ | ✅ |
| `/api/auth/signout` | POST | ✅ | ✅ | ✅ | ✅ |
| `/api/projects` | GET | ✅ Own | ✅ Own | ✅ Own+Team | ✅ All |
| `/api/projects` | POST | ✅ (3 max) | ✅ (50 max) | ✅ | ✅ |
| `/api/projects/:id` | PUT | ✅ Own | ✅ Own | ✅ Own+Team | ✅ All |
| `/api/projects/:id` | DELETE | ✅ Own | ✅ Own | ✅ Own+Team | ✅ All |
| `/api/ai/generate-caption` | POST | ✅ (5/mo) | ✅ (100/mo) | ✅ | ✅ |
| `/api/ai/generate-image` | POST | ✅ (5/mo) | ✅ (100/mo) | ✅ | ✅ |
| `/api/instagram/connect` | POST | ✅ (1) | ✅ (3) | ✅ | ✅ |
| `/api/instagram/publish` | POST | ✅ | ✅ | ✅ | ✅ |
| `/api/analytics` | GET | ❌ | ✅ | ✅ | ✅ All |

---

### Admin API Endpoints

| Endpoint | Method | Admin Only |
|----------|--------|------------|
| `/api/admin/users` | GET | ✅ |
| `/api/admin/users/:id` | PUT | ✅ |
| `/api/admin/users/:id/suspend` | POST | ✅ |
| `/api/admin/users/:id/delete` | DELETE | ✅ |
| `/api/admin/terms` | PUT | ✅ |
| `/api/admin/privacy` | PUT | ✅ |
| `/api/admin/analytics` | GET | ✅ |

---

## Tier Limits

### Free Tier Limits

```typescript
const FREE_TIER_LIMITS = {
  projects: { max: 3 },
  aiGenerations: { perMonth: 5 },
  instagramAccounts: { max: 1 },
  storage: { maxGB: 0.5 },
  canvasObjects: { max: 50 },
  undoRedo: { maxSteps: 20 },
  autoSave: { intervalSeconds: 30 },
  projectHistory: { days: 30 },
  exportFormats: ['png', 'jpeg'],
  analytics: false,
  brandKits: false,
  scheduling: false,
  teamCollaboration: false,
  apiAccess: false
}
```

---

### Professional Tier Limits

```typescript
const PROFESSIONAL_TIER_LIMITS = {
  projects: { max: 50 },
  aiGenerations: { perMonth: 100 },
  instagramAccounts: { max: 3 },
  storage: { maxGB: 50 },
  canvasObjects: { max: 200 },
  undoRedo: { maxSteps: 20 },
  autoSave: { intervalSeconds: 10 },
  projectHistory: { days: 365 },
  exportFormats: ['png', 'jpeg'],
  analytics: true,
  brandKits: { max: 1 },
  customFonts: { max: 10 },
  scheduling: true,
  teamCollaboration: false,
  apiAccess: false
}
```

---

### Enterprise Tier Limits

```typescript
const ENTERPRISE_TIER_LIMITS = {
  projects: { max: null }, // Unlimited
  aiGenerations: { perMonth: null }, // Unlimited
  instagramAccounts: { max: null }, // Unlimited
  storage: { maxGB: null }, // Unlimited
  canvasObjects: { max: null }, // Unlimited
  undoRedo: { maxSteps: 50 },
  autoSave: { intervalSeconds: 5 },
  projectHistory: { days: null }, // Forever
  exportFormats: ['png', 'jpeg', 'svg', 'psd'],
  analytics: true,
  brandKits: { max: 10 },
  customFonts: { max: 50 },
  scheduling: true,
  bulkPublish: true,
  teamCollaboration: true,
  apiAccess: true,
  whiteLabel: true,
  dedicatedSupport: true
}
```

---

## Role-Based Test Scenarios

### Test Scenario 1: Free User Tries to Access Analytics

**User:** Free tier  
**Action:** Navigate to `/analytics`  
**Expected:** Redirect to `/settings/billing` with upgrade prompt  
**Test File:** `analytics/role-based.md` - Test 3  

```typescript
test('free user cannot access analytics', async ({ page }) => {
  await signInAs(page, 'free@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // Should redirect to billing
  await page.waitForURL('**/settings/billing')
  
  // Upgrade prompt visible
  await expect(page.locator('text=Upgrade to Professional')).toBeVisible()
  await expect(page.locator('text=Analytics requires Professional tier')).toBeVisible()
})
```

---

### Test Scenario 2: Professional User Connects 4th Instagram Account

**User:** Professional tier (3 max)  
**Action:** Connect 4th Instagram account  
**Expected:** Error message, upgrade prompt  
**Test File:** `instagram-connect/role-based.md` - Test 5  

```typescript
test('professional user cannot connect 4th Instagram account', async ({ page }) => {
  await signInAs(page, 'professional@bloomly.io')
  await page.goto('http://localhost:3060/instagram-connect')

  // Already has 3 accounts connected
  expect(await page.locator('[data-testid="instagram-account"]').count()).toBe(3)

  // Try to connect 4th
  await page.click('text=Connect Instagram')

  // Error message
  await expect(page.locator('[role="alert"]')).toContainText('Account limit reached')
  await expect(page.locator('[role="alert"]')).toContainText('Upgrade to Enterprise')
})
```

---

### Test Scenario 3: Free User Creates 4th Project

**User:** Free tier (3 max)  
**Action:** Create 4th project  
**Expected:** Error message, upgrade prompt  
**Test File:** `projects/role-based.md` - Test 4  

```typescript
test('free user cannot create 4th project', async ({ page }) => {
  await signInAs(page, 'free@bloomly.io')
  await page.goto('http://localhost:3060/projects')

  // Already has 3 projects
  expect(await page.locator('[data-testid="project-card"]').count()).toBe(3)

  // Try to create 4th
  await page.click('text=New Project')
  await page.fill('#project-name', 'Project 4')
  await page.click('text=Create')

  // Error message
  await expect(page.locator('[role="alert"]')).toContainText('Project limit reached')
  await expect(page.locator('[role="alert"]')).toContainText('Upgrade to Professional')
})
```

---

### Test Scenario 4: Unauthenticated User Tries to Access Dashboard

**User:** Not signed in  
**Action:** Navigate to `/dashboard`  
**Expected:** Redirect to `/auth/signin` with return URL  
**Test File:** `dashboard/role-based.md` - Test 1  

```typescript
test('unauthenticated user redirected to sign in', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')

  // Should redirect to sign in
  await page.waitForURL('**/auth/signin?returnUrl=%2Fdashboard')
  
  // Sign in form visible
  await expect(page.locator('h1')).toContainText('Sign In')
  await expect(page.locator('#email-input')).toBeVisible()
})
```

---

### Test Scenario 5: Free User Tries to Schedule Post

**User:** Free tier  
**Action:** Schedule post for future date  
**Expected:** Feature disabled, upgrade prompt  
**Test File:** `editor/role-based.md` - Test 6  

```typescript
test('free user cannot schedule post', async ({ page }) => {
  await signInAs(page, 'free@bloomly.io')
  await page.goto('http://localhost:3060/editor')

  await page.click('text=Publish')
  
  // Schedule option disabled
  const scheduleButton = page.locator('text=Schedule for Later')
  await expect(scheduleButton).toBeDisabled()
  
  // Upgrade prompt on hover
  await scheduleButton.hover()
  await expect(page.locator('[data-testid="upgrade-tooltip"]')).toContainText('Professional tier required')
})
```

---

### Test Scenario 6: Admin Edits Another User's Project

**User:** Admin  
**Action:** Edit project owned by another user  
**Expected:** Edit successful  
**Test File:** `projects/role-based.md` - Test 10  

```typescript
test('admin can edit any user project', async ({ page }) => {
  await signInAs(page, 'admin@bloomly.io')
  await page.goto('http://localhost:3060/admin/projects')

  // Find a user's project
  await page.click('[data-testid="project-card"]:has-text("User Project")')
  
  // Edit button visible and enabled
  await expect(page.locator('text=Edit Project')).toBeVisible()
  
  // Can make changes
  await page.click('text=Edit Project')
  await page.fill('#project-name', 'Admin Modified')
  await page.click('text=Save')
  
  await expect(page.locator('text=Project updated successfully')).toBeVisible()
})
```

---

## Summary

This role matrix provides comprehensive documentation of:
- ✅ 5 user roles (Public, Free, Professional, Enterprise, Admin)
- ✅ 200+ permission combinations
- ✅ Page access matrix for all 14 pages
- ✅ Feature access matrix for all major features
- ✅ API access matrix for all endpoints
- ✅ Tier limits and constraints
- ✅ Role-based test scenarios

Use this matrix when:
- Implementing RBAC (Row Level Security) in Supabase
- Writing role-based tests
- Documenting feature access
- Planning tier pricing
- Designing upgrade flows

---

**Document Owner:** QA Lead + Product Manager  
**Last Updated:** January 2025  
**Next Review:** April 2025
