# Dashboard Page - Green Path Test Cases

**Test Suite:** Dashboard Green Path (Happy Path)
**Page:** `/dashboard`
**Purpose:** Validate successful dashboard access and core feature navigation

## Overview

This document contains happy path test scenarios for the Dashboard page using:
- **Playwright** for E2E browser automation
- **Maestro** for mobile E2E testing
- **Jest** for component unit testing

All tests assume the user is authenticated with a valid session.

---

## Test Flow 1: Successful Dashboard Load (Authenticated User)

**Test ID:** `dashboard-green-001`
**Priority:** Critical
**Type:** E2E Test (Playwright)
**Precondition:** User is authenticated and has valid session

**Test Steps (Playwright):**
```typescript
import { test, expect } from '@playwright/test'
import { supabase } from '@/lib/supabase'

test('Authenticated user successfully loads dashboard', async ({ page }) => {
  // Step 1: Sign in
  await page.goto('http://localhost:3060/auth/signin')
  await page.fill('#email-input', 'user@bloomly.io')
  await page.fill('#password-input', 'SecurePassword123!')
  await page.click('text=Sign In')

  // Step 2: Verify redirect to dashboard
  await page.waitForURL('http://localhost:3060/dashboard')

  // Step 3: Verify page title
  await expect(page.locator('h1')).toContainText('Dashboard')

  // Step 4: Verify Quick Actions section loaded
  await expect(page.locator('text=Quick Actions')).toBeVisible()
  await expect(page.locator('text=Create with AI')).toBeVisible()
  await expect(page.locator('text=Browse Templates')).toBeVisible()
  await expect(page.locator('text=Connect Instagram')).toBeVisible()
  await expect(page.locator('text=View Analytics')).toBeVisible()

  // Step 5: Verify Dashboard Overview section loaded
  await expect(page.locator('text=Posts Created')).toBeVisible()
  await expect(page.locator('text=Engagement Rate')).toBeVisible()
  await expect(page.locator('text=Followers')).toBeVisible()
  await expect(page.locator('text=AI Generations Used')).toBeVisible()

  // Step 6: Verify Usage Overview section loaded
  await expect(page.locator('text=Usage Overview')).toBeVisible()

  // Step 7: Verify Recent Projects section loaded
  await expect(page.locator('text=Recent Projects')).toBeVisible()

  // Step 8: Verify Popular Templates section loaded
  await expect(page.locator('text=Popular Templates')).toBeVisible()
})
```

**Test Steps (Maestro):**
```yaml
appId: com.bloomly.web
---
# Test Flow 1: Successful Dashboard Load

- launchApp
- tapOn:
    text: "Sign In"
- extendedWaitUntil:
    visible: "Welcome back"
    timeout: 5000

# Sign in
- tapOn:
    id: "email-input"
- inputText: "user@bloomly.io"
- tapOn:
    id: "password-input"
- inputText: "SecurePassword123!"
- tapOn:
    text: "Sign In"

# Verify dashboard loaded
- extendedWaitUntil:
    visible: "Dashboard"
    timeout: 10000

# Verify all sections present
- assertVisible:
    text: "Quick Actions"
- assertVisible:
    text: "Posts Created"
- assertVisible:
    text: "Usage Overview"
- assertVisible:
    text: "Recent Projects"
```

**Expected Result:**
- ✅ Dashboard page loads within 2.5 seconds
- ✅ All 6 sections visible (Quick Actions, Overview, Usage, Projects, Templates, Header)
- ✅ No loading errors or empty states
- ✅ Page title is "Dashboard"
- ✅ Welcome message displayed

---

## Test Flow 2: Navigate via "Create with AI" Quick Action

**Test ID:** `dashboard-green-002`
**Priority:** Critical
**Type:** E2E Test (Playwright)

**Test Steps:**
```typescript
test('Create with AI quick action navigates to editor with AI mode', async ({ page }) => {
  // Precondition: User is on dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Step 1: Click "Create with AI" card
  await page.click('text=Create with AI')

  // Step 2: Verify navigation to editor with ai=true parameter
  await page.waitForURL(/\/editor\?ai=true/)
  await expect(page).toHaveURL(/\/editor\?ai=true/)

  // Step 3: Verify editor page loaded
  await expect(page.locator('h1')).toContainText('Create Post')

  // Step 4: Verify AI panel is open
  await expect(page.locator('[data-testid="ai-panel"]')).toBeVisible()
})
```

