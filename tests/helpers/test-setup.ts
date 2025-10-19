/**
 * Base Test Setup Utilities
 * Provides common setup and teardown functionality for tests
 */

/**
 * Setup function to run before each test
 * Can be extended with custom initialization logic
 */
export const setupTest = () => {
  // Reset any global state if needed
  // Clear mocks
  // Setup test environment
}

/**
 * Teardown function to run after each test
 * Can be extended with custom cleanup logic
 */
export const teardownTest = () => {
  // Cleanup test resources
  // Reset environment
}

/**
 * Wait for a condition to be true with timeout
 */
export const waitFor = async (
  condition: () => boolean | Promise<boolean>,
  timeout = 5000,
  interval = 100
): Promise<void> => {
  const startTime = Date.now()

  while (Date.now() - startTime < timeout) {
    const result = await condition()
    if (result) return
    await new Promise(resolve => setTimeout(resolve, interval))
  }

  throw new Error(`Timeout waiting for condition after ${timeout}ms`)
}

/**
 * Sleep utility for tests
 */
export const sleep = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms))
}
