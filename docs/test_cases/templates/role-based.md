# Templates Page - Role-Based Access Control Test Cases

**Test Suite:** Templates Page RBAC
**Page:** `/templates`
**Purpose:** Validate tier-based template access and permissions

## RBAC Matrix

| User Type | View Templates | Use Free Templates | Use Pro Templates | Use Enterprise Templates | Upload Custom |
|-----------|----------------|-------------------|-------------------|--------------------------|---------------|
| Unauthenticated | ❌ Redirect | ❌ | ❌ | ❌ | ❌ |
| Free (0-3 projects) | ✅ | ✅ (10 templates) | ❌ Show upgrade | ❌ Show upgrade | ❌ |
| Professional (0-50) | ✅ | ✅ | ✅ (50 templates total) | ❌ Show upgrade | ❌ |
| Enterprise | ✅ | ✅ | ✅ | ✅ (unlimited) | ✅ |
| Suspended | ❌ Redirect | ❌ | ❌ | ❌ | ❌ |
| Admin | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## Authentication Security

### Test 1: Unauthenticated User Redirect

```typescript
test('Unauthenticated user redirected to sign in', async ({ page }) => {
  await page.context().clearCookies()
  await page.goto('http://localhost:3060/templates')

  await page.waitForURL(/\/auth\/signin/)
  expect(page.url()).toContain('redirect=%2Ftemplates')
})
```

### Test 2: Suspended User Blocked

```typescript
test('Suspended user cannot access templates', async ({ page }) => {
  await signInAs(page, 'suspended@bloomly.io')
  await page.goto('http://localhost:3060/templates')

  await page.waitForURL(/\/account-suspended/)
  await expect(page.locator('text=Account Suspended')).toBeVisible()
})
```

---

## Free Tier Access

### Test 3: Free User Sees Only Free Templates

```typescript
test('Free user sees only free templates', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  // Verify template count (10 free templates)
  const count = await page.locator('[data-testid="template-card"]').count()
  expect(count).toBe(10)

  // Verify no locked badges (all are accessible)
  const lockedBadges = await page.locator('[data-testid="locked-badge"]').count()
  expect(lockedBadges).toBe(0)
})
```

### Test 4: Free User Blocked from Professional Template

```typescript
test('Free user sees upgrade modal for pro template', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  await page.route('**/api/templates*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: [{
          id: '1',
          title: 'Premium Fashion Template',
          category: 'fashion',
          tier_required: 'professional',
          thumbnail_url: 'https://example.com/thumb.jpg'
        }],
        total: 1,
        hasMore: false
      })
    })
  })

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const firstCard = page.locator('[data-testid="template-card"]').first()

  // Verify locked badge visible
  await expect(firstCard.locator('[data-testid="locked-badge"]')).toBeVisible()
  await expect(firstCard.locator('text=Pro')).toBeVisible()

  // Click "Use Template"
  await firstCard.locator('button:has-text("Use Template")').click()

  // Verify upgrade modal
  await expect(page.locator('[data-testid="upgrade-modal"]')).toBeVisible()
  await expect(page.locator('text=Upgrade to Professional')).toBeVisible()
  await expect(page.locator('text=50 premium templates')).toBeVisible()
  await expect(page.locator('text=$29/month')).toBeVisible()
})
```

### Test 5: Free User Can Like Any Template

```typescript
test('Free user can like any template (even locked)', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  await page.route('**/api/templates*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: [{
          id: '1',
          title: 'Pro Template',
          tier_required: 'professional',
          category: 'fashion',
          likes_count: 100
        }],
        total: 1,
        hasMore: false
      })
    })
  })

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const firstCard = page.locator('[data-testid="template-card"]').first()
  
  // Verify can like locked template
  await firstCard.locator('[data-testid="like-button"]').click()
  await page.waitForTimeout(500)

  // Verify like count incremented
  const likeCount = await firstCard.locator('[data-testid="like-count"]').textContent()
  expect(likeCount).toContain('101')
})
```

### Test 6: Free User at Project Limit Blocked from Using Template

```typescript
test('Free user at limit blocked from using free template', async ({ page }) => {
  await signInAs(page, 'free-user-3projects@bloomly.io')

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const firstCard = page.locator('[data-testid="template-card"]').first()
  await firstCard.locator('button:has-text("Use Template")').click()

  // Verify project limit modal
  await expect(page.locator('[data-testid="project-limit-modal"]')).toBeVisible()
  await expect(page.locator('text=Project limit reached')).toBeVisible()
  await expect(page.locator('text=Free tier: 3 projects max')).toBeVisible()

  // Verify upgrade CTA
  await expect(page.locator('button:has-text("Upgrade to Professional")')).toBeVisible()
})
```

---

## Professional Tier Access

### Test 7: Professional User Sees Free + Pro Templates

```typescript
test('Professional user sees 50 templates (free + pro)', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  // Scroll to load more templates
  for (let i = 0; i < 5; i++) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await page.waitForTimeout(1000)
  }

  const count = await page.locator('[data-testid="template-card"]').count()
  expect(count).toBeGreaterThanOrEqual(48) // Should see ~50 templates
})
```

### Test 8: Professional User Can Use Pro Templates

```typescript
test('Professional user can use pro templates', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')

  await page.route('**/api/templates*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: [{
          id: '1',
          title: 'Professional Template',
          category: 'fashion',
          tier_required: 'professional',
          thumbnail_url: 'https://example.com/thumb.jpg'
        }],
        total: 1,
        hasMore: false
      })
    })
  })

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const firstCard = page.locator('[data-testid="template-card"]').first()

  // Verify no locked badge
  await expect(firstCard.locator('[data-testid="locked-badge"]')).not.toBeVisible()

  // Verify Pro badge (but not locked)
  await expect(firstCard.locator('[data-testid="tier-badge"]')).toContainText('Pro')

  // Click "Use Template"
  await firstCard.locator('button:has-text("Use Template")').click()

  // Verify navigated to editor (not upgrade modal)
  await page.waitForURL(/\/editor\?project=/, { timeout: 5000 })
  expect(page.url()).toContain('/editor?project=')
})
```

