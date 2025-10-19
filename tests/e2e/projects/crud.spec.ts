import { test, expect } from '@playwright/test'

/**
 * Project CRUD Green Path E2E Tests
 *
 * Tests the complete project lifecycle: Create, Read, Update, Delete
 * Tags: @smoke @critical
 * Covers: FR-010, FR-011, FR-014, FR-015
 */

test.describe('Project CRUD - Green Path @smoke @critical', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to sign-in page
    await page.goto('http://localhost:3060/auth/signin')

    // Sign in with test user
    await page.fill('input[type="email"]', 'test@bloomly.io')
    await page.fill('input[type="password"]', 'TestPassword123!')
    await page.click('button[type="submit"]')

    // Wait for redirect to dashboard
    await page.waitForURL('**/dashboard')
    await expect(page).toHaveURL(/\/dashboard/)
  })

  test('should complete full project lifecycle: create, read, update, delete', async ({ page }) => {
    // === CREATE PROJECT ===

    // Navigate to projects page
    await page.goto('http://localhost:3060/projects')
    await expect(page).toHaveURL(/\/projects/)

    // Get initial project count
    const initialProjects = await page.locator('[data-testid^="project-card-"]').count()

    // Click "New Project" button
    await page.click('text=New Project')

    // Wait for editor to load
    await page.waitForURL(/\/editor/)
    await expect(page).toHaveURL(/\/editor/)

    // Wait for canvas to initialize
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Create a simple design
    // Add a text element
    const textButton = page.locator('button:has-text("Text"), button[aria-label*="Add text"]')
    if (await textButton.count() > 0) {
      await textButton.first().click()
    }

    // Type project title in any available title/name input
    const titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
    if (await titleInput.count() > 0) {
      await titleInput.fill('E2E Test Project - CRUD')
    }

    // Save project
    const saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
    await expect(saveButton.first()).toBeVisible({ timeout: 5000 })
    await saveButton.first().click()

    // Wait for success toast
    await expect(page.locator('text=/saved successfully/i, text=/created successfully/i')).toBeVisible({ timeout: 10000 })

    // Get the project ID from URL if available
    const currentUrl = page.url()
    const projectIdMatch = currentUrl.match(/project[=\/]([a-zA-Z0-9-]+)/)
    const projectId = projectIdMatch ? projectIdMatch[1] : null

    // === READ PROJECT (LIST VIEW) ===

    // Navigate back to projects page
    await page.goto('http://localhost:3060/projects')
    await page.waitForLoadState('networkidle')

    // Verify project appears in list
    await expect(page.locator('text=E2E Test Project - CRUD')).toBeVisible({ timeout: 10000 })

    // Verify project count increased
    const projectsAfterCreate = await page.locator('[data-testid^="project-card-"]').count()
    expect(projectsAfterCreate).toBe(initialProjects + 1)

    // === READ PROJECT (DETAIL VIEW) ===

    // Click on the project to view details
    const projectCard = page.locator('[data-testid^="project-card-"]:has-text("E2E Test Project - CRUD")').first()
    await expect(projectCard).toBeVisible()

    // Click edit button on the project
    const editButton = projectCard.locator('[data-testid^="edit-project"]').first()
    await editButton.click()

    // Wait for editor to load with project data
    await page.waitForURL(/\/editor\?project=/)
    await expect(page).toHaveURL(/\/editor\?project=/)

    // Verify canvas loads
    await page.waitForSelector('canvas', { timeout: 10000 })

    // === UPDATE PROJECT ===

    // Update project title
    const updateTitleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
    if (await updateTitleInput.count() > 0) {
      await updateTitleInput.fill('E2E Test Project - CRUD (Updated)')
    }

    // Add a description if possible
    const descriptionInput = page.locator('input[placeholder*="description" i], textarea[placeholder*="description" i]').first()
    if (await descriptionInput.count() > 0) {
      await descriptionInput.fill('This project was updated during E2E testing')
    }

    // Save updated project
    const saveUpdateButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
    await saveUpdateButton.first().click()

    // Wait for success toast
    await expect(page.locator('text=/saved successfully/i, text=/updated successfully/i')).toBeVisible({ timeout: 10000 })

    // Navigate back to projects page
    await page.goto('http://localhost:3060/projects')
    await page.waitForLoadState('networkidle')

    // Verify updated project appears with new title
    await expect(page.locator('text=E2E Test Project - CRUD (Updated)')).toBeVisible({ timeout: 10000 })

    // Verify old title is gone
    await expect(page.locator('text=E2E Test Project - CRUD').not('text=Updated')).not.toBeVisible()

    // === DELETE PROJECT ===

    // Find the updated project card
    const updatedProjectCard = page.locator('[data-testid^="project-card-"]:has-text("E2E Test Project - CRUD (Updated)")').first()
    await expect(updatedProjectCard).toBeVisible()

    // Open project menu
    const menuButton = updatedProjectCard.locator('[data-testid^="project-menu"]').first()
    await menuButton.click()

    // Wait for menu to be visible
    await page.waitForTimeout(500)

    // Click delete button
    const deleteButton = updatedProjectCard.locator('[data-testid^="delete-project"]').first()
    await expect(deleteButton).toBeVisible({ timeout: 5000 })
    await deleteButton.click()

    // Handle confirmation dialog
    page.once('dialog', async (dialog) => {
      expect(dialog.type()).toBe('confirm')
      expect(dialog.message()).toContain('delete')
      await dialog.accept()
    })

    // Wait for success toast
    await expect(page.locator('text=/deleted successfully/i')).toBeVisible({ timeout: 10000 })

    // Verify project is removed from list
    await expect(page.locator('text=E2E Test Project - CRUD (Updated)')).not.toBeVisible()

    // Verify project count decreased
    const projectsAfterDelete = await page.locator('[data-testid^="project-card-"]').count()
    expect(projectsAfterDelete).toBe(initialProjects)
  })

  test('should create project with all fields', async ({ page }) => {
    // Navigate to editor to create new project
    await page.goto('http://localhost:3060/editor')
    await page.waitForURL(/\/editor/)

    // Wait for canvas to initialize
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Fill in project details
    const titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
    if (await titleInput.count() > 0) {
      await titleInput.fill('Complete Project Test')
    }

    const descriptionInput = page.locator('input[placeholder*="description" i], textarea[placeholder*="description" i]').first()
    if (await descriptionInput.count() > 0) {
      await descriptionInput.fill('Project with complete metadata')
    }

    // Add tags if tag input exists
    const tagInput = page.locator('input[placeholder*="tag" i]').first()
    if (await tagInput.count() > 0) {
      await tagInput.fill('fashion')
      await tagInput.press('Enter')
      await tagInput.fill('boutique')
      await tagInput.press('Enter')
    }

    // Create some canvas content
    const textButton = page.locator('button:has-text("Text"), button[aria-label*="Add text"]')
    if (await textButton.count() > 0) {
      await textButton.first().click()
      await page.waitForTimeout(500)
    }

    // Save project
    const saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
    await saveButton.first().click()

    // Wait for success
    await expect(page.locator('text=/saved successfully/i, text=/created successfully/i')).toBeVisible({ timeout: 10000 })

    // Navigate to projects page
    await page.goto('http://localhost:3060/projects')
    await page.waitForLoadState('networkidle')

    // Verify project exists with all metadata
    await expect(page.locator('text=Complete Project Test')).toBeVisible()
    await expect(page.locator('text=Project with complete metadata')).toBeVisible()

    // Clean up - delete the project
    const projectCard = page.locator('[data-testid^="project-card-"]:has-text("Complete Project Test")').first()
    const menuButton = projectCard.locator('[data-testid^="project-menu"]').first()
    await menuButton.click()
    await page.waitForTimeout(500)

    const deleteButton = projectCard.locator('[data-testid^="delete-project"]').first()
    await deleteButton.click()

    page.once('dialog', async (dialog) => {
      await dialog.accept()
    })

    await expect(page.locator('text=/deleted successfully/i')).toBeVisible({ timeout: 10000 })
  })

  test('should read project and display all information', async ({ page }) => {
    // First create a test project
    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    const titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
    if (await titleInput.count() > 0) {
      await titleInput.fill('Read Test Project')
    }

    const descriptionInput = page.locator('input[placeholder*="description" i], textarea[placeholder*="description" i]').first()
    if (await descriptionInput.count() > 0) {
      await descriptionInput.fill('Project to test read functionality')
    }

    const saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
    await saveButton.first().click()
    await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

    // Navigate to projects page
    await page.goto('http://localhost:3060/projects')
    await page.waitForLoadState('networkidle')

    // Verify project card displays information
    const projectCard = page.locator('[data-testid^="project-card-"]:has-text("Read Test Project")').first()
    await expect(projectCard).toBeVisible()

    // Verify title is displayed
    await expect(projectCard.locator('text=Read Test Project')).toBeVisible()

    // Verify description is displayed (if visible in card view)
    const description = projectCard.locator('text=Project to test read functionality')
    if (await description.count() > 0) {
      await expect(description).toBeVisible()
    }

    // Verify date is displayed
    const dateElement = projectCard.locator('[class*="date"], text=/ago|Just now/')
    await expect(dateElement.first()).toBeVisible()

    // Clean up
    const menuButton = projectCard.locator('[data-testid^="project-menu"]').first()
    await menuButton.click()
    await page.waitForTimeout(500)

    const deleteButton = projectCard.locator('[data-testid^="delete-project"]').first()
    await deleteButton.click()

    page.once('dialog', async (dialog) => {
      await dialog.accept()
    })

    await expect(page.locator('text=/deleted successfully/i')).toBeVisible({ timeout: 10000 })
  })

  test('should update project multiple times', async ({ page }) => {
    // Create initial project
    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    const titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
    if (await titleInput.count() > 0) {
      await titleInput.fill('Multi-Update Test')
    }

    let saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
    await saveButton.first().click()
    await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

    // First update
    if (await titleInput.count() > 0) {
      await titleInput.fill('Multi-Update Test v2')
    }

    saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
    await saveButton.first().click()
    await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

    // Second update
    if (await titleInput.count() > 0) {
      await titleInput.fill('Multi-Update Test v3')
    }

    saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
    await saveButton.first().click()
    await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

    // Navigate to projects page and verify final version
    await page.goto('http://localhost:3060/projects')
    await page.waitForLoadState('networkidle')

    await expect(page.locator('text=Multi-Update Test v3')).toBeVisible()
    await expect(page.locator('text=Multi-Update Test v2')).not.toBeVisible()
    await expect(page.locator('text=Multi-Update Test').not('text=v')).not.toBeVisible()

    // Clean up
    const projectCard = page.locator('[data-testid^="project-card-"]:has-text("Multi-Update Test v3")').first()
    const menuButton = projectCard.locator('[data-testid^="project-menu"]').first()
    await menuButton.click()
    await page.waitForTimeout(500)

    const deleteButton = projectCard.locator('[data-testid^="delete-project"]').first()
    await deleteButton.click()

    page.once('dialog', async (dialog) => {
      await dialog.accept()
    })

    await expect(page.locator('text=/deleted successfully/i')).toBeVisible({ timeout: 10000 })
  })

  test('should cancel project deletion', async ({ page }) => {
    // Create a test project
    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    const titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
    if (await titleInput.count() > 0) {
      await titleInput.fill('Cancel Delete Test')
    }

    const saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
    await saveButton.first().click()
    await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

    // Navigate to projects page
    await page.goto('http://localhost:3060/projects')
    await page.waitForLoadState('networkidle')

    const projectCard = page.locator('[data-testid^="project-card-"]:has-text("Cancel Delete Test")').first()
    await expect(projectCard).toBeVisible()

    // Get initial project count
    const initialCount = await page.locator('[data-testid^="project-card-"]').count()

    // Try to delete but cancel
    const menuButton = projectCard.locator('[data-testid^="project-menu"]').first()
    await menuButton.click()
    await page.waitForTimeout(500)

    const deleteButton = projectCard.locator('[data-testid^="delete-project"]').first()
    await deleteButton.click()

    // Cancel the dialog
    page.once('dialog', async (dialog) => {
      await dialog.dismiss()
    })

    // Wait a moment for any potential deletion
    await page.waitForTimeout(1000)

    // Verify project still exists
    await expect(page.locator('text=Cancel Delete Test')).toBeVisible()

    // Verify count hasn't changed
    const currentCount = await page.locator('[data-testid^="project-card-"]').count()
    expect(currentCount).toBe(initialCount)

    // Clean up - actually delete this time
    await menuButton.click()
    await page.waitForTimeout(500)
    await deleteButton.click()

    page.once('dialog', async (dialog) => {
      await dialog.accept()
    })

    await expect(page.locator('text=/deleted successfully/i')).toBeVisible({ timeout: 10000 })
  })

  test('should duplicate project (create from existing)', async ({ page }) => {
    // Create original project
    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    const titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
    if (await titleInput.count() > 0) {
      await titleInput.fill('Original Project')
    }

    const saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
    await saveButton.first().click()
    await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

    // Navigate to projects page
    await page.goto('http://localhost:3060/projects')
    await page.waitForLoadState('networkidle')

    const originalCard = page.locator('[data-testid^="project-card-"]:has-text("Original Project")').first()
    await expect(originalCard).toBeVisible()

    // Get count before duplication
    const countBefore = await page.locator('[data-testid^="project-card-"]').count()

    // Duplicate the project
    const menuButton = originalCard.locator('[data-testid^="project-menu"]').first()
    await menuButton.click()
    await page.waitForTimeout(500)

    const duplicateButton = originalCard.locator('[data-testid^="duplicate-project"]').first()
    await duplicateButton.click()

    // Wait for success toast
    await expect(page.locator('text=/duplicated successfully/i, text=/created successfully/i')).toBeVisible({ timeout: 10000 })

    // Reload to see new project
    await page.reload()
    await page.waitForLoadState('networkidle')

    // Verify duplicate exists (usually named "Original Project (Copy)")
    const duplicateCard = page.locator('[data-testid^="project-card-"]:has-text("Original Project (Copy)"), [data-testid^="project-card-"]:has-text("Copy of Original Project")').first()
    await expect(duplicateCard).toBeVisible({ timeout: 10000 })

    // Verify count increased
    const countAfter = await page.locator('[data-testid^="project-card-"]').count()
    expect(countAfter).toBe(countBefore + 1)

    // Clean up both projects
    for (const title of ['Original Project', 'Original Project (Copy)', 'Copy of Original Project']) {
      const card = page.locator(`[data-testid^="project-card-"]:has-text("${title}")`).first()
      if (await card.count() > 0) {
        const menu = card.locator('[data-testid^="project-menu"]').first()
        await menu.click()
        await page.waitForTimeout(500)

        const deleteBtn = card.locator('[data-testid^="delete-project"]').first()
        await deleteBtn.click()

        page.once('dialog', async (dialog) => {
          await dialog.accept()
        })

        await page.waitForTimeout(1000)
      }
    }
  })
})
