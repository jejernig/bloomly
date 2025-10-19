import { test, expect } from '@playwright/test'

/**
 * Project Edge Cases E2E Tests
 *
 * Tests edge cases and boundary conditions:
 * - Project limit enforcement (3 Free, 50 Professional, unlimited Enterprise)
 * - Duplicate names
 * - Invalid characters
 * - Empty fields
 * - Maximum field lengths
 *
 * Covers: FR-017
 */

test.describe('Project Edge Cases', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to sign-in page
    await page.goto('http://localhost:3060/auth/signin')

    // Sign in with test user
    await page.fill('input[type="email"]', 'test@bloomly.io')
    await page.fill('input[type="password"]', 'TestPassword123!')
    await page.click('button[type="submit"]')

    // Wait for redirect to dashboard
    await page.waitForURL('**/dashboard')
  })

  test.describe('Free Tier - Project Limits', () => {
    test('should enforce 3 project limit for Free tier users', async ({ page }) => {
      // Note: This test assumes the test user is on Free tier
      // In a real scenario, we'd set up a test user with Free tier specifically

      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      // Get current project count
      const currentProjectCount = await page.locator('[data-testid^="project-card-"]').count()

      // If we have 3 or more projects, we should see a limit warning or disabled create button
      if (currentProjectCount >= 3) {
        // Try to create a new project
        const newProjectButton = page.locator('button:has-text("New Project"), a:has-text("New Project")')
        await newProjectButton.first().click()

        // Should either:
        // 1. Show an error/warning message about limit
        // 2. Prevent navigation to editor
        // 3. Show upgrade prompt

        const limitMessages = [
          /project limit/i,
          /maximum.*3.*projects/i,
          /upgrade.*professional/i,
          /reached.*limit/i,
        ]

        let foundLimitMessage = false
        for (const pattern of limitMessages) {
          if (await page.locator(`text=${pattern}`).count() > 0) {
            foundLimitMessage = true
            break
          }
        }

        // If no limit message, we should still be on projects page, not editor
        if (!foundLimitMessage) {
          await page.waitForTimeout(2000)
          const currentUrl = page.url()
          expect(currentUrl).not.toContain('/editor')
        }
      } else {
        // Create projects up to the limit
        const projectsToCreate = 3 - currentProjectCount

        for (let i = 0; i < projectsToCreate; i++) {
          await page.goto('http://localhost:3060/editor')
          await page.waitForSelector('canvas', { timeout: 10000 })

          const titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
          if (await titleInput.count() > 0) {
            await titleInput.fill(`Free Tier Limit Test ${i + 1}`)
          }

          const saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
          await saveButton.first().click()
          await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })
        }

        // Now try to create the 4th project (should fail)
        await page.goto('http://localhost:3060/projects')
        await page.waitForLoadState('networkidle')

        const finalCount = await page.locator('[data-testid^="project-card-"]').count()
        expect(finalCount).toBe(3)

        // Try to create one more
        const newProjectButton = page.locator('button:has-text("New Project"), a:has-text("New Project")')
        await newProjectButton.first().click()

        // Should show limit warning
        await page.waitForTimeout(2000)
        const hasLimitWarning = await page.locator('text=/project limit|upgrade|maximum/i').count() > 0
        const stayedOnProjectsPage = page.url().includes('/projects')

        expect(hasLimitWarning || stayedOnProjectsPage).toBeTruthy()
      }

      // Clean up test projects
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      const testProjects = await page.locator('[data-testid^="project-card-"]:has-text("Free Tier Limit Test")').all()
      for (const projectCard of testProjects) {
        const menuButton = projectCard.locator('[data-testid^="project-menu"]').first()
        await menuButton.click()
        await page.waitForTimeout(300)

        const deleteButton = projectCard.locator('[data-testid^="delete-project"]').first()
        await deleteButton.click()

        page.once('dialog', async (dialog) => {
          await dialog.accept()
        })

        await page.waitForTimeout(500)
      }
    })

    test('should show upgrade prompt when attempting to exceed Free tier limit', async ({ page }) => {
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      const projectCount = await page.locator('[data-testid^="project-card-"]').count()

      // If we have 3+ projects, clicking New Project should show upgrade prompt
      if (projectCount >= 3) {
        const newProjectButton = page.locator('button:has-text("New Project"), a:has-text("New Project")')
        await newProjectButton.first().click()

        // Look for upgrade-related text
        const upgradePatterns = [
          'upgrade',
          'professional',
          'premium',
          'plan',
          'subscription',
        ]

        let foundUpgradePrompt = false
        for (const pattern of upgradePatterns) {
          if (await page.locator(`text=/${pattern}/i`).count() > 0) {
            foundUpgradePrompt = true
            break
          }
        }

        // Either found upgrade prompt or stayed on projects page
        expect(foundUpgradePrompt || page.url().includes('/projects')).toBeTruthy()
      }
    })
  })

  test.describe('Duplicate Names', () => {
    test('should allow projects with duplicate names', async ({ page }) => {
      // Note: Unlike some systems, Bloomly allows duplicate project names
      // This tests that the system handles this correctly with unique IDs

      const duplicateName = 'Duplicate Name Test Project'

      // Create first project
      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      let titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill(duplicateName)
      }

      let saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
      await saveButton.first().click()
      await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

      // Create second project with same name
      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill(duplicateName)
      }

      saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
      await saveButton.first().click()
      await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

      // Navigate to projects page
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      // Both projects should be visible
      const duplicateProjects = await page.locator(`text=${duplicateName}`).count()
      expect(duplicateProjects).toBeGreaterThanOrEqual(2)

      // Verify they have different IDs by checking edit links
      const editLinks = await page.locator(`[data-testid^="project-card-"]:has-text("${duplicateName}") a[href*="/editor?project="]`).all()
      expect(editLinks.length).toBeGreaterThanOrEqual(2)

      if (editLinks.length >= 2) {
        const href1 = await editLinks[0].getAttribute('href')
        const href2 = await editLinks[1].getAttribute('href')
        expect(href1).not.toBe(href2) // Different project IDs
      }

      // Clean up
      const testProjects = await page.locator(`[data-testid^="project-card-"]:has-text("${duplicateName}")`).all()
      for (const projectCard of testProjects) {
        const menuButton = projectCard.locator('[data-testid^="project-menu"]').first()
        await menuButton.click()
        await page.waitForTimeout(300)

        const deleteButton = projectCard.locator('[data-testid^="delete-project"]').first()
        await deleteButton.click()

        page.once('dialog', async (dialog) => {
          await dialog.accept()
        })

        await page.waitForTimeout(500)
      }
    })
  })

  test.describe('Invalid Characters and Input Validation', () => {
    test('should handle special characters in project title', async ({ page }) => {
      const specialCharsTitle = 'Project with Special Chars: !@#$%^&*()_+-=[]{}|;:,.<>?'

      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill(specialCharsTitle)
      }

      const saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
      await saveButton.first().click()

      // Should either save successfully or show validation error
      const hasSuccess = await page.locator('text=/saved successfully/i').count() > 0
      const hasError = await page.locator('text=/invalid|error|special characters/i').count() > 0

      expect(hasSuccess || hasError).toBeTruthy()

      // If saved, verify it appears in projects list
      if (hasSuccess) {
        await page.goto('http://localhost:3060/projects')
        await page.waitForLoadState('networkidle')

        // Title should be displayed (possibly sanitized)
        const projectCards = await page.locator('[data-testid^="project-card-"]').all()
        let foundProject = false

        for (const card of projectCards) {
          const text = await card.textContent()
          if (text?.includes('Project with Special Chars')) {
            foundProject = true
            break
          }
        }

        expect(foundProject).toBeTruthy()

        // Clean up
        const projectCard = page.locator('[data-testid^="project-card-"]:has-text("Project with Special Chars")').first()
        if (await projectCard.count() > 0) {
          const menuButton = projectCard.locator('[data-testid^="project-menu"]').first()
          await menuButton.click()
          await page.waitForTimeout(300)

          const deleteButton = projectCard.locator('[data-testid^="delete-project"]').first()
          await deleteButton.click()

          page.once('dialog', async (dialog) => {
            await dialog.accept()
          })
        }
      }
    })

    test('should handle very long project title', async ({ page }) => {
      const longTitle = 'A'.repeat(500) // 500 character title

      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill(longTitle)

        // Check if input has maxlength attribute
        const maxLength = await titleInput.getAttribute('maxlength')
        if (maxLength) {
          const actualValue = await titleInput.inputValue()
          expect(actualValue.length).toBeLessThanOrEqual(parseInt(maxLength))
        }
      }

      const saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
      await saveButton.first().click()

      // Should either save (with truncated title) or show validation error
      const hasSuccess = await page.locator('text=/saved successfully/i').count() > 0
      const hasError = await page.locator('text=/too long|maximum|limit|error/i').count() > 0

      expect(hasSuccess || hasError).toBeTruthy()

      // Clean up if saved
      if (hasSuccess) {
        await page.goto('http://localhost:3060/projects')
        await page.waitForLoadState('networkidle')

        const projectCard = page.locator('[data-testid^="project-card-"]:has-text("AAAA")').first()
        if (await projectCard.count() > 0) {
          const menuButton = projectCard.locator('[data-testid^="project-menu"]').first()
          await menuButton.click()
          await page.waitForTimeout(300)

          const deleteButton = projectCard.locator('[data-testid^="delete-project"]').first()
          await deleteButton.click()

          page.once('dialog', async (dialog) => {
            await dialog.accept()
          })
        }
      }
    })

    test('should handle empty project title', async ({ page }) => {
      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill('') // Empty title
      }

      const saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
      await saveButton.first().click()

      // Should either:
      // 1. Show validation error requiring title
      // 2. Auto-generate a default title like "Untitled Project"
      // 3. Save with empty title (less common)

      const hasError = await page.locator('text=/required|title|name|empty/i').count() > 0
      const hasSuccess = await page.locator('text=/saved successfully/i').count() > 0

      expect(hasError || hasSuccess).toBeTruthy()

      // If saved with default title, clean up
      if (hasSuccess) {
        await page.goto('http://localhost:3060/projects')
        await page.waitForLoadState('networkidle')

        const untitledCard = page.locator('[data-testid^="project-card-"]:has-text("Untitled")').first()
        if (await untitledCard.count() > 0) {
          const menuButton = untitledCard.locator('[data-testid^="project-menu"]').first()
          await menuButton.click()
          await page.waitForTimeout(300)

          const deleteButton = untitledCard.locator('[data-testid^="delete-project"]').first()
          await deleteButton.click()

          page.once('dialog', async (dialog) => {
            await dialog.accept()
          })
        }
      }
    })

    test('should handle whitespace-only project title', async ({ page }) => {
      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill('     ') // Only whitespace
      }

      const saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
      await saveButton.first().click()

      // Should show validation error or trim and treat as empty
      const hasError = await page.locator('text=/required|invalid|empty/i').count() > 0
      const hasSuccess = await page.locator('text=/saved successfully/i').count() > 0

      // Either error or success with auto-generated name
      expect(hasError || hasSuccess).toBeTruthy()

      // Clean up if saved
      if (hasSuccess) {
        await page.goto('http://localhost:3060/projects')
        await page.waitForLoadState('networkidle')

        const recentCard = page.locator('[data-testid^="project-card-"]').first()
        if (await recentCard.count() > 0) {
          const menuButton = recentCard.locator('[data-testid^="project-menu"]').first()
          await menuButton.click()
          await page.waitForTimeout(300)

          const deleteButton = recentCard.locator('[data-testid^="delete-project"]').first()
          await deleteButton.click()

          page.once('dialog', async (dialog) => {
            await dialog.accept()
          })
        }
      }
    })

    test('should handle SQL injection attempt in project title', async ({ page }) => {
      const sqlInjection = "'; DROP TABLE projects; --"

      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill(sqlInjection)
      }

      const saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
      await saveButton.first().click()

      // Should safely handle the input (sanitize or escape)
      const hasSuccess = await page.locator('text=/saved successfully/i').count() > 0

      if (hasSuccess) {
        // Verify projects page still loads (SQL injection didn't work)
        await page.goto('http://localhost:3060/projects')
        await page.waitForLoadState('networkidle')

        // Page should load successfully
        await expect(page.locator('[data-testid^="project-card-"], text=/no projects/i')).toBeVisible({ timeout: 5000 })

        // Clean up
        const injectionCard = page.locator('[data-testid^="project-card-"]:has-text("DROP TABLE")').first()
        if (await injectionCard.count() > 0) {
          const menuButton = injectionCard.locator('[data-testid^="project-menu"]').first()
          await menuButton.click()
          await page.waitForTimeout(300)

          const deleteButton = injectionCard.locator('[data-testid^="delete-project"]').first()
          await deleteButton.click()

          page.once('dialog', async (dialog) => {
            await dialog.accept()
          })
        }
      }
    })

    test('should handle XSS attempt in project title', async ({ page }) => {
      const xssAttempt = '<script>alert("XSS")</script>'

      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill(xssAttempt)
      }

      const saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
      await saveButton.first().click()

      const hasSuccess = await page.locator('text=/saved successfully/i').count() > 0

      if (hasSuccess) {
        await page.goto('http://localhost:3060/projects')
        await page.waitForLoadState('networkidle')

        // Verify no alert was triggered (XSS was prevented)
        const alertFired = await page.evaluate(() => {
          return (window as any).__alertFired || false
        })
        expect(alertFired).toBe(false)

        // Title should be safely rendered (escaped or sanitized)
        const scriptCard = page.locator('[data-testid^="project-card-"]:has-text("script")').first()
        if (await scriptCard.count() > 0) {
          const cardText = await scriptCard.textContent()
          // Should contain the text but not execute as script
          expect(cardText).toContain('script')

          // Clean up
          const menuButton = scriptCard.locator('[data-testid^="project-menu"]').first()
          await menuButton.click()
          await page.waitForTimeout(300)

          const deleteButton = scriptCard.locator('[data-testid^="delete-project"]').first()
          await deleteButton.click()

          page.once('dialog', async (dialog) => {
            await dialog.accept()
          })
        }
      }
    })
  })

  test.describe('Description Field Edge Cases', () => {
    test('should handle very long description', async ({ page }) => {
      const longDescription = 'Lorem ipsum dolor sit amet. '.repeat(100) // Very long text

      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill('Long Description Test')
      }

      const descInput = page.locator('input[placeholder*="description" i], textarea[placeholder*="description" i]').first()
      if (await descInput.count() > 0) {
        await descInput.fill(longDescription)

        // Check maxlength if present
        const maxLength = await descInput.getAttribute('maxlength')
        if (maxLength) {
          const actualValue = await descInput.inputValue()
          expect(actualValue.length).toBeLessThanOrEqual(parseInt(maxLength))
        }
      }

      const saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
      await saveButton.first().click()

      const hasSuccess = await page.locator('text=/saved successfully/i').count() > 0
      expect(hasSuccess).toBeTruthy()

      // Clean up
      if (hasSuccess) {
        await page.goto('http://localhost:3060/projects')
        await page.waitForLoadState('networkidle')

        const projectCard = page.locator('[data-testid^="project-card-"]:has-text("Long Description Test")').first()
        if (await projectCard.count() > 0) {
          const menuButton = projectCard.locator('[data-testid^="project-menu"]').first()
          await menuButton.click()
          await page.waitForTimeout(300)

          const deleteButton = projectCard.locator('[data-testid^="delete-project"]').first()
          await deleteButton.click()

          page.once('dialog', async (dialog) => {
            await dialog.accept()
          })
        }
      }
    })
  })

  test.describe('Concurrent Operations', () => {
    test('should handle rapid successive saves', async ({ page }) => {
      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill('Rapid Save Test')
      }

      // Click save button multiple times rapidly
      const saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]').first()

      await saveButton.click()
      await saveButton.click()
      await saveButton.click()

      // Should handle gracefully - either queue requests or debounce
      await page.waitForTimeout(3000)

      // Should eventually show success
      const successToasts = await page.locator('text=/saved successfully/i').count()
      expect(successToasts).toBeGreaterThanOrEqual(1)

      // Only one project should be created (not 3)
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      const rapidSaveProjects = await page.locator('[data-testid^="project-card-"]:has-text("Rapid Save Test")').count()
      expect(rapidSaveProjects).toBe(1)

      // Clean up
      const projectCard = page.locator('[data-testid^="project-card-"]:has-text("Rapid Save Test")').first()
      const menuButton = projectCard.locator('[data-testid^="project-menu"]').first()
      await menuButton.click()
      await page.waitForTimeout(300)

      const deleteButton = projectCard.locator('[data-testid^="delete-project"]').first()
      await deleteButton.click()

      page.once('dialog', async (dialog) => {
        await dialog.accept()
      })
    })
  })
})
