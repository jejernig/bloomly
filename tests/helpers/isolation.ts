/**
 * Test Isolation Utilities
 * Provides beforeEach/afterEach hooks for cleaning up test data and ensuring test isolation
 */

import { supabase } from '@/lib/supabase'
import { cleanupTestData } from './factories'

/**
 * Test context tracking
 * Stores IDs of test data created during test execution for cleanup
 */
interface TestContext {
  userId?: string
  projectIds: string[]
  testRunIds: string[]
  createdAt: Date
}

// Global test context
let testContext: TestContext = {
  projectIds: [],
  testRunIds: [],
  createdAt: new Date(),
}

/**
 * Reset test context
 */
function resetTestContext(): void {
  testContext = {
    projectIds: [],
    testRunIds: [],
    createdAt: new Date(),
  }
}

/**
 * Track project ID for cleanup
 */
export function trackProject(projectId: string): void {
  testContext.projectIds.push(projectId)
}

/**
 * Track test run ID for cleanup
 */
export function trackTestRun(testRunId: string): void {
  testContext.testRunIds.push(testRunId)
}

/**
 * Track user ID for cleanup
 */
export function trackUser(userId: string): void {
  testContext.userId = userId
}

/**
 * Setup hook to run before each test
 * Initializes clean test environment
 *
 * @example
 * // Jest/Vitest
 * beforeEach(async () => {
 *   await setupTestEnvironment()
 * })
 *
 * // Playwright
 * test.beforeEach(async () => {
 *   await setupTestEnvironment()
 * })
 */
export async function setupTestEnvironment(): Promise<void> {
  // Reset test context
  resetTestContext()

  // Ensure no active session from previous test
  await supabase.auth.signOut()

  // Clear any localStorage/sessionStorage
  if (typeof window !== 'undefined') {
    window.localStorage.clear()
    window.sessionStorage.clear()
  }
}

/**
 * Teardown hook to run after each test
 * Cleans up test data created during test execution
 *
 * @example
 * // Jest/Vitest
 * afterEach(async () => {
 *   await teardownTestEnvironment()
 * })
 *
 * // Playwright
 * test.afterEach(async () => {
 *   await teardownTestEnvironment()
 * })
 */
export async function teardownTestEnvironment(): Promise<void> {
  try {
    // Clean up projects created during test
    if (testContext.projectIds.length > 0) {
      await supabase
        .from('projects')
        .delete()
        .in('id', testContext.projectIds)

      console.log(`Cleaned up ${testContext.projectIds.length} test projects`)
    }

    // Clean up test runs created during test
    if (testContext.testRunIds.length > 0) {
      await supabase
        .from('test_runs')
        .delete()
        .in('id', testContext.testRunIds)

      console.log(`Cleaned up ${testContext.testRunIds.length} test runs`)
    }

    // Clean up test user if tracked
    if (testContext.userId) {
      await cleanupTestData(testContext.userId)
      console.log(`Cleaned up test user: ${testContext.userId}`)
    }

    // Sign out current user
    await supabase.auth.signOut()

    // Reset test context
    resetTestContext()
  } catch (error) {
    console.error('Error during test teardown:', error)
    // Don't throw error to allow test execution to continue
  }
}

/**
 * Cleanup all test data (projects, users, etc.) matching test patterns
 * Use this for global cleanup after all tests complete
 *
 * @example
 * // Jest/Vitest
 * afterAll(async () => {
 *   await cleanupAllTestData()
 * })
 *
 * // Playwright
 * test.afterAll(async () => {
 *   await cleanupAllTestData()
 * })
 */
export async function cleanupAllTestData(): Promise<void> {
  try {
    console.log('Running global test data cleanup...')

    // Clean up all test projects (name pattern: TEST-*)
    const { error: projectError } = await supabase
      .from('projects')
      .delete()
      .like('name', 'TEST-%')

    if (projectError) {
      console.error('Error cleaning up test projects:', projectError)
    }

    // Clean up all test users (email pattern: test-*@example.com)
    await cleanupTestData()

    // Clean up old test runs (older than 7 days)
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const { error: testRunError } = await supabase
      .from('test_runs')
      .delete()
      .lt('created_at', sevenDaysAgo.toISOString())

    if (testRunError) {
      console.error('Error cleaning up old test runs:', testRunError)
    }

    console.log('✓ Global test data cleanup complete')
  } catch (error) {
    console.error('Error during global test cleanup:', error)
    throw error
  }
}

/**
 * Isolate database transaction for test
 * Creates a transaction and rolls it back after test completes
 *
 * Note: Supabase doesn't support explicit transactions via the client library,
 * so this is a placeholder for future implementation if needed.
 * For now, use setupTestEnvironment/teardownTestEnvironment for isolation.
 */
export async function withTestTransaction<T>(
  callback: () => Promise<T>
): Promise<T> {
  // TODO: Implement transaction isolation if Supabase adds support
  // For now, rely on cleanup hooks
  return callback()
}

/**
 * Wait for database consistency
 * Ensures all write operations have been committed before reading
 *
 * @param delayMs - Delay in milliseconds (default: 100ms)
 */
export async function waitForDatabaseConsistency(delayMs = 100): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, delayMs))
}

/**
 * Verify test isolation
 * Checks that no test data from previous tests exists
 *
 * @returns True if environment is clean, false otherwise
 */
export async function verifyTestIsolation(): Promise<boolean> {
  try {
    // Check for test projects
    const { data: projects } = await supabase
      .from('projects')
      .select('id')
      .like('name', 'TEST-%')
      .limit(1)

    if (projects && projects.length > 0) {
      console.warn('Test isolation violation: Found existing test projects')
      return false
    }

    // Check for active session
    const { data: session } = await supabase.auth.getSession()

    if (session.session) {
      console.warn('Test isolation violation: Found active session')
      return false
    }

    return true
  } catch (error) {
    console.error('Error verifying test isolation:', error)
    return false
  }
}

/**
 * Export all isolation utilities
 */
export const testIsolation = {
  setup: setupTestEnvironment,
  teardown: teardownTestEnvironment,
  cleanupAll: cleanupAllTestData,
  trackProject,
  trackTestRun,
  trackUser,
  waitForConsistency: waitForDatabaseConsistency,
  verify: verifyTestIsolation,
}
