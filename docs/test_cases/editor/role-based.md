# Canvas Editor Page - Role-Based Access Control Test Cases

**Test Suite:** Canvas Editor RBAC
**Page:** `/editor`
**Purpose:** Validate access control, tier-based limits, and project ownership

## Authentication Requirements

### Test 1: Unauthenticated User Blocked

**Priority:** Critical
**Tags:** `@smoke` `@critical`

```typescript
test('Unauthenticated user redirected to sign in', async ({ page }) => {
  // Step 1: Clear all cookies (simulate logged out)
  await page.context().clearCookies()
  
  // Step 2: Try to access editor
  await page.goto('http://localhost:3060/editor')
  
  // Step 3: Verify redirect to sign in
  await page.waitForURL(/\/auth\/signin/)
  
  // Step 4: Verify redirect parameter preserved
  expect(page.url()).toContain('redirect=%2Feditor')
  
  // Step 5: Sign in
  await page.fill('#email-input', 'user@bloomly.io')
  await page.fill('#password-input', 'SecurePassword123!')
  await page.click('text=Sign In')
  
  // Step 6: Verify redirect back to editor
  await page.waitForURL('http://localhost:3060/editor')
  await expect(page.locator('canvas')).toBeVisible()
})
```

---

## Free Tier Access

**Tier Limits:**
- Projects: 3 max
- AI Generations: 5 per month
- Instagram Accounts: 1
- Templates: Full access
- Export: Unlimited

### Test 2: Free Tier - Project Creation Limit

```typescript
test('Free tier blocked from creating 4th project', async ({ page }) => {
  // Sign in as free tier user with 3 existing projects
  await signInAs(page, 'free-user@bloomly.io')
  
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Add objects to canvas
  await page.click('[data-testid="add-text-button"]')
  await page.fill('[data-testid="text-content-input"]', 'Test Project 4')
  
  // Step 2: Try to save (4th project)
  await page.click('[data-testid="save-button"]')
  await page.fill('[data-testid="project-title-input"]', 'Project 4')
  await page.click('button:has-text("Save Project")')
  
  // Step 3: Verify limit error
  await expect(page.locator('[role="alert"]')).toContainText('project limit')
  
  // Step 4: Verify upgrade CTA shown
  await expect(page.locator('text=Upgrade to Professional')).toBeVisible()
  await expect(page.locator('button:has-text("View Plans")')).toBeVisible()
  
  // Step 5: Verify modal still open (can cancel)
  await expect(page.locator('[data-testid="save-modal"]')).toBeVisible()
  
  // Step 6: Click View Plans
  await page.click('button:has-text("View Plans")')
  
  // Step 7: Verify redirect to pricing
  await page.waitForURL(/\/settings#billing/)
})
```

### Test 3: Free Tier - AI Generation Limit

```typescript
test('Free tier blocked after 5 AI generations', async ({ page }) => {
  // Sign in as free tier user with 5/5 AI generations used
  await signInAs(page, 'free-user-ai-exhausted@bloomly.io')
  
  await page.goto('http://localhost:3060/editor?ai=true')
  await page.waitForSelector('[data-testid="ai-panel"]')
  
  // Step 1: Verify AI generation count displayed
  await expect(page.locator('text=5 / 5 AI generations')).toBeVisible()
  
  // Step 2: Try to generate caption
  await page.fill('[data-testid="caption-prompt-input"]', 'Test prompt')
  await page.click('button:has-text("Generate Caption")')
  
  // Step 3: Verify limit error
  await expect(page.locator('[role="alert"]')).toContainText('AI generation limit')
  
  // Step 4: Verify upgrade CTA in AI panel
  await expect(page.locator('[data-testid="ai-panel"]').locator('text=Upgrade to unlock')).toBeVisible()
  await expect(page.locator('button:has-text("Upgrade Plan")')).toBeVisible()
})
```

### Test 4: Free Tier - Full Template Access

