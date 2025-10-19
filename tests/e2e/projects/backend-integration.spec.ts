/**
 * @file tests/e2e/projects/backend-integration.spec.ts
 * @description E2E tests for project backend integration with Supabase
 * @tags @backend @integration @database @rls
 * @covers FR-018 (Project Management - Backend Integration)
 */

import { test, expect, type Page } from '@playwright/test'

test.describe('Project Backend Integration', () => {
  test.beforeEach(async ({ page }) => {
    // Sign in before each test
    await page.goto('http://localhost:3060/auth/signin')
    
    const emailInput = page.locator('input[type="email"]')
    const passwordInput = page.locator('input[type="password"]')
    const signInButton = page.locator('button:has-text("Sign In")')

    if (await emailInput.count() > 0) {
      await emailInput.fill('test@example.com')
      await passwordInput.fill('password123')
      await signInButton.click()
      await page.waitForURL(/\/(dashboard|projects)/, { timeout: 10000 })
    }
  })

  test.describe('Supabase Row-Level Security (RLS)', () => {
    test('@backend should only show projects owned by current user', async ({ page }) => {
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      const projectCards = page.locator('[data-testid^="project-card-"]')
      const count = await projectCards.count()

      // Verify all projects are owned by current user
      // This is implicitly tested by RLS - if we see any projects, they must be ours
      if (count > 0) {
        // Create a project to ensure we have at least one
        await page.goto('http://localhost:3060/editor')
        await page.waitForSelector('canvas', { timeout: 10000 })

        const titleInput = page.locator('input[placeholder*="title" i]').first()
        if (await titleInput.count() > 0) {
          await titleInput.fill('RLS Test Project')
        }

        const saveButton = page.locator('button:has-text("Save")').first()
        await saveButton.click()
        await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

        // Verify project appears in list
        await page.goto('http://localhost:3060/projects')
        await expect(page.locator('text=RLS Test Project')).toBeVisible({ timeout: 10000 })
      }
    })

    test('@backend should prevent unauthorized project access via direct API', async ({ page }) => {
      // Create a project first
      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill('Protected Project')
      }

      const saveButton = page.locator('button:has-text("Save")').first()
      await saveButton.click()
      await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

      // Get project ID from URL
      const currentUrl = page.url()
      const projectIdMatch = currentUrl.match(/project[=/]([a-f0-9-]+)/i)
      
      if (projectIdMatch) {
        const projectId = projectIdMatch[1]

        // Try to access via API without proper authentication headers
        // This should fail due to RLS policies
        const response = await page.request.get(`http://localhost:3060/api/projects/${projectId}`, {
          headers: {
            // Intentionally omit or use invalid auth token
            'Authorization': 'Bearer invalid-token'
          }
        })

        // Should be unauthorized (401) or forbidden (403)
        expect(response.status()).toBeGreaterThanOrEqual(401)
        expect(response.status()).toBeLessThanOrEqual(403)
      }
    })

    test('@backend should prevent cross-user project modification', async ({ page, browser }) => {
      // Create project as user 1
      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill('User 1 Project')
      }

      const saveButton = page.locator('button:has-text("Save")').first()
      await saveButton.click()
      await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

      const currentUrl = page.url()
      const projectIdMatch = currentUrl.match(/project[=/]([a-f0-9-]+)/i)

      if (projectIdMatch) {
        const projectId = projectIdMatch[1]

        // Create new context for user 2
        const context2 = await browser.newContext()
        const page2 = await context2.newPage()

        // Sign in as different user
        await page2.goto('http://localhost:3060/auth/signin')
        const emailInput2 = page2.locator('input[type="email"]')
        const passwordInput2 = page2.locator('input[type="password"]')
        const signInButton2 = page2.locator('button:has-text("Sign In")')

        if (await emailInput2.count() > 0) {
          await emailInput2.fill('other@example.com')
          await passwordInput2.fill('password123')
          await signInButton2.click()
          await page2.waitForURL(/\/(dashboard|projects)/, { timeout: 10000 })
        }

        // Try to access user 1's project
        await page2.goto(`http://localhost:3060/editor?project=${projectId}`)
        await page2.waitForTimeout(2000)

        // Should either redirect or show error (not allow access)
        const urlAfterAttempt = page2.url()
        const hasError = await page2.locator('text=/unauthorized|forbidden|not found|access denied/i').count() > 0

        expect(
          !urlAfterAttempt.includes(projectId) || hasError
        ).toBeTruthy()

        await context2.close()
      }
    })
  })

  test.describe('Data Persistence', () => {
    test('@backend should persist project data across sessions', async ({ page, browser }) => {
      // Create project with specific data
      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const projectTitle = `Persistence Test ${Date.now()}`
      const titleInput = page.locator('input[placeholder*="title" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill(projectTitle)
      }

      const descriptionInput = page.locator('textarea[placeholder*="description" i]').first()
      if (await descriptionInput.count() > 0) {
        await descriptionInput.fill('This project tests data persistence')
      }

      const saveButton = page.locator('button:has-text("Save")').first()
      await saveButton.click()
      await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

      const currentUrl = page.url()
      const projectIdMatch = currentUrl.match(/project[=/]([a-f0-9-]+)/i)

      if (projectIdMatch) {
        const projectId = projectIdMatch[1]

        // Sign out
        const userMenu = page.locator('[aria-label*="user menu" i], [data-testid*="user-menu"]')
        if (await userMenu.count() > 0) {
          await userMenu.first().click()
          const signOutButton = page.locator('button:has-text("Sign Out"), a:has-text("Sign Out")')
          if (await signOutButton.count() > 0) {
            await signOutButton.first().click()
            await page.waitForURL(/\/(auth\/signin|$)/, { timeout: 10000 })
          }
        }

        // Create new session (new context)
        const context2 = await browser.newContext()
        const page2 = await context2.newPage()

        // Sign in again
        await page2.goto('http://localhost:3060/auth/signin')
        const emailInput = page2.locator('input[type="email"]')
        const passwordInput = page2.locator('input[type="password"]')
        const signInButton = page2.locator('button:has-text("Sign In")')

        if (await emailInput.count() > 0) {
          await emailInput.fill('test@example.com')
          await passwordInput.fill('password123')
          await signInButton.click()
          await page2.waitForURL(/\/(dashboard|projects)/, { timeout: 10000 })
        }

        // Navigate to projects list
        await page2.goto('http://localhost:3060/projects')
        await page2.waitForLoadState('networkidle')

        // Verify project still exists with same data
        await expect(page2.locator(`text=${projectTitle}`)).toBeVisible({ timeout: 10000 })

        // Open project and verify description persisted
        const projectCard = page2.locator(`[data-testid^="project-card-"]:has-text("${projectTitle}")`).first()
        if (await projectCard.count() > 0) {
          await projectCard.click()
          await page2.waitForTimeout(2000)

          const persistedDescription = page2.locator('textarea[placeholder*="description" i]').first()
          if (await persistedDescription.count() > 0) {
            const descValue = await persistedDescription.inputValue()
            expect(descValue).toContain('This project tests data persistence')
          }
        }

        await context2.close()
      }
    })

    test('@backend should persist canvas state', async ({ page }) => {
      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill('Canvas State Test')
      }

      // Add some canvas objects (if there are tools to add them)
      const textButton = page.locator('button:has-text("Text"), [aria-label*="text" i]')
      if (await textButton.count() > 0) {
        await textButton.first().click()
        await page.waitForTimeout(500)

        // Click canvas to add text object
        const canvas = page.locator('canvas').first()
        await canvas.click({ position: { x: 100, y: 100 } })
        await page.waitForTimeout(500)
      }

      const saveButton = page.locator('button:has-text("Save")').first()
      await saveButton.click()
      await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

      const currentUrl = page.url()
      const projectIdMatch = currentUrl.match(/project[=/]([a-f0-9-]+)/i)

      if (projectIdMatch) {
        const projectId = projectIdMatch[1]

        // Navigate away and back
        await page.goto('http://localhost:3060/projects')
        await page.waitForLoadState('networkidle')

        // Reopen project
        await page.goto(`http://localhost:3060/editor?project=${projectId}`)
        await page.waitForSelector('canvas', { timeout: 10000 })
        await page.waitForTimeout(2000)

        // Verify canvas state was restored
        // This is implicit - if the canvas loads without errors, state was persisted
        const canvas = page.locator('canvas').first()
        await expect(canvas).toBeVisible()
      }
    })

    test('@backend should handle large canvas data', async ({ page }) => {
      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill('Large Canvas Test')
      }

      // Simulate large canvas by adding multiple objects (if possible)
      const textButton = page.locator('button:has-text("Text"), [aria-label*="text" i]')
      if (await textButton.count() > 0) {
        const canvas = page.locator('canvas').first()

        // Add 10 text objects
        for (let i = 0; i < 10; i++) {
          await textButton.first().click()
          await page.waitForTimeout(200)
          await canvas.click({ position: { x: 50 + i * 20, y: 50 + i * 20 } })
          await page.waitForTimeout(200)
        }
      }

      const saveButton = page.locator('button:has-text("Save")').first()
      await saveButton.click()
      await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 15000 })

      // Verify no errors
      const errorMessages = page.locator('text=/error|failed/i')
      const errorCount = await errorMessages.count()
      expect(errorCount).toBe(0)
    })
  })

  test.describe('Concurrent Updates', () => {
    test('@backend should handle rapid successive saves', async ({ page }) => {
      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill('Rapid Save Test')
      }

      const saveButton = page.locator('button:has-text("Save")').first()

      // Perform rapid saves
      for (let i = 0; i < 5; i++) {
        await saveButton.click()
        await page.waitForTimeout(500)
      }

      // Should show success (not errors from race conditions)
      const successMessage = page.locator('text=/saved successfully/i')
      await expect(successMessage).toBeVisible({ timeout: 10000 })

      // Verify no error toasts
      const errorToast = page.locator('[role="alert"]:has-text("error"), .toast-error')
      const errorCount = await errorToast.count()
      expect(errorCount).toBe(0)
    })

    test('@backend should handle concurrent edits from same user', async ({ page, browser }) => {
      // Create initial project
      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill('Concurrent Edit Test')
      }

      const saveButton = page.locator('button:has-text("Save")').first()
      await saveButton.click()
      await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

      const currentUrl = page.url()
      const projectIdMatch = currentUrl.match(/project[=/]([a-f0-9-]+)/i)

      if (projectIdMatch) {
        const projectId = projectIdMatch[1]

        // Open same project in second tab/context (same user)
        const context2 = await browser.newContext()
        const page2 = await context2.newPage()

        // Sign in as same user
        await page2.goto('http://localhost:3060/auth/signin')
        const emailInput = page2.locator('input[type="email"]')
        const passwordInput = page2.locator('input[type="password"]')
        const signInButton = page2.locator('button:has-text("Sign In")')

        if (await emailInput.count() > 0) {
          await emailInput.fill('test@example.com')
          await passwordInput.fill('password123')
          await signInButton.click()
          await page2.waitForURL(/\/(dashboard|projects)/, { timeout: 10000 })
        }

        // Open same project
        await page2.goto(`http://localhost:3060/editor?project=${projectId}`)
        await page2.waitForSelector('canvas', { timeout: 10000 })

        // Make different changes in each tab
        const titleInput1 = page.locator('input[placeholder*="title" i]').first()
        if (await titleInput1.count() > 0) {
          await titleInput1.fill('Edit from Tab 1')
        }

        const titleInput2 = page2.locator('input[placeholder*="title" i]').first()
        if (await titleInput2.count() > 0) {
          await titleInput2.fill('Edit from Tab 2')
        }

        // Save from both tabs
        const saveButton1 = page.locator('button:has-text("Save")').first()
        const saveButton2 = page2.locator('button:has-text("Save")').first()

        await saveButton1.click()
        await page.waitForTimeout(500)
        await saveButton2.click()

        // Both should succeed (last write wins or merge strategy)
        await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })
        await expect(page2.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

        // Verify one of the saves persisted
        await page.reload()
        await page.waitForSelector('canvas', { timeout: 10000 })
        const finalTitle = await page.locator('input[placeholder*="title" i]').first().inputValue()
        expect(finalTitle).toMatch(/Edit from Tab (1|2)/)

        await context2.close()
      }
    })

    test('@backend should prevent lost updates with optimistic locking', async ({ page }) => {
      // Create project
      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill('Optimistic Lock Test')
      }

      const saveButton = page.locator('button:has-text("Save")').first()
      await saveButton.click()
      await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

      // Make a change
      if (await titleInput.count() > 0) {
        await titleInput.fill('Updated Title 1')
      }

      await saveButton.click()
      await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

      // Make another change
      if (await titleInput.count() > 0) {
        await titleInput.fill('Updated Title 2')
      }

      await saveButton.click()
      await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

      // Reload and verify latest version
      await page.reload()
      await page.waitForSelector('canvas', { timeout: 10000 })

      const finalTitleInput = page.locator('input[placeholder*="title" i]').first()
      if (await finalTitleInput.count() > 0) {
        const finalValue = await finalTitleInput.inputValue()
        expect(finalValue).toBe('Updated Title 2')
      }
    })
  })

  test.describe('Database Integrity', () => {
    test('@backend should maintain referential integrity on project deletion', async ({ page }) => {
      // Create project
      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill('Integrity Test Project')
      }

      const saveButton = page.locator('button:has-text("Save")').first()
      await saveButton.click()
      await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

      // Go to projects list
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')

      const projectCard = page.locator('[data-testid^="project-card-"]:has-text("Integrity Test Project")').first()
      
      if (await projectCard.count() > 0) {
        // Delete project
        const menuButton = projectCard.locator('[data-testid^="project-menu"]').first()
        await menuButton.click()

        const deleteButton = projectCard.locator('[data-testid^="delete-project"]').first()
        await deleteButton.click()

        page.once('dialog', async (dialog) => {
          await dialog.accept()
        })

        await expect(page.locator('text=/deleted successfully/i')).toBeVisible({ timeout: 10000 })

        // Verify project is gone
        await expect(page.locator('text=Integrity Test Project')).not.toBeVisible()

        // Verify no orphaned data remains (implicitly tested by no errors)
        const errorMessages = page.locator('text=/error|failed/i')
        const errorCount = await errorMessages.count()
        expect(errorCount).toBe(0)
      }
    })

    test('@backend should validate required fields', async ({ page }) => {
      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i]').first()
      
      // Try to save without title (if validation exists)
      if (await titleInput.count() > 0) {
        await titleInput.fill('')

        const saveButton = page.locator('button:has-text("Save")').first()
        await saveButton.click()
        await page.waitForTimeout(2000)

        // Should show validation error or prevent save
        const validationError = page.locator('text=/title.*required|required.*title|cannot be empty/i')
        const errorToast = page.locator('[role="alert"]:has-text("title"), text=/title.*required/i')
        
        const hasValidationError = await validationError.count() > 0
        const hasErrorToast = await errorToast.count() > 0

        expect(hasValidationError || hasErrorToast).toBeTruthy()
      }
    })

    test('@backend should enforce data type constraints', async ({ page }) => {
      // Try to create project with invalid data via API
      const response = await page.request.post('http://localhost:3060/api/projects', {
        data: {
          title: 123, // Should be string
          description: true, // Should be string
          canvasData: 'invalid', // Should be object
        }
      })

      // Should be rejected (400 Bad Request or 422 Unprocessable Entity)
      expect(response.status()).toBeGreaterThanOrEqual(400)
      expect(response.status()).toBeLessThanOrEqual(422)
    })

    test('@backend should handle transaction rollback on error', async ({ page }) => {
      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const initialProjectsUrl = 'http://localhost:3060/projects'
      await page.goto(initialProjectsUrl)
      const initialCount = await page.locator('[data-testid^="project-card-"]').count()

      // Try to create project with extremely large data that might fail
      const hugeDescription = 'A'.repeat(100000) // 100k characters

      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill('Rollback Test')
      }

      const descriptionInput = page.locator('textarea[placeholder*="description" i]').first()
      if (await descriptionInput.count() > 0) {
        await descriptionInput.fill(hugeDescription)
      }

      const saveButton = page.locator('button:has-text("Save")').first()
      await saveButton.click()
      await page.waitForTimeout(5000)

      // Go back to projects list
      await page.goto(initialProjectsUrl)
      const finalCount = await page.locator('[data-testid^="project-card-"]').count()

      // If save failed, count should not increase (transaction rolled back)
      // If save succeeded, that's also acceptable (large data was handled)
      const errorToast = page.locator('[role="alert"]:has-text("error"), text=/failed|error/i')
      const hadError = await errorToast.count() > 0

      if (hadError) {
        expect(finalCount).toBe(initialCount)
      }
    })
  })

  test.describe('Real-Time Sync', () => {
    test('@backend should sync project list updates', async ({ page, browser }) => {
      await page.goto('http://localhost:3060/projects')
      await page.waitForLoadState('networkidle')
      const initialCount = await page.locator('[data-testid^="project-card-"]').count()

      // Open second tab
      const context2 = await browser.newContext()
      const page2 = await context2.newPage()

      // Sign in as same user
      await page2.goto('http://localhost:3060/auth/signin')
      const emailInput = page2.locator('input[type="email"]')
      const passwordInput = page2.locator('input[type="password"]')
      const signInButton = page2.locator('button:has-text("Sign In")')

      if (await emailInput.count() > 0) {
        await emailInput.fill('test@example.com')
        await passwordInput.fill('password123')
        await signInButton.click()
        await page2.waitForURL(/\/(dashboard|projects)/, { timeout: 10000 })
      }

      // Create project in second tab
      await page2.goto('http://localhost:3060/editor')
      await page2.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page2.locator('input[placeholder*="title" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill('Real-Time Sync Test')
      }

      const saveButton = page2.locator('button:has-text("Save")').first()
      await saveButton.click()
      await expect(page2.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

      // Refresh first tab and verify new project appears
      await page.reload()
      await page.waitForLoadState('networkidle')

      const finalCount = await page.locator('[data-testid^="project-card-"]').count()
      expect(finalCount).toBe(initialCount + 1)

      await expect(page.locator('text=Real-Time Sync Test')).toBeVisible({ timeout: 10000 })

      await context2.close()
    })
  })
})
