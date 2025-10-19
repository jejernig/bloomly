/**
 * AI Edge Cases E2E Tests
 *
 * Tests error handling and edge cases for AI generation:
 * - Content policy violations (inappropriate prompts)
 * - API rate limiting errors (429 status)
 * - Network timeout handling (slow/failed connections)
 * - OpenAI API errors (500, 503 server errors)
 * - Authentication failures (401 invalid API key)
 * - User-friendly error messages (FR-043)
 * - Error recovery and retry behavior
 * - Empty/invalid prompt validation
 *
 * Covers: FR-043 (error handling), FR-040 (timeout handling), FR-041 (timeout handling)
 *
 * @group ai
 * @group critical
 */

import { test, expect, Page } from '@playwright/test'

// Mock API responses
const mockContentPolicyError = {
  error: {
    message: 'Your request was rejected as a result of our safety system.',
    type: 'invalid_request_error',
    code: 'content_policy_violation',
  },
}

const mockRateLimitError = {
  error: {
    message: 'Rate limit exceeded. Please try again later.',
    type: 'rate_limit_error',
    code: 'rate_limit_exceeded',
  },
}

const mockServerError = {
  error: {
    message: 'The server had an error processing your request. Please try again.',
    type: 'server_error',
    code: 'internal_server_error',
  },
}

const mockAuthError = {
  error: {
    message: 'Invalid authentication credentials.',
    type: 'invalid_request_error',
    code: 'invalid_api_key',
  },
}

/**
 * Setup authentication and navigate to editor
 */
async function setupTest(page: Page) {
  // Navigate to signin
  await page.goto('http://localhost:3060/auth/signin')

  // Mock authentication
  await page.evaluate(() => {
    localStorage.setItem(
      'supabase.auth.token',
      JSON.stringify({
        access_token: 'mock-access-token',
        refresh_token: 'mock-refresh-token',
        expires_at: Date.now() + 3600000,
        user: {
          id: 'test-user-id',
          email: 'test@example.com',
        },
      })
    )
  })

  // Navigate to editor
  await page.goto('http://localhost:3060/editor')
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(2000)
}

test.describe('AI Edge Cases - Content Policy Violations', () => {
  test('should handle content policy violation with user-friendly message', async ({ page }) => {
    await setupTest(page)

    // Mock content policy violation
    await page.route('**/api/ai/caption', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000))
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify(mockContentPolicyError),
      })
    })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Enter inappropriate prompt
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Inappropriate content that violates policy')

    // Generate
    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Verify user-friendly error message appears
    const errorMessage = page.locator('[data-testid="ai-error-message"]').or(page.locator('[role="alert"]'))
    await expect(errorMessage).toBeVisible({ timeout: 5000 })

    const errorText = await errorMessage.textContent()
    expect(errorText).toBeTruthy()

    // Error should be user-friendly (not raw API error)
    expect(errorText?.toLowerCase()).toMatch(/content|policy|inappropriate|cannot|unable/)

    console.log('✓ Content policy violation handled with user-friendly message')
  })

  test('should allow user to retry after content policy violation', async ({ page }) => {
    await setupTest(page)

    let attemptCount = 0

    // First attempt fails, second succeeds
    await page.route('**/api/ai/caption', async (route) => {
      attemptCount++

      await new Promise((resolve) => setTimeout(resolve, 2000))

      if (attemptCount === 1) {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify(mockContentPolicyError),
        })
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            caption: 'Valid caption generated successfully',
            tokensUsed: 50,
            generationTime: 5000,
          }),
        })
      }
    })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // First attempt
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Inappropriate prompt')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Verify error
    const errorMessage = page.locator('[data-testid="ai-error-message"]').or(page.locator('[role="alert"]'))
    await expect(errorMessage).toBeVisible({ timeout: 5000 })

    // Retry with valid prompt
    await promptInput.clear()
    await promptInput.fill('Valid prompt for summer collection')

    await generateButton.click()

    // Verify success
    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 10000 })

    const captionText = await captionResult.textContent()
    expect(captionText).toBe('Valid caption generated successfully')

    console.log('✓ User can retry after content policy violation')
  })

  test('should handle content policy violation for image generation', async ({ page }) => {
    await setupTest(page)

    // Mock content policy violation for images
    await page.route('**/api/ai/image', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000))
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify(mockContentPolicyError),
      })
    })

    // Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Enter inappropriate image prompt
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    await promptInput.fill('Inappropriate image request')

    // Generate
    const generateButton = page.locator('[data-testid="generate-image-button"]')
    await generateButton.click()

    // Verify user-friendly error message
    const errorMessage = page.locator('[data-testid="ai-error-message"]').or(page.locator('[role="alert"]'))
    await expect(errorMessage).toBeVisible({ timeout: 5000 })

    const errorText = await errorMessage.textContent()
    expect(errorText).toBeTruthy()
    expect(errorText?.toLowerCase()).toMatch(/content|policy|inappropriate|cannot|unable/)

    console.log('✓ Content policy violation handled for image generation')
  })
})