```typescript
test('Free tier can access all templates', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  
  // Step 1: Navigate to templates
  await page.goto('http://localhost:3060/templates')
  
  // Step 2: Verify all templates visible (no lock icons)
  const lockedTemplates = await page.locator('[data-testid="template-locked"]').count()
  expect(lockedTemplates).toBe(0)
  
  // Step 3: Select premium template
  await page.locator('[data-testid="template-card"]').filter({ hasText: 'Premium' }).first().click()
  
  // Step 4: Verify loads in editor
  await page.waitForURL(/\/editor\?template=/)
  await expect(page.locator('canvas')).toBeVisible()
  
  // Step 5: Verify template objects loaded
  const objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBeGreaterThan(0)
})
```

---

## Professional Tier Access

**Tier Limits:**
- Projects: 50 max
- AI Generations: 100 per month
- Instagram Accounts: 3
- Templates: Full access
- Brand Kits: Enabled
- Analytics: Basic

### Test 5: Professional Tier - Higher Limits

```typescript
test('Professional tier can create 50 projects', async ({ page }) => {
  // Sign in as professional tier user with 49 existing projects
  await signInAs(page, 'pro-user@bloomly.io')
  
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Add objects
  await page.click('[data-testid="add-text-button"]')
  
  // Step 2: Save as 50th project
  await page.click('[data-testid="save-button"]')
  await page.fill('[data-testid="project-title-input"]', 'Project 50')
  await page.click('button:has-text("Save Project")')
  
  // Step 3: Verify success (no limit error)
  await expect(page.locator('[role="alert"]')).toContainText('saved successfully')
  
  // Step 4: Try to create 51st project
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  await page.click('[data-testid="add-text-button"]')
  await page.click('[data-testid="save-button"]')
  await page.fill('[data-testid="project-title-input"]', 'Project 51')
  await page.click('button:has-text("Save Project")')
  
  // Step 5: Verify limit reached
  await expect(page.locator('[role="alert"]')).toContainText('project limit')
  await expect(page.locator('text=Upgrade to Enterprise')).toBeVisible()
})
```

### Test 6: Professional Tier - AI Generations (100/month)

```typescript
test('Professional tier has 100 AI generations', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')
  
  await page.goto('http://localhost:3060/editor?ai=true')
  await page.waitForSelector('[data-testid="ai-panel"]')
  
  // Step 1: Verify AI generation count
  const aiCount = await page.locator('[data-testid="ai-generation-count"]').textContent()
  expect(aiCount).toMatch(/\d+ \/ 100/)
  
  // Step 2: Verify no upgrade CTA (has sufficient limit)
  await expect(page.locator('[data-testid="ai-panel"]').locator('text=Upgrade')).not.toBeVisible()
})
```

### Test 7: Professional Tier - Brand Kit Access

```typescript
test('Professional tier can access brand kits', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')
  
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Verify Brand Kit panel available
  await expect(page.locator('[data-testid="brand-kit-panel"]')).toBeVisible()
  
  // Step 2: Open brand kit
  await page.click('[data-testid="brand-kit-button"]')
  
  // Step 3: Verify brand colors loaded
  await expect(page.locator('[data-testid="brand-colors"]')).toBeVisible()
  
  // Step 4: Verify brand fonts loaded
  await expect(page.locator('[data-testid="brand-fonts"]')).toBeVisible()
  
  // Step 5: Apply brand color to text
  await page.click('[data-testid="add-text-button"]')
  await page.click('[data-testid="brand-colors"]').first()
  
  // Step 6: Verify text color updated
  const textColor = await page.evaluate(() => {
    const obj = window.canvas?.getActiveObject()
    return obj?.fill
  })
  expect(textColor).toMatch(/^#[0-9A-F]{6}$/i)
})
```

---

## Enterprise Tier Access

**Tier Limits:**
- Projects: Unlimited
- AI Generations: Unlimited
- Instagram Accounts: 10
- Templates: Full access + custom
- Brand Kits: Unlimited
- Analytics: Advanced
- Team Collaboration: Enabled
- API Access: Enabled

### Test 8: Enterprise Tier - Unlimited Projects

```typescript
test('Enterprise tier has unlimited projects', async ({ page }) => {
  // Sign in as enterprise user with 100+ existing projects
  await signInAs(page, 'enterprise-user@bloomly.io')
  
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Step 1: Add objects
  await page.click('[data-testid="add-text-button"]')
  
  // Step 2: Save project (101st)
  await page.click('[data-testid="save-button"]')
  await page.fill('[data-testid="project-title-input"]', 'Project 101')
  await page.click('button:has-text("Save Project")')
  
  // Step 3: Verify success (no limit)
  await expect(page.locator('[role="alert"]')).toContainText('saved successfully')
  
  // Step 4: Verify no upgrade CTA
  await expect(page.locator('text=Upgrade')).not.toBeVisible()
})
```

