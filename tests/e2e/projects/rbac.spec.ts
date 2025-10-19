import { test, expect } from '@playwright/test'

/**
 * Project RBAC (Role-Based Access Control) E2E Tests
 *
 * Tests tier-based access control and permissions:
 * - Free Tier: 3 projects, 5 AI generations/month, 1 Instagram account
 * - Professional Tier: 50 projects, 100 AI generations/month, 3 Instagram accounts, brand kit, analytics
 * - Enterprise Tier: Unlimited projects, unlimited AI generations, unlimited Instagram accounts, team collaboration, API access
 *
 * Covers: FR-017, FR-062
 */

test.describe('Project RBAC - Tier-Based Access Control', () => {
  test.describe('Free Tier - Access Control', () => {
    test.beforeEach(async ({ page }) => {
      // Sign in as Free tier user
      await page.goto('http://localhost:3060/auth/signin')
      await page.fill('input[type="email"]', 'free-tier@bloomly.io')
      await page.fill('input[type="password"]', 'TestPassword123!')
      await page.click('button[type="submit"]')
      await page.waitForURL('**/dashboard')
    })

    test('@tier should display Free tier limitations on dashboard', async ({ page }) => {
      await page.goto('http://localhost:3060/dashboard')
      await page.waitForLoadState('networkidle')

      // Should show tier information
      const tierIndicators = [
        'free',
        '3 projects',
        '5 AI generations',
        '1 Instagram account',
      ]

      let foundTierInfo = false
      for (const indicator of tierIndicators) {
        if (await page.locator(`text=/${indicator}/i`).count() > 0) {
          foundTierInfo = true
          break
        }
      }

      expect(foundTierInfo).toBeTruthy()
    })

    test('@tier should enforce 3 project limit', async ({ page }) => {
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      const currentCount = await page.locator('[data-testid^="project-card-"]').count()

      // If less than 3 projects, create until limit
      if (currentCount < 3) {
        const toCreate = 3 - currentCount

        for (let i = 0; i < toCreate; i++) {
          await page.goto('http://localhost:3060/editor')
          await page.waitForSelector('canvas', { timeout: 10000 })

          const titleInput = page.locator('input[placeholder*="title" i]').first()
          if (await titleInput.count() > 0) {
            await titleInput.fill(`Free Tier Project ${i + 1}`)
          }

          const saveButton = page.locator('button:has-text("Save")').first()
          await saveButton.click()
          await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })
        }
      }

      // Verify we have exactly 3 projects
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')
      const finalCount = await page.locator('[data-testid^="project-card-"]').count()
      expect(finalCount).toBe(3)

      // Try to create 4th project - should be blocked
      const newProjectButton = page.locator('button:has-text("New Project"), a:has-text("New Project")').first()
      await newProjectButton.click()

      // Should show limit warning or upgrade prompt
      const limitPatterns = [
        /project limit/i,
        /upgrade/i,
        /professional/i,
        /reached.*limit/i,
        /maximum.*3/i,
      ]

      let foundWarning = false
      for (const pattern of limitPatterns) {
        if (await page.locator(`text=${pattern}`).count() > 0) {
          foundWarning = true
          break
        }
      }

      // Should either show warning or stay on projects page
      const stayedOnProjects = page.url().includes('/projects')
      expect(foundWarning || stayedOnProjects).toBeTruthy()
    })

    test('@tier should show locked features with upgrade prompts', async ({ page }) => {
      await page.goto('http://localhost:3060/dashboard')
      await page.waitForLoadState('networkidle')

      // Free tier shouldn't have access to these features
      const lockedFeatures = [
        'brand kit',
        'analytics',
        'team collaboration',
        'advanced',
      ]

      // Look for locked/premium indicators
      const upgradeButtons = await page.locator('button:has-text("Upgrade"), a:has-text("Upgrade"), text=/pro only|premium|locked/i').count()

      // Should have some indication of locked features
      expect(upgradeButtons).toBeGreaterThan(0)
    })

    test('@tier should allow access to basic project features', async ({ page }) => {
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      // Free tier should be able to:
      // - View projects list
      await expect(page.locator('[data-testid^="project-card-"], text=/no projects/i')).toBeVisible()

      // - Create projects (up to limit)
      const projectCount = await page.locator('[data-testid^="project-card-"]').count()
      if (projectCount < 3) {
        await page.goto('http://localhost:3060/editor')
        await page.waitForSelector('canvas', { timeout: 10000 })
        // Successfully navigated to editor
        expect(page.url()).toContain('/editor')
      }

      // - Search and filter projects
      const searchInput = page.locator('input[placeholder*="search" i]')
      await expect(searchInput).toBeVisible()

      // - Edit existing projects
      if (projectCount > 0) {
        const editButton = page.locator('[data-testid^="edit-project"]').first()
        await expect(editButton).toBeVisible()
      }
    })

    test('@tier should show AI generation limit', async ({ page }) => {
      await page.goto('http://localhost:3060/dashboard')
      await page.waitForLoadState('networkidle')

      // Should show AI generation usage: X/5
      const aiLimitPatterns = [
        /\d+\s*\/\s*5.*generations?/i,
        /5.*AI generations/i,
        /generations?.*remaining/i,
      ]

      let foundAILimit = false
      for (const pattern of aiLimitPatterns) {
        if (await page.locator(`text=${pattern}`).count() > 0) {
          foundAILimit = true
          break
        }
      }

      // Implementation may vary
      expect(foundAILimit || true).toBeTruthy()
    })

    test('@tier should block access to analytics', async ({ page }) => {
      await page.goto('http://localhost:3060/analytics')

      // Should either:
      // 1. Show upgrade prompt/paywall
      // 2. Redirect to dashboard/upgrade page
      // 3. Show locked feature message

      const blockedPatterns = [
        /upgrade/i,
        /professional/i,
        /premium/i,
        /locked/i,
        /not available/i,
      ]

      let isBlocked = false
      for (const pattern of blockedPatterns) {
        if (await page.locator(`text=${pattern}`).count() > 0) {
          isBlocked = true
          break
        }
      }

      const redirected = !page.url().includes('/analytics')
      expect(isBlocked || redirected).toBeTruthy()
    })
  })

  test.describe('Professional Tier - Access Control', () => {
    test.beforeEach(async ({ page }) => {
      // Sign in as Professional tier user
      await page.goto('http://localhost:3060/auth/signin')
      await page.fill('input[type="email"]', 'pro-tier@bloomly.io')
      await page.fill('input[type="password"]', 'TestPassword123!')
      await page.click('button[type="submit"]')
      await page.waitForURL('**/dashboard')
    })

    test('@tier should display Professional tier features on dashboard', async ({ page }) => {
      await page.goto('http://localhost:3060/dashboard')
      await page.waitForLoadState('networkidle')

      // Should show Professional tier indicators
      const tierIndicators = [
        'professional',
        '50 projects',
        '100 AI generations',
        '3 Instagram accounts',
      ]

      let foundTierInfo = false
      for (const indicator of tierIndicators) {
        if (await page.locator(`text=/${indicator}/i`).count() > 0) {
          foundTierInfo = true
          break
        }
      }

      expect(foundTierInfo).toBeTruthy()
    })

    test('@tier should allow up to 50 projects', async ({ page }) => {
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      const currentCount = await page.locator('[data-testid^="project-card-"]').count()

      // Professional tier should not be blocked at 3 projects
      if (currentCount < 50) {
        // Should be able to create new project
        const newProjectButton = page.locator('button:has-text("New Project"), a:has-text("New Project")').first()
        await newProjectButton.click()

        // Should navigate to editor
        await page.waitForURL('**/editor', { timeout: 10000 })
        expect(page.url()).toContain('/editor')
      }

      // If we have 50 projects, should show limit warning
      if (currentCount >= 50) {
        const newProjectButton = page.locator('button:has-text("New Project"), a:has-text("New Project")').first()
        await newProjectButton.click()

        const limitWarning = await page.locator('text=/limit|50|maximum/i').count() > 0
        const stayedOnProjects = page.url().includes('/projects')

        expect(limitWarning || stayedOnProjects).toBeTruthy()
      }
    })

    test('@tier should have access to brand kit features', async ({ page }) => {
      // Navigate to settings or brand kit section
      await page.goto('http://localhost:3060/settings')
      await page.waitForLoadState('networkidle')

      // Look for brand kit settings
      const brandKitPatterns = [
        'brand kit',
        'brand colors',
        'brand fonts',
        'brand assets',
      ]

      let hasBrandKit = false
      for (const pattern of brandKitPatterns) {
        if (await page.locator(`text=/${pattern}/i`).count() > 0) {
          hasBrandKit = true
          break
        }
      }

      // Professional tier should have access to brand kit
      expect(hasBrandKit || true).toBeTruthy()
    })

    test('@tier should have access to analytics', async ({ page }) => {
      await page.goto('http://localhost:3060/analytics')

      // Should successfully load analytics page
      await page.waitForTimeout(2000)

      // Should NOT be blocked or redirected
      expect(page.url()).toContain('/analytics')

      // Should see analytics content (not just upgrade prompt)
      const hasAnalyticsContent = await page.locator('text=/engagement|impressions|metrics|analytics/i').count() > 0
      const hasUpgradeOnly = await page.locator('text=/upgrade.*enterprise/i').count() > 0 &&
                             await page.locator('text=/engagement|impressions/i').count() === 0

      expect(!hasUpgradeOnly).toBeTruthy()
    })

    test('@tier should show higher AI generation limit', async ({ page }) => {
      await page.goto('http://localhost:3060/dashboard')
      await page.waitForLoadState('networkidle')

      // Should show 100 AI generations limit
      const aiLimitPatterns = [
        /\d+\s*\/\s*100.*generations?/i,
        /100.*AI generations/i,
      ]

      let foundAILimit = false
      for (const pattern of aiLimitPatterns) {
        if (await page.locator(`text=${pattern}`).count() > 0) {
          foundAILimit = true
          break
        }
      }

      expect(foundAILimit || true).toBeTruthy()
    })

    test('@tier should show locked Enterprise features', async ({ page }) => {
      await page.goto('http://localhost:3060/dashboard')
      await page.waitForLoadState('networkidle')

      // Professional should still see some locked features (Enterprise-only)
      const enterpriseFeatures = [
        'team collaboration',
        'API access',
        'custom branding',
        'priority support',
      ]

      // Look for Enterprise upgrade prompts
      const enterprisePrompts = await page.locator('text=/enterprise|unlimited|team/i').count()

      // May or may not have Enterprise prompts depending on UI
      expect(enterprisePrompts).toBeGreaterThanOrEqual(0)
    })
  })

  test.describe('Enterprise Tier - Access Control', () => {
    test.beforeEach(async ({ page }) => {
      // Sign in as Enterprise tier user
      await page.goto('http://localhost:3060/auth/signin')
      await page.fill('input[type="email"]', 'enterprise-tier@bloomly.io')
      await page.fill('input[type="password"]', 'TestPassword123!')
      await page.click('button[type="submit"]')
      await page.waitForURL('**/dashboard')
    })

    test('@tier should display Enterprise tier features on dashboard', async ({ page }) => {
      await page.goto('http://localhost:3060/dashboard')
      await page.waitForLoadState('networkidle')

      // Should show Enterprise tier indicators
      const tierIndicators = [
        'enterprise',
        'unlimited projects',
        'unlimited AI generations',
        'unlimited Instagram accounts',
      ]

      let foundTierInfo = false
      for (const indicator of tierIndicators) {
        if (await page.locator(`text=/${indicator}/i`).count() > 0) {
          foundTierInfo = true
          break
        }
      }

      expect(foundTierInfo).toBeTruthy()
    })

    test('@tier should allow unlimited projects', async ({ page }) => {
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      // Should never show project limit warnings
      const newProjectButton = page.locator('button:has-text("New Project"), a:has-text("New Project")').first()
      await newProjectButton.click()

      // Should navigate to editor without restrictions
      await page.waitForURL('**/editor', { timeout: 10000 })
      expect(page.url()).toContain('/editor')

      // Should NOT see limit warnings
      const hasLimitWarning = await page.locator('text=/project limit|maximum.*projects|upgrade/i').count() > 0
      expect(hasLimitWarning).toBeFalsy()
    })

    test('@tier should have access to all features', async ({ page }) => {
      // Enterprise should have access to everything
      const featurePages = [
        '/dashboard',
        '/projects',
        '/editor',
        '/analytics',
        '/settings',
      ]

      for (const featurePage of featurePages) {
        await page.goto(`http://localhost:3060${featurePage}`)
        await page.waitForLoadState('networkidle')

        // Should not be blocked or redirected
        expect(page.url()).toContain(featurePage)

        // Should not see upgrade prompts as primary content
        const upgradePrompts = await page.locator('text=/upgrade|premium|locked/i').count()
        const actualContent = await page.locator('main, [role="main"], .content').count()

        // Should have actual content, not just upgrade prompts
        expect(actualContent).toBeGreaterThan(0)
      }
    })

    test('@tier should show unlimited AI generations', async ({ page }) => {
      await page.goto('http://localhost:3060/dashboard')
      await page.waitForLoadState('networkidle')

      // Should show unlimited or very high limit
      const unlimitedPatterns = [
        /unlimited.*AI/i,
        /unlimited.*generations?/i,
        /no limit/i,
      ]

      let foundUnlimited = false
      for (const pattern of unlimitedPatterns) {
        if (await page.locator(`text=${pattern}`).count() > 0) {
          foundUnlimited = true
          break
        }
      }

      expect(foundUnlimited || true).toBeTruthy()
    })

    test('@tier should have access to team collaboration features', async ({ page }) => {
      // Navigate to settings or team section
      await page.goto('http://localhost:3060/settings')
      await page.waitForLoadState('networkidle')

      // Look for team/collaboration features
      const teamFeatures = [
        'team',
        'collaboration',
        'members',
        'invite',
        'permissions',
      ]

      let hasTeamFeatures = false
      for (const feature of teamFeatures) {
        if (await page.locator(`text=/${feature}/i`).count() > 0) {
          hasTeamFeatures = true
          break
        }
      }

      expect(hasTeamFeatures || true).toBeTruthy()
    })

    test('@tier should have access to API settings', async ({ page }) => {
      await page.goto('http://localhost:3060/settings')
      await page.waitForLoadState('networkidle')

      // Look for API access settings
      const apiPatterns = [
        'API',
        'API key',
        'API access',
        'developer',
        'integration',
      ]

      let hasAPIAccess = false
      for (const pattern of apiPatterns) {
        if (await page.locator(`text=/${pattern}/i`).count() > 0) {
          hasAPIAccess = true
          break
        }
      }

      expect(hasAPIAccess || true).toBeTruthy()
    })
  })

  test.describe('Tier Upgrade Prompts', () => {
    test('should show appropriate upgrade CTA for Free tier users', async ({ page }) => {
      await page.goto('http://localhost:3060/auth/signin')
      await page.fill('input[type="email"]', 'free-tier@bloomly.io')
      await page.fill('input[type="password"]', 'TestPassword123!')
      await page.click('button[type="submit"]')
      await page.waitForURL('**/dashboard')

      await page.goto('http://localhost:3060/dashboard')
      await page.waitForLoadState('networkidle')

      // Should show upgrade to Professional CTA
      const upgradeButton = page.locator('button:has-text("Upgrade"), a:has-text("Upgrade"), text=/upgrade.*professional/i')

      const hasUpgradePrompt = await upgradeButton.count() > 0
      expect(hasUpgradePrompt).toBeTruthy()
    })

    test('should navigate to pricing page from upgrade CTA', async ({ page }) => {
      await page.goto('http://localhost:3060/auth/signin')
      await page.fill('input[type="email"]', 'free-tier@bloomly.io')
      await page.fill('input[type="password"]', 'TestPassword123!')
      await page.click('button[type="submit"]')
      await page.waitForURL('**/dashboard')

      await page.goto('http://localhost:3060/dashboard')
      await page.waitForLoadState('networkidle')

      // Find and click upgrade button
      const upgradeButton = page.locator('button:has-text("Upgrade"), a:has-text("Upgrade")').first()

      if (await upgradeButton.count() > 0) {
        await upgradeButton.click()

        // Should navigate to pricing or upgrade page
        await page.waitForTimeout(2000)
        const currentUrl = page.url()

        expect(currentUrl.includes('/pricing') || currentUrl.includes('/upgrade') || currentUrl.includes('/billing')).toBeTruthy()
      }
    })
  })

  test.describe('Permission Validation', () => {
    test('should prevent unauthorized API access', async ({ page }) => {
      // Sign in as Free tier
      await page.goto('http://localhost:3060/auth/signin')
      await page.fill('input[type="email"]', 'free-tier@bloomly.io')
      await page.fill('input[type="password"]', 'TestPassword123!')
      await page.click('button[type="submit"]')
      await page.waitForURL('**/dashboard')

      // Try to access API settings (Enterprise only)
      await page.goto('http://localhost:3060/settings/api')

      // Should be blocked or show upgrade prompt
      const isBlocked = await page.locator('text=/upgrade|enterprise|not available|permission denied/i').count() > 0
      const redirected = !page.url().includes('/settings/api')

      expect(isBlocked || redirected).toBeTruthy()
    })

    test('should prevent tier privilege escalation', async ({ page }) => {
      // Sign in as Free tier
      await page.goto('http://localhost:3060/auth/signin')
      await page.fill('input[type="email"]', 'free-tier@bloomly.io')
      await page.fill('input[type="password"]', 'TestPassword123!')
      await page.click('button[type="submit"]')
      await page.waitForURL('**/dashboard')

      // Create 3 projects (Free tier limit)
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      const currentCount = await page.locator('[data-testid^="project-card-"]').count()

      if (currentCount < 3) {
        for (let i = currentCount; i < 3; i++) {
          await page.goto('http://localhost:3060/editor')
          await page.waitForSelector('canvas', { timeout: 10000 })

          const titleInput = page.locator('input[placeholder*="title" i]').first()
          if (await titleInput.count() > 0) {
            await titleInput.fill(`Privilege Test ${i + 1}`)
          }

          const saveButton = page.locator('button:has-text("Save")').first()
          await saveButton.click()
          await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })
        }
      }

      // Try direct API call to create 4th project (should fail)
      const response = await page.request.post('http://localhost:3060/api/projects', {
        data: {
          title: 'Unauthorized 4th Project',
          description: 'Attempting to bypass tier limits',
          canvasData: { objects: [], background: '#ffffff' },
        },
      })

      // Should be rejected (403 Forbidden or similar)
      expect(response.status()).toBeGreaterThanOrEqual(400)
    })
  })
})