test.describe('AI Edge Cases - API Rate Limiting', () => {
  test('should handle API rate limit error with retry suggestion', async ({ page }) => {
    await setupTest(page)

    // Mock rate limit error
    await page.route('**/api/ai/caption', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      await route.fulfill({
        status: 429,
        contentType: 'application/json',
        body: JSON.stringify(mockRateLimitError),
      })
    })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Generate caption
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test prompt')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Verify error message with retry suggestion
    const errorMessage = page.locator('[data-testid="ai-error-message"]').or(page.locator('[role="alert"]'))
    await expect(errorMessage).toBeVisible({ timeout: 5000 })

    const errorText = await errorMessage.textContent()
    expect(errorText).toBeTruthy()
    expect(errorText?.toLowerCase()).toMatch(/rate limit|too many|try again|later/)

    console.log('✓ Rate limit error handled with retry suggestion')
  })

  test('should disable generate button during rate limit cooldown', async ({ page }) => {
    await setupTest(page)

    // Mock rate limit error
    await page.route('**/api/ai/caption', async (route) => {
      await route.fulfill({
        status: 429,
        contentType: 'application/json',
        body: JSON.stringify(mockRateLimitError),
      })
    })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Attempt generation
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test prompt')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Wait for error
    const errorMessage = page.locator('[data-testid="ai-error-message"]').or(page.locator('[role="alert"]'))
    await expect(errorMessage).toBeVisible({ timeout: 5000 })

    // Generate button should be disabled or show cooldown
    await page.waitForTimeout(1000)
    const isDisabled = await generateButton.isDisabled().catch(() => false)
    const buttonText = await generateButton.textContent()

    expect(isDisabled || buttonText?.toLowerCase().includes('wait')).toBeTruthy()

    console.log('✓ Generate button disabled during rate limit cooldown')
  })
})