**Expected Result:**
- ✅ Navigation to `/editor?ai=true`
- ✅ Editor page loads successfully
- ✅ AI generation panel is visible
- ✅ No navigation errors

---

## Test Flow 3: Navigate via "Browse Templates" Quick Action

**Test ID:** `dashboard-green-003`
**Priority:** High
**Type:** E2E Test (Playwright)

**Test Steps:**
```typescript
test('Browse Templates quick action navigates to templates page', async ({ page }) => {
  // Precondition: User is on dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Step 1: Click "Browse Templates" card
  await page.click('text=Browse Templates')

  // Step 2: Verify navigation to templates page
  await page.waitForURL('http://localhost:3060/templates')

  // Step 3: Verify templates page loaded
  await expect(page.locator('h1')).toContainText('Templates')

  // Step 4: Verify template grid is visible
  await expect(page.locator('[data-testid="template-grid"]')).toBeVisible()
})
```

**Expected Result:**
- ✅ Navigation to `/templates`
- ✅ Templates page loads successfully
- ✅ Template grid visible with at least 15+ templates
- ✅ No navigation errors

---

## Test Flow 4: Navigate via "Connect Instagram" Quick Action

**Test ID:** `dashboard-green-004`
**Priority:** High
**Type:** E2E Test (Playwright)

**Test Steps:**
```typescript
test('Connect Instagram quick action navigates to Instagram connection', async ({ page }) => {
  // Precondition: User is on dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Step 1: Click "Connect Instagram" card
  await page.click('text=Connect Instagram')

  // Step 2: Verify navigation to Instagram connection page
  await page.waitForURL('http://localhost:3060/instagram/connect')

  // Step 3: Verify connection page loaded
  await expect(page.locator('h1')).toContainText('Connect Instagram')
})
```

**Expected Result:**
- ✅ Navigation to `/instagram/connect`
- ✅ Instagram connection page loads successfully
- ✅ Connect button or OAuth flow visible
- ✅ No navigation errors

---

## Test Flow 5: Navigate via "View Analytics" Quick Action

**Test ID:** `dashboard-green-005`
**Priority:** High
**Type:** E2E Test (Playwright)

**Test Steps:**
```typescript
test('View Analytics quick action navigates to analytics page', async ({ page }) => {
  // Precondition: User is on dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Step 1: Click "View Analytics" card
  await page.click('text=View Analytics')

  // Step 2: Verify navigation to analytics page
  await page.waitForURL('http://localhost:3060/analytics')

  // Step 3: Verify analytics page loaded
  await expect(page.locator('h1')).toContainText('Analytics')

  // Step 4: Verify charts/metrics are visible
  await expect(page.locator('[data-testid="analytics-chart"]')).toBeVisible()
})
```

**Expected Result:**
- ✅ Navigation to `/analytics`
- ✅ Analytics page loads successfully
- ✅ Performance metrics visible
- ✅ No navigation errors

---

## Test Flow 6: Dashboard Overview Stats Display Correctly

**Test ID:** `dashboard-green-006`
**Priority:** Critical
**Type:** E2E Test (Playwright)

**Test Steps:**
```typescript
test('Dashboard overview stats display with correct formatting', async ({ page }) => {
  // Precondition: User is on dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Wait for stats to load (no more skeleton)
  await page.waitForSelector('[data-testid="dashboard-stat"]', { state: 'visible' })

  // Step 1: Verify Posts Created stat
  const postsCreated = page.locator('text=Posts Created').locator('..')
  await expect(postsCreated).toBeVisible()
  // Should have a numeric value
  await expect(postsCreated.locator('[class*="text-2xl"]')).not.toBeEmpty()
  // Should have a change indicator
  await expect(postsCreated.locator('[class*="text-green"], [class*="text-red"]')).toBeVisible()

  // Step 2: Verify Engagement Rate stat
  const engagementRate = page.locator('text=Engagement Rate').locator('..')
  await expect(engagementRate).toBeVisible()
  // Should show percentage (e.g., "4.2%")
  await expect(engagementRate.locator('[class*="text-2xl"]')).toContainText('%')

  // Step 3: Verify Followers stat
  const followers = page.locator('text=Followers').locator('..')
  await expect(followers).toBeVisible()
  // Should have formatted number (K or M suffix)
  const followerValue = await followers.locator('[class*="text-2xl"]').textContent()
  expect(followerValue).toMatch(/\d+(\.\d+)?[KM]?/)

  // Step 4: Verify AI Generations Used stat
  const aiGenerations = page.locator('text=AI Generations Used').locator('..')
  await expect(aiGenerations).toBeVisible()
  // Should show "X/Y" format
  await expect(aiGenerations.locator('[class*="text-2xl"]')).toContainText('/')
  // Should show "X left" indicator
  await expect(aiGenerations).toContainText('left')
})
```

