/**
 * Playwright Custom Fixtures
 * Provides authenticated user contexts and common test scenarios
 */

import { test as base, Page } from '@playwright/test'
import { createTestUser, signInAs, cleanupTestData, type TestUser, type TestUserTier } from './factories'

/**
 * Custom test fixtures extending Playwright's base test
 */
type CustomFixtures = {
  /**
   * Authenticated Free tier user context
   */
  authenticatedFreePage: Page

  /**
   * Authenticated Professional tier user context
   */
  authenticatedProfessionalPage: Page

  /**
   * Authenticated Enterprise tier user context
   */
  authenticatedEnterprisePage: Page

  /**
   * Test user for current test
   */
  testUser: TestUser

  /**
   * Create and sign in as test user with specific tier
   */
  signInWithTier: (page: Page, tier: TestUserTier) => Promise<TestUser>
}

/**
 * Extend Playwright test with custom fixtures
 */
export const test = base.extend<CustomFixtures>({
  /**
   * Fixture: authenticatedFreePage
   * Provides page with Free tier user authenticated
   */
  authenticatedFreePage: async ({ page }, use) => {
    const testUser = await createTestUser('free')
    await signInAs(page, testUser.email, testUser.password)

    await use(page)

    // Cleanup
    await cleanupTestData(testUser.id)
  },

  /**
   * Fixture: authenticatedProfessionalPage
   * Provides page with Professional tier user authenticated
   */
  authenticatedProfessionalPage: async ({ page }, use) => {
    const testUser = await createTestUser('professional')
    await signInAs(page, testUser.email, testUser.password)

    await use(page)

    // Cleanup
    await cleanupTestData(testUser.id)
  },

  /**
   * Fixture: authenticatedEnterprisePage
   * Provides page with Enterprise tier user authenticated
   */
  authenticatedEnterprisePage: async ({ page }, use) => {
    const testUser = await createTestUser('enterprise')
    await signInAs(page, testUser.email, testUser.password)

    await use(page)

    // Cleanup
    await cleanupTestData(testUser.id)
  },

  /**
   * Fixture: testUser
   * Provides test user object (not authenticated)
   */
  testUser: async ({}, use) => {
    const testUser = await createTestUser('free')

    await use(testUser)

    // Cleanup
    await cleanupTestData(testUser.id)
  },

  /**
   * Fixture: signInWithTier
   * Helper function to create and sign in test user with specific tier
   */
  signInWithTier: async ({}, use) => {
    const createdUsers: TestUser[] = []

    await use(async (page: Page, tier: TestUserTier) => {
      const testUser = await createTestUser(tier)
      await signInAs(page, testUser.email, testUser.password)
      createdUsers.push(testUser)
      return testUser
    })

    // Cleanup all created users
    for (const user of createdUsers) {
      await cleanupTestData(user.id)
    }
  },
})

/**
 * Export expect from Playwright
 */
export { expect } from '@playwright/test'

/**
 * Common test scenarios
 */
export const testScenarios = {
  /**
   * Complete sign-up flow scenario
   */
  completeSignUp: async (page: Page, email: string, password: string) => {
    await page.goto('/auth/signup')
    await page.fill('input[type="email"]', email)
    await page.fill('input[type="password"]', password)
    await page.click('button[type="submit"]')
    await page.waitForURL('**/dashboard')
  },

  /**
   * Complete sign-in flow scenario
   */
  completeSignIn: async (page: Page, email: string, password: string) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', email)
    await page.fill('input[type="password"]', password)
    await page.click('button[type="submit"]')
    await page.waitForURL('**/dashboard')
  },

  /**
   * Navigate to editor scenario
   */
  navigateToEditor: async (page: Page, projectId?: string) => {
    if (projectId) {
      await page.goto(`/editor?projectId=${projectId}`)
    } else {
      await page.goto('/editor')
    }
    await page.waitForSelector('canvas', { timeout: 10000 })
  },

  /**
   * Create project scenario
   */
  createProject: async (page: Page, projectName: string) => {
    await page.goto('/dashboard')
    await page.click('button:has-text("New Project")')
    await page.fill('input[name="name"]', projectName)
    await page.click('button[type="submit"]')
    await page.waitForSelector(`text=${projectName}`)
  },

  /**
   * Delete project scenario
   */
  deleteProject: async (page: Page, projectName: string) => {
    await page.goto('/projects')
    await page.click(`[data-project-name="${projectName}"] button[aria-label="Delete"]`)
    await page.click('button:has-text("Confirm")')
    await page.waitForSelector(`text=${projectName}`, { state: 'detached' })
  },

  /**
   * Upgrade subscription scenario
   */
  upgradeSubscription: async (page: Page, tier: 'professional' | 'enterprise') => {
    await page.goto('/settings/billing')
    await page.click(`button:has-text("Upgrade to ${tier}")`)
    // Note: In test environment, payment processing would be mocked
    await page.waitForSelector('text=Subscription updated')
  },

  /**
   * Connect Instagram account scenario
   */
  connectInstagram: async (page: Page) => {
    await page.goto('/settings/instagram')
    await page.click('button:has-text("Connect Instagram")')
    // Note: OAuth flow would be mocked in test environment
    await page.waitForSelector('text=Instagram account connected')
  },
}

/**
 * Common page object patterns
 */
export const pageObjects = {
  /**
   * Dashboard page object
   */
  dashboard: {
    navigateTo: (page: Page) => page.goto('/dashboard'),
    getProjectCount: (page: Page) => page.locator('[data-testid="project-card"]').count(),
    clickNewProject: (page: Page) => page.click('button:has-text("New Project")'),
  },

  /**
   * Editor page object
   */
  editor: {
    navigateTo: (page: Page) => page.goto('/editor'),
    getCanvas: (page: Page) => page.locator('canvas'),
    addText: async (page: Page) => {
      await page.click('button[aria-label="Add Text"]')
    },
    addImage: async (page: Page) => {
      await page.click('button[aria-label="Add Image"]')
    },
    saveProject: async (page: Page) => {
      await page.click('button:has-text("Save")')
      await page.waitForSelector('text=Project saved')
    },
  },

  /**
   * Auth pages object
   */
  auth: {
    navigateToSignIn: (page: Page) => page.goto('/auth/signin'),
    navigateToSignUp: (page: Page) => page.goto('/auth/signup'),
    fillCredentials: async (page: Page, email: string, password: string) => {
      await page.fill('input[type="email"]', email)
      await page.fill('input[type="password"]', password)
    },
    submitForm: (page: Page) => page.click('button[type="submit"]'),
  },
}
