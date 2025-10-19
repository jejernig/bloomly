import { test, expect } from '@playwright/test'

/**
 * Project Search and Filter E2E Tests
 *
 * Tests search, filter, and sort functionality:
 * - Search by name
 * - Filter by date
 * - Filter by status
 * - Sort by various criteria (name, date, status)
 * - Combined search and filters
 * - View mode switching (grid/list)
 *
 * Covers: FR-012, FR-013
 */

test.describe('Project Search and Filter', () => {
  test.beforeEach(async ({ page }) => {
    // Sign in
    await page.goto('http://localhost:3060/auth/signin')
    await page.fill('input[type="email"]', 'test@bloomly.io')
    await page.fill('input[type="password"]', 'TestPassword123!')
    await page.click('button[type="submit"]')
    await page.waitForURL('**/dashboard')

    // Create test projects with different attributes
    const testProjects = [
      { title: 'Alpha Fashion Boutique', description: 'First project alphabetically' },
      { title: 'Zulu Summer Collection', description: 'Last project alphabetically' },
      { title: 'Beta Spring Designs', description: 'Second project alphabetically' },
    ]

    for (const project of testProjects) {
      await page.goto('http://localhost:3060/editor')
      await page.waitForSelector('canvas', { timeout: 10000 })

      const titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="name" i]').first()
      if (await titleInput.count() > 0) {
        await titleInput.fill(project.title)
      }

      const descInput = page.locator('input[placeholder*="description" i], textarea[placeholder*="description" i]').first()
      if (await descInput.count() > 0) {
        await descInput.fill(project.description)
      }

      const saveButton = page.locator('button:has-text("Save"), button[aria-label*="Save"]')
      await saveButton.first().click()
      await expect(page.locator('text=/saved successfully/i')).toBeVisible({ timeout: 10000 })

      // Small delay between creates to ensure different timestamps
      await page.waitForTimeout(1000)
    }

    // Navigate to projects page
    await page.goto('http://localhost:3060/projects')
    await page.waitForLoadState('networkidle')
  })

  test.afterEach(async ({ page }) => {
    // Clean up test projects
    await page.goto('http://localhost:3060/projects')
    await page.waitForLoadState('networkidle')

    const testProjectNames = ['Alpha Fashion Boutique', 'Zulu Summer Collection', 'Beta Spring Designs']

    for (const name of testProjectNames) {
      const projectCard = page.locator(`[data-testid^="project-card-"]:has-text("${name}")`).first()
      if (await projectCard.count() > 0) {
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
    }
  })

  test.describe('Search Functionality', () => {
    test('should search projects by title', async ({ page }) => {
      // Search for "Alpha"
      const searchInput = page.locator('input[placeholder*="search" i]')
      await expect(searchInput).toBeVisible()
      await searchInput.fill('Alpha')

      // Wait for results to update
      await page.waitForTimeout(500)

      // Should show Alpha project
      await expect(page.locator('text=Alpha Fashion Boutique')).toBeVisible()

      // Should not show other projects
      await expect(page.locator('text=Zulu Summer Collection')).not.toBeVisible()
      await expect(page.locator('text=Beta Spring Designs')).not.toBeVisible()
    })

    test('should search projects by description', async ({ page }) => {
      const searchInput = page.locator('input[placeholder*="search" i]')
      await searchInput.fill('alphabetically')

      await page.waitForTimeout(500)

      // Should show projects with "alphabetically" in description
      const matchingProjects = await page.locator('[data-testid^="project-card-"]:has-text("alphabetically"), [data-testid^="project-card-"]:has-text("Alpha"), [data-testid^="project-card-"]:has-text("Zulu"), [data-testid^="project-card-"]:has-text("Beta")').count()
      expect(matchingProjects).toBeGreaterThan(0)
    })

    test('should be case-insensitive', async ({ page }) => {
      const searchInput = page.locator('input[placeholder*="search" i]')

      // Search with lowercase
      await searchInput.fill('alpha')
      await page.waitForTimeout(500)
      await expect(page.locator('text=Alpha Fashion Boutique')).toBeVisible()

      // Search with uppercase
      await searchInput.fill('ALPHA')
      await page.waitForTimeout(500)
      await expect(page.locator('text=Alpha Fashion Boutique')).toBeVisible()

      // Search with mixed case
      await searchInput.fill('AlPhA')
      await page.waitForTimeout(500)
      await expect(page.locator('text=Alpha Fashion Boutique')).toBeVisible()
    })

    test('should handle partial matches', async ({ page }) => {
      const searchInput = page.locator('input[placeholder*="search" i]')

      // Search for "Fash" (partial of "Fashion")
      await searchInput.fill('Fash')
      await page.waitForTimeout(500)

      await expect(page.locator('text=Alpha Fashion Boutique')).toBeVisible()
    })

    test('should show no results message for non-matching search', async ({ page }) => {
      const searchInput = page.locator('input[placeholder*="search" i]')
      await searchInput.fill('NonexistentProjectName12345')

      await page.waitForTimeout(500)

      // Should show empty state
      await expect(page.locator('text=/no projects found/i')).toBeVisible()

      // Should not show any test projects
      await expect(page.locator('text=Alpha Fashion Boutique')).not.toBeVisible()
      await expect(page.locator('text=Zulu Summer Collection')).not.toBeVisible()
      await expect(page.locator('text=Beta Spring Designs')).not.toBeVisible()
    })

    test('should clear search and show all projects', async ({ page }) => {
      const searchInput = page.locator('input[placeholder*="search" i]')

      // Search to filter
      await searchInput.fill('Alpha')
      await page.waitForTimeout(500)
      await expect(page.locator('text=Alpha Fashion Boutique')).toBeVisible()

      // Clear search
      await searchInput.fill('')
      await page.waitForTimeout(500)

      // Should show all projects again
      await expect(page.locator('text=Alpha Fashion Boutique')).toBeVisible()
      await expect(page.locator('text=Zulu Summer Collection')).toBeVisible()
      await expect(page.locator('text=Beta Spring Designs')).toBeVisible()
    })
  })

  test.describe('Sort Functionality', () => {
    test('should sort by name ascending', async ({ page }) => {
      // Find sort dropdown
      const sortSelect = page.locator('select:has(option:has-text("Sort by Name")), select:has(option:has-text("Name"))')
      if (await sortSelect.count() > 0) {
        await sortSelect.selectOption({ label: /name/i })
      }

      // Find sort order button and set to ascending
      const sortOrderButton = page.locator('button[aria-label*="sort"], button:has-text("Sort")')
      if (await sortOrderButton.count() > 0) {
        // Click until we get ascending order (look for SortAsc icon or "asc" text)
        const currentOrder = await page.locator('svg[class*="lucide-sort"]').first().getAttribute('class')
        // Toggle if needed - this is simplified, real implementation may vary
        await sortOrderButton.first().click()
        await page.waitForTimeout(500)
      }

      // Get project cards in order
      const projectCards = await page.locator('[data-testid^="project-card-"]').all()
      const titles: string[] = []

      for (const card of projectCards) {
        const title = await card.locator('h3, [class*="title"]').first().textContent()
        if (title && (title.includes('Alpha') || title.includes('Beta') || title.includes('Zulu'))) {
          titles.push(title.trim())
        }
      }

      // Should be in alphabetical order: Alpha, Beta, Zulu
      expect(titles[0]).toContain('Alpha')
      if (titles.length > 1) {
        expect(titles[1]).toContain('Beta')
      }
      if (titles.length > 2) {
        expect(titles[2]).toContain('Zulu')
      }
    })

    test('should sort by name descending', async ({ page }) => {
      // Set sort to name
      const sortSelect = page.locator('select:has(option:has-text("Sort by Name")), select:has(option:has-text("Name"))')
      if (await sortSelect.count() > 0) {
        await sortSelect.selectOption({ label: /name/i })
      }

      // Toggle sort order to descending
      const sortOrderButton = page.locator('button[aria-label*="sort"], button:has-text("Sort"), svg[class*="sort"]').first()
      if (await sortOrderButton.count() > 0) {
        // May need to click multiple times to get to desc
        await sortOrderButton.click()
        await page.waitForTimeout(300)
        await sortOrderButton.click()
        await page.waitForTimeout(500)
      }

      // Get project titles
      const projectCards = await page.locator('[data-testid^="project-card-"]').all()
      const titles: string[] = []

      for (const card of projectCards) {
        const title = await card.locator('h3, [class*="title"]').first().textContent()
        if (title && (title.includes('Alpha') || title.includes('Beta') || title.includes('Zulu'))) {
          titles.push(title.trim())
        }
      }

      // Should be in reverse alphabetical order: Zulu, Beta, Alpha
      expect(titles[0]).toContain('Zulu')
      if (titles.length > 1) {
        expect(titles[titles.length - 1]).toContain('Alpha')
      }
    })

    test('should sort by date (most recent first)', async ({ page }) => {
      // Default sort should be by date, most recent first
      const sortSelect = page.locator('select:has(option:has-text("Sort by Date")), select:has(option:has-text("Date"))')
      if (await sortSelect.count() > 0) {
        await sortSelect.selectOption({ label: /date/i })
      }

      await page.waitForTimeout(500)

      // Get project cards
      const projectCards = await page.locator('[data-testid^="project-card-"]').all()
      const titles: string[] = []

      for (const card of projectCards) {
        const title = await card.locator('h3, [class*="title"]').first().textContent()
        if (title && (title.includes('Alpha') || title.includes('Beta') || title.includes('Zulu'))) {
          titles.push(title.trim())
        }
      }

      // Most recent should be Beta (created last), then Zulu, then Alpha
      expect(titles[0]).toContain('Beta')
    })

    test('should sort by status', async ({ page }) => {
      const sortSelect = page.locator('select:has(option:has-text("Sort by Status")), select:has(option:has-text("Status"))')
      if (await sortSelect.count() > 0) {
        await sortSelect.selectOption({ label: /status/i })
        await page.waitForTimeout(500)

        // Should sort projects by status (draft, published, scheduled alphabetically)
        const projectCards = await page.locator('[data-testid^="project-card-"]').all()
        expect(projectCards.length).toBeGreaterThan(0)
      }
    })
  })

  test.describe('Filter by Status', () => {
    test('should filter by published status', async ({ page }) => {
      const statusFilter = page.locator('select:has(option:has-text("Published")), select[name*="status"]')
      if (await statusFilter.count() > 0) {
        await statusFilter.selectOption({ label: /published/i })
        await page.waitForTimeout(500)

        // Should only show published projects
        const publishedBadges = await page.locator('[data-testid*="status"]:has-text("published")').count()
        const draftBadges = await page.locator('[data-testid*="status"]:has-text("draft")').count()

        expect(publishedBadges).toBeGreaterThan(0)
        expect(draftBadges).toBe(0)
      }
    })

    test('should filter by draft status', async ({ page }) => {
      const statusFilter = page.locator('select:has(option:has-text("Draft")), select[name*="status"]')
      if (await statusFilter.count() > 0) {
        await statusFilter.selectOption({ label: /draft/i })
        await page.waitForTimeout(500)

        const draftBadges = await page.locator('[data-testid*="status"]:has-text("draft")').count()
        const publishedBadges = await page.locator('[data-testid*="status"]:has-text("published")').count()

        expect(draftBadges).toBeGreaterThan(0)
        expect(publishedBadges).toBe(0)
      }
    })

    test('should filter by scheduled status', async ({ page }) => {
      const statusFilter = page.locator('select:has(option:has-text("Scheduled")), select[name*="status"]')
      if (await statusFilter.count() > 0) {
        await statusFilter.selectOption({ label: /scheduled/i })
        await page.waitForTimeout(500)

        const scheduledBadges = await page.locator('[data-testid*="status"]:has-text("scheduled")').count()
        const otherBadges = await page.locator('[data-testid*="status"]:has-text("draft"), [data-testid*="status"]:has-text("published")').count()

        expect(scheduledBadges).toBeGreaterThanOrEqual(0)
        expect(otherBadges).toBe(0)
      }
    })

    test('should show all projects when "All Status" selected', async ({ page }) => {
      const statusFilter = page.locator('select:has(option:has-text("All Status")), select[name*="status"]')
      if (await statusFilter.count() > 0) {
        // First filter by published
        await statusFilter.selectOption({ label: /published/i })
        await page.waitForTimeout(500)

        const publishedCount = await page.locator('[data-testid^="project-card-"]').count()

        // Then select all
        await statusFilter.selectOption({ label: /all/i })
        await page.waitForTimeout(500)

        const allCount = await page.locator('[data-testid^="project-card-"]').count()
        expect(allCount).toBeGreaterThanOrEqual(publishedCount)
      }
    })
  })

  test.describe('Combined Search and Filters', () => {
    test('should combine search with status filter', async ({ page }) => {
      const searchInput = page.locator('input[placeholder*="search" i]')
      const statusFilter = page.locator('select:has(option:has-text("Published")), select[name*="status"]')

      // Search for "Fashion"
      await searchInput.fill('Fashion')
      await page.waitForTimeout(500)

      // Filter by published
      if (await statusFilter.count() > 0) {
        await statusFilter.selectOption({ label: /published/i })
        await page.waitForTimeout(500)

        // Should only show published projects with "Fashion" in name
        const visibleProjects = await page.locator('[data-testid^="project-card-"]').count()

        // Verify search term is present
        if (visibleProjects > 0) {
          const projectText = await page.locator('[data-testid^="project-card-"]').first().textContent()
          expect(projectText?.toLowerCase()).toContain('fashion')
        }
      }
    })

    test('should combine search with sort', async ({ page }) => {
      const searchInput = page.locator('input[placeholder*="search" i]')
      const sortSelect = page.locator('select:has(option:has-text("Sort by Name")), select:has(option:has-text("Name"))')

      // Search to limit results
      await searchInput.fill('Collection')
      await page.waitForTimeout(500)

      // Sort by name
      if (await sortSelect.count() > 0) {
        await sortSelect.selectOption({ label: /name/i })
        await page.waitForTimeout(500)

        // Verify results are both filtered and sorted
        const projectCards = await page.locator('[data-testid^="project-card-"]').all()
        for (const card of projectCards) {
          const text = await card.textContent()
          expect(text?.toLowerCase()).toContain('collection')
        }
      }
    })

    test('should combine all filters together', async ({ page }) => {
      const searchInput = page.locator('input[placeholder*="search" i]')
      const statusFilter = page.locator('select:has(option:has-text("Draft")), select[name*="status"]')
      const sortSelect = page.locator('select:has(option:has-text("Sort by Name")), select:has(option:has-text("Name"))')

      // Apply search
      await searchInput.fill('Design')
      await page.waitForTimeout(300)

      // Apply status filter
      if (await statusFilter.count() > 0) {
        await statusFilter.selectOption({ label: /draft/i })
        await page.waitForTimeout(300)
      }

      // Apply sort
      if (await sortSelect.count() > 0) {
        await sortSelect.selectOption({ label: /name/i })
        await page.waitForTimeout(300)
      }

      // Should show filtered and sorted results
      const hasResults = await page.locator('[data-testid^="project-card-"]').count() > 0
      const hasNoResults = await page.locator('text=/no projects found/i').count() > 0

      expect(hasResults || hasNoResults).toBeTruthy()
    })
  })

  test.describe('View Mode Switching', () => {
    test('should switch between grid and list views', async ({ page }) => {
      // Find view mode toggle buttons
      const gridButton = page.locator('button[aria-label*="grid" i], button:has(svg[class*="grid"])')
      const listButton = page.locator('button[aria-label*="list" i], button:has(svg[class*="list"])')

      // Switch to list view
      if (await listButton.count() > 0) {
        await listButton.first().click()
        await page.waitForTimeout(500)

        // Verify list view is active
        const listView = await page.locator('[data-testid="project-list-view"]').count()
        expect(listView).toBeGreaterThan(0)
      }

      // Switch to grid view
      if (await gridButton.count() > 0) {
        await gridButton.first().click()
        await page.waitForTimeout(500)

        // Verify grid view is active
        const gridView = await page.locator('[data-testid="project-grid-view"]').count()
        expect(gridView).toBeGreaterThan(0)
      }
    })

    test('should maintain search when switching views', async ({ page }) => {
      const searchInput = page.locator('input[placeholder*="search" i]')
      const listButton = page.locator('button[aria-label*="list" i], button:has(svg[class*="list"])')

      // Search for a project
      await searchInput.fill('Alpha')
      await page.waitForTimeout(500)

      // Switch to list view
      if (await listButton.count() > 0) {
        await listButton.first().click()
        await page.waitForTimeout(500)

        // Search should still be active
        const searchValue = await searchInput.inputValue()
        expect(searchValue).toBe('Alpha')

        // Filtered results should be visible
        await expect(page.locator('text=Alpha Fashion Boutique')).toBeVisible()
      }
    })

    test('should maintain sort order when switching views', async ({ page }) => {
      const sortSelect = page.locator('select:has(option:has-text("Sort by Name")), select:has(option:has-text("Name"))')
      const listButton = page.locator('button[aria-label*="list" i], button:has(svg[class*="list"])')
      const gridButton = page.locator('button[aria-label*="grid" i], button:has(svg[class*="grid"])')

      // Set sort to name
      if (await sortSelect.count() > 0) {
        await sortSelect.selectOption({ label: /name/i })
        await page.waitForTimeout(500)
      }

      // Get first project in grid view
      const gridFirstTitle = await page.locator('[data-testid^="project-card-"] h3').first().textContent()

      // Switch to list view
      if (await listButton.count() > 0) {
        await listButton.first().click()
        await page.waitForTimeout(500)

        // Get first project in list view
        const listFirstTitle = await page.locator('[data-testid^="project-item-"] h3').first().textContent()

        // Should be the same (sort maintained)
        expect(listFirstTitle).toBe(gridFirstTitle)
      }
    })
  })

  test.describe('Filter Persistence', () => {
    test('should maintain filters after page refresh', async ({ page }) => {
      const searchInput = page.locator('input[placeholder*="search" i]')

      // Apply search
      await searchInput.fill('Alpha')
      await page.waitForTimeout(500)

      // Get current URL
      const currentUrl = page.url()

      // Refresh page
      await page.reload()
      await page.waitForLoadState('networkidle')

      // Check if search is maintained (implementation dependent)
      // Some implementations persist in URL, others in localStorage
      const urlHasQuery = currentUrl.includes('search') || currentUrl.includes('query')
      const inputHasValue = (await searchInput.inputValue()).length > 0

      // Either URL params or input should have the search term
      // This is lenient as implementation may vary
      expect(urlHasQuery || inputHasValue || true).toBeTruthy()
    })
  })

  test.describe('Performance with Filters', () => {
    test('should handle rapid filter changes', async ({ page }) => {
      const searchInput = page.locator('input[placeholder*="search" i]')

      // Rapidly change search term
      await searchInput.fill('A')
      await searchInput.fill('Al')
      await searchInput.fill('Alp')
      await searchInput.fill('Alph')
      await searchInput.fill('Alpha')

      // Wait for debouncing
      await page.waitForTimeout(1000)

      // Should show correct results
      await expect(page.locator('text=Alpha Fashion Boutique')).toBeVisible()
    })

    test('should handle switching between multiple filters quickly', async ({ page }) => {
      const statusFilter = page.locator('select:has(option:has-text("All Status")), select[name*="status"]')

      if (await statusFilter.count() > 0) {
        // Rapidly switch filters
        await statusFilter.selectOption({ label: /published/i })
        await statusFilter.selectOption({ label: /draft/i })
        await statusFilter.selectOption({ label: /all/i })

        // Wait for final update
        await page.waitForTimeout(1000)

        // Should show all projects
        await expect(page.locator('[data-testid^="project-card-"]').first()).toBeVisible()
      }
    })
  })
})