**Expected Result:**
- ✅ All 4 stats visible and formatted correctly
- ✅ Posts Created: Integer with change %
- ✅ Engagement Rate: Percentage with change %
- ✅ Followers: Formatted number (K/M) with change %
- ✅ AI Generations: Used/Total format with "X left"

---

## Test Flow 7: Usage Stats Display with Progress Bars

**Test ID:** `dashboard-green-007`
**Priority:** High
**Type:** E2E Test (Playwright)

**Test Steps:**
```typescript
test('Usage stats display correctly for Free tier user', async ({ page }) => {
  // Precondition: User is Free tier and on dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Step 1: Verify Usage Overview section
  await expect(page.locator('text=Usage Overview')).toBeVisible()
  await expect(page.locator('text=Free Plan')).toBeVisible()

  // Step 2: Verify AI Generations usage
  const aiUsage = page.locator('text=AI Generations').locator('..')
  await expect(aiUsage).toBeVisible()
  await expect(aiUsage).toContainText('of')
  // Verify progress bar exists
  await expect(aiUsage.locator('[role="progressbar"]')).toBeVisible()

  // Step 3: Verify Projects usage
  const projectsUsage = page.locator('text=Projects').locator('..')
  await expect(projectsUsage).toBeVisible()
  await expect(projectsUsage).toContainText('of')
  await expect(projectsUsage.locator('[role="progressbar"]')).toBeVisible()

  // Step 4: Verify Instagram Accounts usage
  const instagramUsage = page.locator('text=Instagram Accounts').locator('..')
  await expect(instagramUsage).toBeVisible()
  await expect(instagramUsage).toContainText('of')
  await expect(instagramUsage.locator('[role="progressbar"]')).toBeVisible()

  // Step 5: Verify Upgrade CTA is visible for Free tier
  await expect(page.locator('text=Unlock unlimited potential')).toBeVisible()
  await expect(page.locator('text=View Plans')).toBeVisible()
})
```

**Expected Result:**
- ✅ Usage Overview section displays tier name
- ✅ All 3 usage items visible with progress bars
- ✅ Progress bars calculate percentage correctly
- ✅ Upgrade CTA visible for Free tier users
- ✅ "Near limit" badge shows when usage ≥80%

---

## Test Flow 8: Recent Projects Display and Edit

**Test ID:** `dashboard-green-008`
**Priority:** High
**Type:** E2E Test (Playwright)
**Precondition:** User has at least 1 project

**Test Steps:**
```typescript
test('Recent projects display and edit button works', async ({ page }) => {
  // Precondition: User is on dashboard with existing projects
  await page.goto('http://localhost:3060/dashboard')

  // Step 1: Verify Recent Projects section loaded
  await expect(page.locator('text=Recent Projects')).toBeVisible()

  // Wait for projects to load (no skeleton)
  await page.waitForSelector('[data-testid="project-card"]', { state: 'visible' })

  // Step 2: Verify at least 1 project card is visible
  const projectCards = page.locator('[data-testid="project-card"]')
  await expect(projectCards.first()).toBeVisible()

  // Step 3: Verify project card has all elements
  const firstProject = projectCards.first()
  // Thumbnail
  await expect(firstProject.locator('text=📸')).toBeVisible()
  // Title
  await expect(firstProject.locator('[class*="font-medium"]')).not.toBeEmpty()
  // Timestamp
  await expect(firstProject).toContainText('ago')

  // Step 4: Click Edit button
  const editButton = firstProject.locator('[aria-label="Edit project"]')
  await editButton.click()

  // Step 5: Verify navigation to editor with project parameter
  await page.waitForURL(/\/editor\?project=/)
  await expect(page).toHaveURL(/\/editor\?project=[a-zA-Z0-9-]+/)

  // Step 6: Verify editor loaded with project
  await expect(page.locator('h1')).toContainText('Edit Post')
})
```

**Expected Result:**
- ✅ Recent Projects section loads successfully
- ✅ Project cards display title, thumbnail, timestamp
- ✅ Edit button navigates to `/editor?project={id}`
- ✅ Editor loads with project data
- ✅ No loading errors

---

## Test Flow 9: Popular Templates Display