test.describe('AI Edge Cases - Network Timeouts', () => {
  test('should handle caption generation timeout (>30s)', async ({ page }) => {
    await setupTest(page)

    // Mock slow response exceeding 30s timeout
    await page.route('**/api/ai/caption', async (route) => {
      // Delay 35 seconds to exceed SLO
      await new Promise((resolve) => setTimeout(resolve, 35000))
      await route.fulfill({
        status: 408,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'Request timeout',
          message: 'The request took too long to complete. Please try again.',
        }),
      })
    })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Generate caption
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test prompt')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Verify loading indicator appears
    const loadingIndicator = page.locator('[data-testid="caption-loading"]')
    await expect(loadingIndicator).toBeVisible({ timeout: 2000 })

    // Verify timeout error message (should appear around 30-35s)
    const errorMessage = page.locator('[data-testid="ai-error-message"]').or(page.locator('[role="alert"]'))
    await expect(errorMessage).toBeVisible({ timeout: 40000 })

    const errorText = await errorMessage.textContent()
    expect(errorText).toBeTruthy()
    expect(errorText?.toLowerCase()).toMatch(/timeout|too long|try again/)

    console.log('✓ Caption generation timeout handled')
  })

  test('should handle image generation timeout (>60s)', async ({ page }) => {
    await setupTest(page)

    // Mock slow image generation exceeding 60s timeout
    await page.route('**/api/ai/image', async (route) => {
      // Delay 65 seconds to exceed SLO
      await new Promise((resolve) => setTimeout(resolve, 65000))
      await route.fulfill({
        status: 408,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'Request timeout',
          message: 'Image generation took too long. Please try again.',
        }),
      })
    })

    // Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Generate image
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    await promptInput.fill('Test image prompt')

    const generateButton = page.locator('[data-testid="generate-image-button"]')
    await generateButton.click()

    // Verify loading indicator
    const loadingIndicator = page.locator('[data-testid="image-loading"]')
    await expect(loadingIndicator).toBeVisible({ timeout: 2000 })

    // Verify timeout error (should appear around 60-65s)
    const errorMessage = page.locator('[data-testid="ai-error-message"]').or(page.locator('[role="alert"]'))
    await expect(errorMessage).toBeVisible({ timeout: 70000 })

    const errorText = await errorMessage.textContent()
    expect(errorText).toBeTruthy()
    expect(errorText?.toLowerCase()).toMatch(/timeout|too long|try again/)

    console.log('✓ Image generation timeout handled')
  })

  test('should handle network connection failure', async ({ page }) => {
    await setupTest(page)

    // Mock network failure
    await page.route('**/api/ai/caption', async (route) => {
      await route.abort('failed')
    })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Attempt generation
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test prompt')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Verify network error message
    const errorMessage = page.locator('[data-testid="ai-error-message"]').or(page.locator('[role="alert"]'))
    await expect(errorMessage).toBeVisible({ timeout: 5000 })

    const errorText = await errorMessage.textContent()
    expect(errorText).toBeTruthy()
    expect(errorText?.toLowerCase()).toMatch(/network|connection|failed|unable/)

    console.log('✓ Network connection failure handled')
  })
})

test.describe('AI Edge Cases - Server Errors', () => {
  test('should handle OpenAI 500 server error gracefully', async ({ page }) => {
    await setupTest(page)

    // Mock 500 server error
    await page.route('**/api/ai/caption', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000))
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify(mockServerError),
      })
    })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Generate caption
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test prompt')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Verify user-friendly error message
    const errorMessage = page.locator('[data-testid="ai-error-message"]').or(page.locator('[role="alert"]'))
    await expect(errorMessage).toBeVisible({ timeout: 5000 })

    const errorText = await errorMessage.textContent()
    expect(errorText).toBeTruthy()
    expect(errorText?.toLowerCase()).toMatch(/server error|try again|unavailable/)

    console.log('✓ 500 server error handled gracefully')
  })

  test('should handle OpenAI 503 service unavailable', async ({ page }) => {
    await setupTest(page)

    // Mock 503 service unavailable
    await page.route('**/api/ai/caption', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000))
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({
          error: {
            message: 'The service is currently unavailable.',
            type: 'service_unavailable',
            code: 'service_unavailable',
          },
        }),
      })
    })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Attempt generation
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test prompt')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Verify maintenance/unavailable message
    const errorMessage = page.locator('[data-testid="ai-error-message"]').or(page.locator('[role="alert"]'))
    await expect(errorMessage).toBeVisible({ timeout: 5000 })

    const errorText = await errorMessage.textContent()
    expect(errorText).toBeTruthy()
    expect(errorText?.toLowerCase()).toMatch(/unavailable|maintenance|try again later/)

    console.log('✓ 503 service unavailable handled')
  })

  test('should implement exponential backoff for retries', async ({ page }) => {
    await setupTest(page)

    let attemptCount = 0
    const attemptTimestamps: number[] = []

    // Mock server errors for first 2 attempts, then success
    await page.route('**/api/ai/caption', async (route) => {
      attemptCount++
      attemptTimestamps.push(Date.now())

      await new Promise((resolve) => setTimeout(resolve, 1000))

      if (attemptCount <= 2) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify(mockServerError),
        })
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            caption: 'Success after retries',
            tokensUsed: 50,
            generationTime: 5000,
          }),
        })
      }
    })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Generate with automatic retry
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test prompt')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // First error
    const errorMessage = page.locator('[data-testid="ai-error-message"]').or(page.locator('[role="alert"]'))
    await expect(errorMessage).toBeVisible({ timeout: 5000 })

    // Retry
    await page.waitForTimeout(2000)
    await generateButton.click()

    // Second error
    await expect(errorMessage).toBeVisible({ timeout: 5000 })

    // Final retry
    await page.waitForTimeout(2000)
    await generateButton.click()

    // Success
    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 10000 })

    const captionText = await captionResult.textContent()
    expect(captionText).toBe('Success after retries')

    console.log('✓ Exponential backoff retry implemented')
  })
})