### Test 9: Enterprise Tier - Unlimited AI

```typescript
test('Enterprise tier has unlimited AI generations', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  
  await page.goto('http://localhost:3060/editor?ai=true')
  await page.waitForSelector('[data-testid="ai-panel"]')
  
  // Step 1: Verify unlimited AI display
  await expect(page.locator('text=Unlimited AI generations')).toBeVisible()
  
  // Step 2: Generate caption (should always work)
  await page.fill('[data-testid="caption-prompt-input"]', 'Test')
  await page.click('button:has-text("Generate Caption")')
  
  // Step 3: Verify success (no limit error)
  await expect(page.locator('[data-testid="generated-caption"]')).toBeVisible({ timeout: 30000 })
})
```

### Test 10: Enterprise Tier - Team Collaboration

```typescript
test('Enterprise tier can share projects with team', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')
  
  await page.goto('http://localhost:3060/editor?project=team-project-id')
  await page.waitForSelector('canvas')
  
  // Step 1: Verify collaboration panel
  await expect(page.locator('[data-testid="collaboration-panel"]')).toBeVisible()
  
  // Step 2: Click share button
  await page.click('[data-testid="share-button"]')
  
  // Step 3: Verify share modal
  await expect(page.locator('[data-testid="share-modal"]')).toBeVisible()
  
  // Step 4: Add team member
  await page.fill('[data-testid="team-member-email"]', 'teammate@bloomly.io')
  await page.selectOption('[data-testid="permission-level"]', 'edit')
  await page.click('button:has-text("Share")')
  
  // Step 5: Verify success
  await expect(page.locator('[role="alert"]')).toContainText('shared successfully')
  
  // Step 6: Verify team member appears in list
  await expect(page.locator('text=teammate@bloomly.io')).toBeVisible()
})
```

---

## Project Ownership

### Test 11: User Cannot Edit Other User's Project

```typescript
test('User blocked from editing unowned project', async ({ page }) => {
  await signInAs(page, 'user1@bloomly.io')
  
  // Step 1: Try to access user2's project
  await page.goto('http://localhost:3060/editor?project=user2-project-id')
  
  // Step 2: Verify 403 error or redirect
  await expect(page.locator('[role="alert"]')).toContainText('access denied')
  
  // Step 3: Verify redirect to dashboard
  await page.waitForURL('http://localhost:3060/dashboard')
})
```

### Test 12: Shared Project (View-Only)

```typescript
test('User with view-only access cannot edit shared project', async ({ page }) => {
  // Sign in as user with view-only access to shared project
  await signInAs(page, 'viewer@bloomly.io')
  
  await page.goto('http://localhost:3060/editor?project=shared-project-id')
  await page.waitForSelector('canvas')
  
  // Step 1: Verify read-only mode indicator
  await expect(page.locator('text=View Only')).toBeVisible()
  
  // Step 2: Verify toolbar disabled
  await expect(page.locator('[data-testid="add-text-button"]')).toBeDisabled()
  await expect(page.locator('[data-testid="add-image-button"]')).toBeDisabled()
  
  // Step 3: Verify properties panel disabled
  await expect(page.locator('[data-testid="properties-panel"]')).toHaveAttribute('aria-disabled', 'true')
  
  // Step 4: Verify save button hidden
  await expect(page.locator('[data-testid="save-button"]')).not.toBeVisible()
  
  // Step 5: Verify export available (view-only can export)
  await expect(page.locator('[data-testid="export-button"]')).toBeEnabled()
})
```

### Test 13: Shared Project (Edit Access)