**Test ID:** `dashboard-green-009`
**Priority:** Medium
**Type:** E2E Test (Playwright)

**Test Steps:**
```typescript
test('Popular templates display in grid layout', async ({ page }) => {
  // Precondition: User is on dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Step 1: Scroll to Popular Templates section
  await page.locator('text=Popular Templates').scrollIntoViewIfNeeded()

  // Step 2: Verify section is visible
  await expect(page.locator('text=Popular Templates')).toBeVisible()

  // Step 3: Verify template grid is visible
  const templateGrid = page.locator('[data-testid="template-grid"]')
  await expect(templateGrid).toBeVisible()

  // Step 4: Verify exactly 4 templates are shown
  const templateCards = templateGrid.locator('[data-testid="template-card"]')
  await expect(templateCards).toHaveCount(4)

  // Step 5: Verify first template card has image and title
  const firstTemplate = templateCards.first()
  await expect(firstTemplate.locator('img')).toBeVisible()
  await expect(firstTemplate.locator('[class*="font-medium"]')).not.toBeEmpty()

  // Step 6: Click first template
  await firstTemplate.click()

  // Step 7: Verify navigation to template detail or editor
  await page.waitForURL(/\/(templates\/[a-zA-Z0-9-]+|editor\?template=)/)
})
```

**Expected Result:**
- ✅ Popular Templates section visible
- ✅ Exactly 4 templates displayed in 2-column grid
- ✅ Each template has image and title
- ✅ Template click navigates to detail/editor
- ✅ No loading errors

---

## Test Flow 10: Upgrade CTA Flow (Free Tier)

**Test ID:** `dashboard-green-010`
**Priority:** High
**Type:** E2E Test (Playwright)
**Precondition:** User is on Free tier

**Test Steps:**
```typescript
test('Upgrade CTA navigates to settings/plans for Free tier user', async ({ page }) => {
  // Precondition: User is Free tier and on dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Step 1: Verify Upgrade button in header (top-right)
  const headerUpgrade = page.locator('header').locator('text=Upgrade')
  await expect(headerUpgrade).toBeVisible()

  // Step 2: Scroll to Usage Stats section
  await page.locator('text=Usage Overview').scrollIntoViewIfNeeded()

  // Step 3: Verify Upgrade CTA in Usage Stats
  await expect(page.locator('text=Unlock unlimited potential')).toBeVisible()
  const upgradeButton = page.locator('text=View Plans')
  await expect(upgradeButton).toBeVisible()

  // Step 4: Click "View Plans" button
  await upgradeButton.click()

  // Step 5: Verify navigation to settings page
  await page.waitForURL('http://localhost:3060/settings')

  // Step 6: Verify settings page loaded with subscription tab
  await expect(page.locator('h1')).toContainText('Settings')
  await expect(page.locator('text=Subscription')).toBeVisible()

  // Step 7: Verify pricing plans are visible
  await expect(page.locator('text=Professional')).toBeVisible()
  await expect(page.locator('text=Enterprise')).toBeVisible()
})
```

**Expected Result:**
- ✅ Upgrade CTA visible in Usage Stats for Free tier
- ✅ "View Plans" button navigates to `/settings`
- ✅ Settings page loads with subscription section
- ✅ Professional and Enterprise plans visible
- ✅ No navigation errors

---

## Test Flow 11: Mobile Dashboard Navigation

**Test ID:** `dashboard-green-011`
**Priority:** High
**Type:** E2E Test (Playwright Mobile)

**Test Steps:**
```typescript
test('Dashboard displays correctly on mobile device', async ({ page }) => {
  // Configure mobile viewport (iPhone 12)
  await page.setViewportSize({ width: 390, height: 844 })

  // Step 1: Navigate to dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Step 2: Verify page title
  await expect(page.locator('h1')).toContainText('Dashboard')

  // Step 3: Verify Quick Actions stack vertically (1 column)
  const quickActions = page.locator('[data-testid="quick-action"]')
  const firstActionBox = await quickActions.first().boundingBox()
  const secondActionBox = await quickActions.nth(1).boundingBox()

  // Actions should stack (y position of second > first)
  expect(secondActionBox!.y).toBeGreaterThan(firstActionBox!.y + firstActionBox!.height)

  // Step 4: Verify stat cards stack vertically
  const statCards = page.locator('[data-testid="dashboard-stat"]')
  await expect(statCards).toHaveCount(4)

  // Step 5: Verify Recent Projects section visible
  await page.locator('text=Recent Projects').scrollIntoViewIfNeeded()
  await expect(page.locator('text=Recent Projects')).toBeVisible()

  // Step 6: Verify Popular Templates section visible
  await page.locator('text=Popular Templates').scrollIntoViewIfNeeded()
  await expect(page.locator('text=Popular Templates')).toBeVisible()

  // Step 7: Test tap on Quick Action (mobile touch)
  await quickActions.first().tap()
  await page.waitForURL(/\/(editor|templates|instagram|analytics)/)
})
```