### Test 9: Professional User Blocked from Enterprise Template

```typescript
test('Professional user sees upgrade modal for enterprise template', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')

  await page.route('**/api/templates*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: [{
          id: '1',
          title: 'Enterprise Template',
          category: 'fashion',
          tier_required: 'enterprise',
          thumbnail_url: 'https://example.com/thumb.jpg'
        }],
        total: 1,
        hasMore: false
      })
    })
  })

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const firstCard = page.locator('[data-testid="template-card"]').first()

  // Verify locked badge
  await expect(firstCard.locator('[data-testid="locked-badge"]')).toBeVisible()
  await expect(firstCard.locator('text=Enterprise')).toBeVisible()

  // Click "Use Template"
  await firstCard.locator('button:has-text("Use Template")').click()

  // Verify upgrade modal
  await expect(page.locator('[data-testid="upgrade-modal"]')).toBeVisible()
  await expect(page.locator('text=Upgrade to Enterprise')).toBeVisible()
  await expect(page.locator('text=$99/month')).toBeVisible()
})
```

### Test 10: Professional User at Project Limit Blocked

```typescript
test('Professional user at 50 projects blocked from using template', async ({ page }) => {
  await signInAs(page, 'pro-user-50projects@bloomly.io')

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  await page.click('[data-testid="template-card"]:first-child button:has-text("Use Template")')

  // Verify project limit modal
  await expect(page.locator('[data-testid="project-limit-modal"]')).toBeVisible()
  await expect(page.locator('text=Project limit reached')).toBeVisible()
  await expect(page.locator('text=Professional tier: 50 projects max')).toBeVisible()

  // Verify upgrade CTA to Enterprise
  await expect(page.locator('button:has-text("Upgrade to Enterprise")')).toBeVisible()
})
```

---

## Enterprise Tier Access

### Test 11: Enterprise User Sees All Templates

```typescript
test('Enterprise user sees all templates (unlimited)', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  // Scroll to load many templates
  for (let i = 0; i < 10; i++) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await page.waitForTimeout(800)
  }

  const count = await page.locator('[data-testid="template-card"]').count()
  expect(count).toBeGreaterThan(100) // Should see 100+ templates
})
```

### Test 12: Enterprise User Can Use All Templates

```typescript
test('Enterprise user can use any template', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')

  await page.route('**/api/templates*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: [
          { id: '1', title: 'Free Template', tier_required: 'free', category: 'fashion' },
          { id: '2', title: 'Pro Template', tier_required: 'professional', category: 'sale' },
          { id: '3', title: 'Enterprise Template', tier_required: 'enterprise', category: 'event' }
        ],
        total: 3,
        hasMore: false
      })
    })
  })

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const cards = page.locator('[data-testid="template-card"]')
  const count = await cards.count()

  // Verify no locked badges
  for (let i = 0; i < count; i++) {
    await expect(cards.nth(i).locator('[data-testid="locked-badge"]')).not.toBeVisible()
  }

  // Use enterprise template
  await cards.nth(2).locator('button:has-text("Use Template")').click()

  // Verify navigated to editor
  await page.waitForURL(/\/editor\?project=/, { timeout: 5000 })
  expect(page.url()).toContain('/editor?project=')
})
```

### Test 13: Enterprise User Can Upload Custom Template

```typescript
test('Enterprise user can upload custom template', async ({ page }) => {
  await signInAs(page, 'enterprise-user@bloomly.io')

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  // Verify "Upload Template" button visible
  await expect(page.locator('button:has-text("Upload Template")')).toBeVisible()

  await page.click('button:has-text("Upload Template")')

  // Verify upload modal opens
  await expect(page.locator('[data-testid="upload-template-modal"]')).toBeVisible()
})
```

---

## Admin Access

### Test 14: Admin Can Access All Templates

```typescript
test('Admin can access all templates and admin features', async ({ page }) => {
  await signInAs(page, 'admin@bloomly.io')

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  // Verify admin panel visible
  await expect(page.locator('[data-testid="admin-panel"]')).toBeVisible()

  // Verify can edit templates
  await expect(page.locator('[data-testid="edit-template-button"]').first()).toBeVisible()

  // Verify can delete templates
  await expect(page.locator('[data-testid="delete-template-button"]').first()).toBeVisible()

  // Verify can feature/unfeature templates
  await expect(page.locator('[data-testid="feature-toggle"]').first()).toBeVisible()
})
```

---

## Summary

**Total RBAC Tests:** 14
- Authentication: 2 tests (Unauthenticated redirect, Suspended blocked)
- Free Tier: 4 tests (10 templates, Pro upgrade modal, Can like, Project limit)
- Professional Tier: 4 tests (50 templates, Can use Pro, Enterprise upgrade modal, Project limit)
- Enterprise Tier: 3 tests (Unlimited templates, Can use all, Upload custom)
- Admin Access: 1 test (Admin features)

**Tier Access Matrix:**
- ✅ Free: 10 templates only, upgrade prompts for Pro/Enterprise
- ✅ Professional: 50 templates (free + pro), upgrade prompt for Enterprise
- ✅ Enterprise: Unlimited templates, custom upload capability
- ✅ Admin: Full access + management features
- ✅ Project limits enforced at template usage
- ✅ Authentication required for all access
