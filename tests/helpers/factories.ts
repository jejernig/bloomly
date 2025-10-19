/**
 * Test User Factory
 * Provides utilities for creating, authenticating, and cleaning up test users
 */

import type { Page } from '@playwright/test'
import { supabase } from '@/lib/supabase'

/**
 * Subscription tier types for test users
 */
export type TestUserTier = 'free' | 'professional' | 'enterprise'

/**
 * Test user interface
 */
export interface TestUser {
  id: string
  email: string
  password: string
  tier: TestUserTier
  created_at: Date
}

/**
 * Generate unique test user email
 */
function generateTestEmail(): string {
  const timestamp = Date.now()
  const random = Math.floor(Math.random() * 10000)
  return `test-user-${timestamp}-${random}@example.com`
}

/**
 * Create a test user with specified subscription tier
 *
 * @param tier - Subscription tier (free, professional, enterprise)
 * @returns Created test user object
 *
 * @example
 * const testUser = await createTestUser('professional')
 * console.log(testUser.email) // test-user-1234567890-1234@example.com
 */
export async function createTestUser(
  tier: TestUserTier = 'free'
): Promise<TestUser> {
  const email = generateTestEmail()
  const password = 'TestPassword123!'

  // Sign up test user via Supabase Auth
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        tier,
        is_test_user: true, // Flag to identify test users
      },
    },
  })

  if (error || !data.user) {
    throw new Error(`Failed to create test user: ${error?.message || 'Unknown error'}`)
  }

  // Create test user record
  const testUser: TestUser = {
    id: data.user.id,
    email,
    password,
    tier,
    created_at: new Date(),
  }

  return testUser
}

/**
 * Sign in as test user in Playwright test
 *
 * @param page - Playwright page object
 * @param email - Test user email
 * @param password - Test user password
 * @returns Promise that resolves when sign-in completes
 *
 * @example
 * const testUser = await createTestUser('professional')
 * await signInAs(page, testUser.email, testUser.password)
 */
export async function signInAs(
  page: Page,
  email: string,
  password: string
): Promise<void> {
  // Navigate to sign-in page
  await page.goto('http://localhost:3060/auth/signin')

  // Fill in credentials
  await page.fill('input[type="email"]', email)
  await page.fill('input[type="password"]', password)

  // Submit form
  await page.click('button[type="submit"]')

  // Wait for navigation to dashboard
  await page.waitForURL('**/dashboard', { timeout: 10000 })
}

/**
 * Sign in programmatically using Supabase client (for unit tests)
 *
 * @param email - Test user email
 * @param password - Test user password
 * @returns Promise that resolves when sign-in completes
 */
export async function signInTestUser(
  email: string,
  password: string
): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    throw new Error(`Failed to sign in test user: ${error.message}`)
  }
}

/**
 * Sign out current test user
 */
export async function signOutTestUser(): Promise<void> {
  const { error } = await supabase.auth.signOut()

  if (error) {
    throw new Error(`Failed to sign out test user: ${error.message}`)
  }
}

/**
 * Cleanup test data after test execution
 * Deletes test users, projects, and associated data
 *
 * @param testUserId - Optional specific test user ID to clean up
 * @returns Promise that resolves when cleanup completes
 *
 * @example
 * // Clean up all test users
 * await cleanupTestData()
 *
 * // Clean up specific test user
 * await cleanupTestData(testUser.id)
 */
export async function cleanupTestData(testUserId?: string): Promise<void> {
  try {
    // Use service role client for cleanup (bypasses RLS)
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!serviceRoleKey) {
      console.warn('SUPABASE_SERVICE_ROLE_KEY not set, skipping cleanup')
      return
    }

    // If specific user ID provided, delete that user
    if (testUserId) {
      // Delete test user's projects (CASCADE will handle related data)
      await supabase
        .from('projects')
        .delete()
        .eq('user_id', testUserId)

      // Delete test user from auth
      await supabase.auth.admin.deleteUser(testUserId)

      return
    }

    // Otherwise, clean up all test users (email pattern: test-*@example.com)
    const { data: testUsers } = await supabase.auth.admin.listUsers()

    if (!testUsers) return

    const testUserIds = testUsers.users
      .filter(user => user.email?.startsWith('test-'))
      .map(user => user.id)

    // Delete projects for all test users
    for (const userId of testUserIds) {
      await supabase
        .from('projects')
        .delete()
        .eq('user_id', userId)

      // Delete test user from auth
      await supabase.auth.admin.deleteUser(userId)
    }

    console.log(`Cleaned up ${testUserIds.length} test users`)
  } catch (error) {
    console.error('Error cleaning up test data:', error)
    throw error
  }
}

/**
 * Get current authenticated test user
 *
 * @returns Current user or null if not authenticated
 */
export async function getCurrentTestUser(): Promise<TestUser | null> {
  const { data, error } = await supabase.auth.getUser()

  if (error || !data.user) {
    return null
  }

  return {
    id: data.user.id,
    email: data.user.email || '',
    password: '', // Password not available from getUser
    tier: (data.user.user_metadata?.tier || 'free') as TestUserTier,
    created_at: new Date(data.user.created_at),
  }
}