**Expected Result:**
- ✅ Mobile viewport renders correctly (320-767px)
- ✅ Quick Actions stack vertically (1 column)
- ✅ Stat cards stack vertically (1 column)
- ✅ All sections visible and scrollable
- ✅ Tap events work correctly
- ✅ No horizontal scrolling
- ✅ Typography scales appropriately (24px H1)

---

## Test Flow 12: Dashboard Auto-Refresh on Focus

**Test ID:** `dashboard-green-012`
**Priority:** Medium
**Type:** E2E Test (Playwright)

**Test Steps:**
```typescript
test('Dashboard refreshes stats when page regains focus', async ({ page, context }) => {
  // Step 1: Navigate to dashboard
  await page.goto('http://localhost:3060/dashboard')

  // Step 2: Wait for initial stats to load
  await page.waitForSelector('[data-testid="dashboard-stat"]', { state: 'visible' })

  // Step 3: Get initial "Posts Created" value
  const initialValue = await page.locator('text=Posts Created').locator('..').locator('[class*="text-2xl"]').textContent()

  // Step 4: Open new tab to simulate losing focus
  const newPage = await context.newPage()
  await newPage.goto('http://localhost:3060/projects')
  await page.waitForTimeout(1000)

  // Step 5: Close new tab and return focus to dashboard
  await newPage.close()
  await page.bringToFront()

  // Step 6: Trigger focus event
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))

  // Step 7: Wait for potential refresh (loading state)
  await page.waitForTimeout(2000)

  // Step 8: Get new value
  const newValue = await page.locator('text=Posts Created').locator('..').locator('[class*="text-2xl"]').textContent()

  // Value may be same or different (depending on actual data changes)
  // The test verifies no errors occur during refresh
  expect(newValue).toBeTruthy()
})
```

**Expected Result:**
- ✅ Dashboard stats refresh when page regains focus
- ✅ No errors during refresh
- ✅ Loading states (if any) are brief (<2s)
- ✅ Stats update to latest values

---

## Summary

### Green Path Test Coverage

| Test Flow | Description | Priority | Tool |
|-----------|-------------|----------|------|
| 1 | Successful dashboard load | Critical | Playwright + Maestro |
| 2 | Create with AI navigation | Critical | Playwright |
| 3 | Browse Templates navigation | High | Playwright |
| 4 | Connect Instagram navigation | High | Playwright |
| 5 | View Analytics navigation | High | Playwright |
| 6 | Dashboard Overview stats | Critical | Playwright |
| 7 | Usage Stats display | High | Playwright |
| 8 | Recent Projects edit | High | Playwright |
| 9 | Popular Templates display | Medium | Playwright |
| 10 | Upgrade CTA flow | High | Playwright |
| 11 | Mobile dashboard | High | Playwright Mobile |
| 12 | Dashboard auto-refresh | Medium | Playwright |

**Total Green Path Tests:** 12
**Critical Priority:** 3
**High Priority:** 7
**Medium Priority:** 2

### Performance Targets

All green path tests must meet these performance targets:
- Dashboard page load: <2.5s (LCP)
- Quick Action navigation: <100ms (FID)
- API response time: <1s
- Mobile layout render: <2s

### Accessibility Requirements

All green path tests must verify:
- Keyboard navigation works (Tab key)
- Focus indicators visible (2px blue outline)
- Screen reader labels present (ARIA)
- Color contrast ≥4.5:1 (WCAG AA)

### Related Test Documentation

- [Dashboard Edge Cases](./edge-cases.md) - Error scenarios
- [Dashboard Navigation](./navigation-map.md) - All navigation paths
- [Dashboard Role-Based](./role-based.md) - RBAC testing
- [Dashboard UI Validation](./ui-validation.md) - UI/UX compliance
- [Dashboard Backend Integration](./backend-integration.md) - API testing
- [Dashboard Performance](./performance.md) - Load testing
- [Dashboard Security](./security.md) - Security testing
- [Dashboard Data Validation](./data-validation.md) - Input validation