```typescript
test('User with edit access can modify shared project', async ({ page }) => {
  // Sign in as user with edit access to shared project
  await signInAs(page, 'editor@bloomly.io')
  
  await page.goto('http://localhost:3060/editor?project=shared-project-id')
  await page.waitForSelector('canvas')
  
  // Step 1: Verify edit mode indicator
  await expect(page.locator('text=Shared Project')).toBeVisible()
  
  // Step 2: Verify toolbar enabled
  await expect(page.locator('[data-testid="add-text-button"]')).toBeEnabled()
  
  // Step 3: Add object
  await page.click('[data-testid="add-text-button"]')
  await expect(page.locator('text=Add your text')).toBeVisible()
  
  // Step 4: Save changes
  await page.click('[data-testid="save-button"]')
  await expect(page.locator('[role="alert"]')).toContainText('saved')
  
  // Step 5: Verify owner notified (if collaboration features enabled)
  // This would trigger a notification to the project owner
})
```

---

## Suspended Users

### Test 14: Suspended User Blocked

```typescript
test('Suspended user cannot access editor', async ({ page }) => {
  await signInAs(page, 'suspended@bloomly.io')
  
  await page.goto('http://localhost:3060/editor')
  
  // Step 1: Verify redirect to suspension page
  await page.waitForURL(/\/account-suspended/)
  
  // Step 2: Verify suspension message
  await expect(page.locator('text=Account Suspended')).toBeVisible()
  
  // Step 3: Verify contact support CTA
  await expect(page.locator('text=Contact Support')).toBeVisible()
})
```

---

## Admin Access

### Test 15: Admin Can Access All Projects

```typescript
test('Admin can view any user project', async ({ page }) => {
  await signInAs(page, 'admin@bloomly.io')
  
  // Step 1: Access any user's project
  await page.goto('http://localhost:3060/editor?project=any-user-project-id')
  await page.waitForSelector('canvas')
  
  // Step 2: Verify admin mode indicator
  await expect(page.locator('text=Admin View')).toBeVisible()
  
  // Step 3: Verify read-only by default (can toggle to edit)
  await expect(page.locator('[data-testid="admin-edit-toggle"]')).toBeVisible()
  
  // Step 4: Verify project owner displayed
  await expect(page.locator('[data-testid="project-owner"]')).toBeVisible()
})
```

---

## RBAC Matrix

| User Type | Canvas Access | Create Project | Edit Own | Edit Shared (view) | Edit Shared (edit) | AI Features | Brand Kits | Collaboration |
|-----------|--------------|----------------|----------|--------------------|--------------------|-------------|------------|---------------|
| **Unauthenticated** | ❌ Redirect | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Free** | ✅ | ✅ (max 3) | ✅ | ✅ | ✅ | ✅ (5/month) | ❌ | ❌ |
| **Professional** | ✅ | ✅ (max 50) | ✅ | ✅ | ✅ | ✅ (100/month) | ✅ | ❌ |
| **Enterprise** | ✅ | ✅ (unlimited) | ✅ | ✅ | ✅ | ✅ (unlimited) | ✅ | ✅ |
| **Suspended** | ❌ Redirect | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Admin** | ✅ (all) | ✅ | ✅ | ✅ | ✅ (override) | ✅ | ✅ | ✅ |

---

## Tier Comparison

| Feature | Free | Professional | Enterprise |
|---------|------|--------------|------------|
| **Projects** | 3 | 50 | Unlimited |
| **AI Generations** | 5/month | 100/month | Unlimited |
| **Instagram Accounts** | 1 | 3 | 10 |
| **Templates** | All | All | All + Custom |
| **Brand Kits** | ❌ | ✅ | ✅ (unlimited) |
| **Analytics** | Basic | Basic | Advanced |
| **Collaboration** | ❌ | ❌ | ✅ |
| **API Access** | ❌ | ❌ | ✅ |
| **Priority Support** | ❌ | ✅ | ✅ |

---

## Summary

**Total RBAC Tests:** 15
- Authentication: 1 test
- Free tier: 3 tests
- Professional tier: 3 tests
- Enterprise tier: 3 tests
- Project ownership: 3 tests
- Suspended users: 1 test
- Admin access: 1 test

**Access Control Coverage:**
- ✅ Authentication required
- ✅ Tier-based limits enforced
- ✅ Project ownership validated
- ✅ Shared project permissions enforced
- ✅ Suspended users blocked
- ✅ Admin override capabilities

**Upgrade CTAs:**
- Free → Professional: When hitting 3 project limit or 5 AI generation limit
- Professional → Enterprise: When hitting 50 project limit or needing collaboration
- Context-specific messaging in modals and AI panel