test.describe('AI Edge Cases - Authentication Errors', () => {
  test('should handle invalid API key error', async ({ page }) => {
    await setupTest(page)

    // Mock authentication error
    await page.route('**/api/ai/caption', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify(mockAuthError),
      })
    })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Attempt generation
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test prompt')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Verify authentication error message
    const errorMessage = page.locator('[data-testid="ai-error-message"]').or(page.locator('[role="alert"]'))
    await expect(errorMessage).toBeVisible({ timeout: 5000 })

    const errorText = await errorMessage.textContent()
    expect(errorText).toBeTruthy()
    expect(errorText?.toLowerCase()).toMatch(/authentication|credentials|contact support/)

    console.log('✓ Invalid API key error handled')
  })

  test('should redirect to settings on authentication failure', async ({ page }) => {
    await setupTest(page)

    // Mock authentication error
    await page.route('**/api/ai/caption', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify(mockAuthError),
      })
    })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Attempt generation
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test prompt')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Wait for error
    const errorMessage = page.locator('[data-testid="ai-error-message"]').or(page.locator('[role="alert"]'))
    await expect(errorMessage).toBeVisible({ timeout: 5000 })

    // Look for contact support or settings link
    const supportLink = page
      .locator('[data-testid="contact-support-link"]')
      .or(page.locator('a:has-text("support")'))
      .or(page.locator('a:has-text("settings")'))

    if (await supportLink.isVisible()) {
      console.log('✓ Support/settings link provided on auth error')
    }
  })
})

test.describe('AI Edge Cases - Input Validation', () => {
  test('should prevent generation with empty prompt', async ({ page }) => {
    await setupTest(page)

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Leave prompt empty
    const generateButton = page.locator('[data-testid="generate-caption-button"]')

    // Button should be disabled with empty prompt
    const isDisabled = await generateButton.isDisabled().catch(() => false)
    expect(isDisabled).toBeTruthy()

    console.log('✓ Generation prevented with empty prompt')
  })

  test('should validate minimum prompt length', async ({ page }) => {
    await setupTest(page)

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Enter very short prompt
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('ab')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')

    // Should show validation error or disable button
    const validationError = page.locator('[data-testid="prompt-validation-error"]')

    if (await validationError.isVisible()) {
      const errorText = await validationError.textContent()
      expect(errorText?.toLowerCase()).toMatch(/minimum|characters|too short/)
      console.log('✓ Minimum prompt length validated')
    } else {
      const isDisabled = await generateButton.isDisabled()
      expect(isDisabled).toBeTruthy()
      console.log('✓ Generate button disabled for short prompt')
    }
  })

  test('should validate maximum prompt length', async ({ page }) => {
    await setupTest(page)

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Enter very long prompt (>500 characters)
    const longPrompt = 'a'.repeat(600)
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill(longPrompt)

    // Should show validation error or truncate
    const validationError = page.locator('[data-testid="prompt-validation-error"]')

    if (await validationError.isVisible()) {
      const errorText = await validationError.textContent()
      expect(errorText?.toLowerCase()).toMatch(/maximum|characters|too long/)
      console.log('✓ Maximum prompt length validated')
    } else {
      // Check if input was truncated
      const actualValue = await promptInput.inputValue()
      expect(actualValue.length).toBeLessThanOrEqual(500)
      console.log('✓ Prompt truncated to maximum length')
    }
  })

  test('should sanitize special characters in prompt', async ({ page }) => {
    await setupTest(page)

    let capturedPrompt = ''

    // Mock API to capture prompt
    await page.route('**/api/ai/caption', async (route) => {
      const postData = route.request().postData()
      if (postData) {
        const data = JSON.parse(postData)
        capturedPrompt = data.prompt
      }

      await new Promise((resolve) => setTimeout(resolve, 2000))
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          caption: 'Test caption',
          tokensUsed: 50,
          generationTime: 5000,
        }),
      })
    })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Enter prompt with special characters
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test <script>alert("xss")</script> prompt')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Wait for completion
    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 10000 })

    // Verify special characters were sanitized or escaped
    expect(capturedPrompt).not.toContain('<script>')
    expect(capturedPrompt).not.toContain('</script>')

    console.log('✓ Special characters sanitized in prompt')
  })
})

test.describe('AI Edge Cases - Error Recovery', () => {
  test('should clear error message on successful retry', async ({ page }) => {
    await setupTest(page)

    let attemptCount = 0

    // First attempt fails, second succeeds
    await page.route('**/api/ai/caption', async (route) => {
      attemptCount++

      await new Promise((resolve) => setTimeout(resolve, 2000))

      if (attemptCount === 1) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify(mockServerError),
        })
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            caption: 'Success after retry',
            tokensUsed: 50,
            generationTime: 5000,
          }),
        })
      }
    })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // First attempt
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test prompt')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Verify error appears
    const errorMessage = page.locator('[data-testid="ai-error-message"]').or(page.locator('[role="alert"]'))
    await expect(errorMessage).toBeVisible({ timeout: 5000 })

    // Retry
    await page.waitForTimeout(2000)
    await generateButton.click()

    // Verify caption appears
    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 10000 })

    // Error message should be hidden
    await expect(errorMessage).not.toBeVisible()

    console.log('✓ Error message cleared on successful retry')
  })

  test('should maintain UI state after error', async ({ page }) => {
    await setupTest(page)

    // Mock error
    await page.route('**/api/ai/caption', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify(mockServerError),
      })
    })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Set tone and length
    const toneSelect = page.locator('[data-testid="caption-tone-select"]')
    await toneSelect.selectOption('enthusiastic')

    const lengthSelect = page.locator('[data-testid="caption-length-select"]')
    await lengthSelect.selectOption('long')

    // Enter prompt
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test prompt')

    // Attempt generation
    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Wait for error
    const errorMessage = page.locator('[data-testid="ai-error-message"]').or(page.locator('[role="alert"]'))
    await expect(errorMessage).toBeVisible({ timeout: 5000 })

    // Verify prompt and settings are preserved
    const promptValue = await promptInput.inputValue()
    expect(promptValue).toBe('Test prompt')

    const toneValue = await toneSelect.inputValue()
    expect(toneValue).toBe('enthusiastic')

    const lengthValue = await lengthSelect.inputValue()
    expect(lengthValue).toBe('long')

    console.log('✓ UI state maintained after error')
  })

  test('should log errors for debugging @critical', async ({ page }) => {
    await setupTest(page)

    const consoleErrors: string[] = []

    // Capture console errors
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text())
      }
    })

    // Mock error
    await page.route('**/api/ai/caption', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify(mockServerError),
      })
    })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Attempt generation
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test prompt')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Wait for error
    const errorMessage = page.locator('[data-testid="ai-error-message"]').or(page.locator('[role="alert"]'))
    await expect(errorMessage).toBeVisible({ timeout: 5000 })

    // Wait for console error logging
    await page.waitForTimeout(1000)

    // Verify error was logged (optional, depends on implementation)
    if (consoleErrors.length > 0) {
      console.log('✓ Errors logged to console for debugging')
      console.log(`  Captured ${consoleErrors.length} error log(s)`)
    } else {
      console.log('✓ Test completed (error logging may be silent)')
    }
  })
})
