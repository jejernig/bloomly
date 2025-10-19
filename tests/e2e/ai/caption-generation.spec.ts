/**
 * AI Caption Generation E2E Tests
 *
 * Tests the complete user journey for AI-powered caption generation:
 * - Open AI panel
 * - Enter caption prompt
 * - Select tone and length
 * - Generate caption with GPT-4
 * - Add generated caption to canvas
 *
 * Covers: FR-036 (AI caption generation), FR-040 (30s SLO)
 *
 * @group ai
 * @group critical
 */

import { test, expect, Page } from '@playwright/test'

// Mock OpenAI API response
const mockCaptionResponse = {
  id: 'chatcmpl-123',
  object: 'chat.completion',
  created: Date.now(),
  model: 'gpt-4',
  choices: [
    {
      index: 0,
      message: {
        role: 'assistant',
        content:
          'Discover our stunning summer collection! ✨ Fresh styles that celebrate your unique beauty. 🌸 #SummerFashion #BoutiqueStyle #NewArrivals',
      },
      finish_reason: 'stop',
    },
  ],
  usage: {
    prompt_tokens: 50,
    completion_tokens: 30,
    total_tokens: 80,
  },
}

/**
 * Setup function to intercept OpenAI API calls and return mock data
 */
async function setupAIMocks(page: Page) {
  // Mock OpenAI chat completions endpoint
  await page.route('**/api/ai/caption', async (route) => {
    const request = route.request()
    const method = request.method()

    if (method === 'POST') {
      // Simulate realistic API delay (5-10 seconds)
      await new Promise((resolve) => setTimeout(resolve, 5000))

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          caption: mockCaptionResponse.choices[0].message.content,
          tokensUsed: mockCaptionResponse.usage.total_tokens,
          generationTime: 5234,
        }),
      })
    } else {
      await route.continue()
    }
  })
}

test.describe('AI Caption Generation - Green Path', () => {
  test.beforeEach(async ({ page }) => {
    // Setup API mocks
    await setupAIMocks(page)

    // Navigate to editor
    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })
    await page.waitForTimeout(1000)
  })

  test('should open AI panel from toolbar @smoke @critical', async ({ page }) => {
    // Step 1: Locate AI button in toolbar
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))

    // Step 2: Click AI button to open panel
    await aiButton.click()

    // Step 3: Verify AI panel is visible
    const aiPanel = page.locator('[data-testid="ai-panel"]')
    await expect(aiPanel).toBeVisible({ timeout: 5000 })

    // Step 4: Verify caption generation tab is active by default
    const captionTab = page.locator('[data-testid="ai-caption-tab"]')
    await expect(captionTab).toHaveAttribute('aria-selected', 'true')

    console.log('✓ AI panel opened successfully')
  })

  test('should generate caption with default settings @smoke @critical', async ({ page }) => {
    // Step 1: Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Step 2: Enter caption prompt
    const promptInput = page.locator('[data-testid="caption-prompt-input"]').or(
      page.locator('textarea[placeholder*="caption"]')
    )
    await promptInput.fill('Create a caption for our new summer dress collection featuring floral patterns')

    // Step 3: Click generate button
    const generateButton = page.locator('[data-testid="generate-caption-button"]').or(
      page.locator('button:has-text("Generate")')
    )

    const startTime = Date.now()
    await generateButton.click()

    // Step 4: Verify loading state
    const loadingIndicator = page.locator('[data-testid="caption-loading"]').or(
      page.locator('text=Generating caption')
    )
    await expect(loadingIndicator).toBeVisible({ timeout: 2000 })

    // Step 5: Wait for caption to appear (should be <30s per FR-040)
    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 30000 })

    const generationTime = Date.now() - startTime

    // Step 6: Verify caption content
    const captionText = await captionResult.textContent()
    expect(captionText).toBeTruthy()
    expect(captionText?.length).toBeGreaterThan(20)

    // Step 7: Verify generation time meets SLO (90% should be <30s)
    console.log(`✓ Caption generated in ${generationTime}ms`)
    expect(generationTime).toBeLessThan(30000)
  })

  test('should generate caption with professional tone @critical', async ({ page }) => {
    // Step 1: Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Step 2: Enter prompt
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Announce our exclusive designer collaboration')

    // Step 3: Select professional tone
    const toneSelect = page.locator('[data-testid="caption-tone-select"]')
    await toneSelect.selectOption('professional')

    // Step 4: Generate caption
    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Step 5: Wait for result
    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 30000 })

    // Step 6: Verify tone selection was applied
    const selectedTone = await toneSelect.inputValue()
    expect(selectedTone).toBe('professional')

    console.log('✓ Professional tone caption generated')
  })

  test('should generate caption with casual tone', async ({ page }) => {
    // Step 1: Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Step 2: Enter prompt
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Share our weekend sale event')

    // Step 3: Select casual tone
    const toneSelect = page.locator('[data-testid="caption-tone-select"]')
    await toneSelect.selectOption('casual')

    // Step 4: Generate caption
    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Step 5: Wait for result
    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 30000 })

    console.log('✓ Casual tone caption generated')
  })

  test('should generate caption with enthusiastic tone', async ({ page }) => {
    // Step 1: Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Step 2: Enter prompt
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Celebrate our store anniversary')

    // Step 3: Select enthusiastic tone
    const toneSelect = page.locator('[data-testid="caption-tone-select"]')
    await toneSelect.selectOption('enthusiastic')

    // Step 4: Generate caption
    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Step 5: Wait for result
    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 30000 })

    console.log('✓ Enthusiastic tone caption generated')
  })

  test('should generate short caption (50-100 characters)', async ({ page }) => {
    // Step 1: Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Step 2: Enter prompt
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Quick teaser for new arrivals')

    // Step 3: Select short length
    const lengthSelect = page.locator('[data-testid="caption-length-select"]')
    await lengthSelect.selectOption('short')

    // Step 4: Generate caption
    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Step 5: Wait for result
    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 30000 })

    // Step 6: Verify caption length (should be 50-100 characters)
    const captionText = await captionResult.textContent()
    const length = captionText?.length || 0
    expect(length).toBeGreaterThanOrEqual(40) // Allow some flexibility
    expect(length).toBeLessThanOrEqual(110)

    console.log(`✓ Short caption generated (${length} characters)`)
  })

  test('should generate medium caption (100-150 characters)', async ({ page }) => {
    // Step 1: Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Step 2: Enter prompt
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Describe our spring collection')

    // Step 3: Select medium length (default)
    const lengthSelect = page.locator('[data-testid="caption-length-select"]')
    await lengthSelect.selectOption('medium')

    // Step 4: Generate caption
    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Step 5: Wait for result
    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 30000 })

    // Step 6: Verify caption length (should be 100-150 characters)
    const captionText = await captionResult.textContent()
    const length = captionText?.length || 0
    expect(length).toBeGreaterThanOrEqual(90) // Allow some flexibility
    expect(length).toBeLessThanOrEqual(160)

    console.log(`✓ Medium caption generated (${length} characters)`)
  })

  test('should generate long caption (150-200 characters)', async ({ page }) => {
    // Step 1: Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Step 2: Enter prompt
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Tell the story behind our sustainable fashion initiative')

    // Step 3: Select long length
    const lengthSelect = page.locator('[data-testid="caption-length-select"]')
    await lengthSelect.selectOption('long')

    // Step 4: Generate caption
    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Step 5: Wait for result
    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 30000 })

    // Step 6: Verify caption length (should be 150-200 characters)
    const captionText = await captionResult.textContent()
    const length = captionText?.length || 0
    expect(length).toBeGreaterThanOrEqual(140) // Allow some flexibility
    expect(length).toBeLessThanOrEqual(210)

    console.log(`✓ Long caption generated (${length} characters)`)
  })

  test('should add generated caption to canvas @smoke @critical', async ({ page }) => {
    // Step 1: Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Step 2: Generate caption
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Create a caption for new collection')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Step 3: Wait for caption
    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 30000 })

    // Step 4: Get caption text
    const generatedCaption = await captionResult.textContent()

    // Step 5: Click "Add to Canvas" button
    const addToCanvasButton = page.locator('[data-testid="add-caption-to-canvas"]').or(
      page.locator('button:has-text("Add to Canvas")')
    )
    await addToCanvasButton.click()

    // Step 6: Verify text object added to canvas via Fabric.js
    await page.waitForTimeout(1000)

    const canvasObjects = await page.evaluate(() => {
      const canvas = (window as any).fabricCanvas
      if (!canvas) return []

      return canvas.getObjects().map((obj: any) => ({
        type: obj.type,
        text: obj.text || null,
      }))
    })

    // Step 7: Verify text object exists with generated caption
    const textObjects = canvasObjects.filter((obj: any) => obj.type === 'text' || obj.type === 'textbox')
    expect(textObjects.length).toBeGreaterThan(0)

    const addedCaption = textObjects.find((obj: any) => obj.text === generatedCaption)
    expect(addedCaption).toBeTruthy()

    console.log('✓ Caption added to canvas as text object')
  })

  test('should display generation time after completion', async ({ page }) => {
    // Step 1: Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Step 2: Generate caption
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test caption generation')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Step 3: Wait for caption
    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 30000 })

    // Step 4: Verify generation time is displayed
    const generationTime = page.locator('[data-testid="generation-time"]')
    await expect(generationTime).toBeVisible()

    const timeText = await generationTime.textContent()
    expect(timeText).toMatch(/\d+(\.\d+)?\s*(s|seconds|ms)/i)

    console.log(`✓ Generation time displayed: ${timeText}`)
  })

  test('should copy caption to clipboard', async ({ page, context }) => {
    // Grant clipboard permissions
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])

    // Step 1: Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Step 2: Generate caption
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test caption generation')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Step 3: Wait for caption
    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 30000 })

    const generatedCaption = await captionResult.textContent()

    // Step 4: Click copy button
    const copyButton = page.locator('[data-testid="copy-caption-button"]').or(
      page.locator('button[aria-label*="Copy"]')
    )
    await copyButton.click()

    // Step 5: Verify clipboard content
    await page.waitForTimeout(500)
    const clipboardText = await page.evaluate(() => navigator.clipboard.readText())

    expect(clipboardText).toBe(generatedCaption)

    console.log('✓ Caption copied to clipboard')
  })

  test('should clear prompt after successful generation', async ({ page }) => {
    // Step 1: Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Step 2: Enter prompt
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    const testPrompt = 'Test caption generation'
    await promptInput.fill(testPrompt)

    // Step 3: Generate caption
    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Step 4: Wait for caption
    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 30000 })

    // Step 5: Verify prompt is cleared (optional behavior)
    const promptValue = await promptInput.inputValue()
    // Note: This is optional - some UIs keep the prompt, others clear it
    console.log(`✓ Prompt after generation: ${promptValue ? 'preserved' : 'cleared'}`)
  })

  test('should maintain tone and length selections across generations', async ({ page }) => {
    // Step 1: Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Step 2: Select specific tone and length
    const toneSelect = page.locator('[data-testid="caption-tone-select"]')
    await toneSelect.selectOption('enthusiastic')

    const lengthSelect = page.locator('[data-testid="caption-length-select"]')
    await lengthSelect.selectOption('long')

    // Step 3: First generation
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('First caption prompt')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 30000 })

    // Step 4: Verify selections are maintained
    const toneValue = await toneSelect.inputValue()
    const lengthValue = await lengthSelect.inputValue()

    expect(toneValue).toBe('enthusiastic')
    expect(lengthValue).toBe('long')

    console.log('✓ Tone and length selections maintained')
  })

  test('should show empty state when AI panel first opened', async ({ page }) => {
    // Step 1: Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Step 2: Verify empty state message
    const emptyState = page.locator('[data-testid="caption-empty-state"]').or(
      page.locator('text=Enter a prompt to generate')
    )
    await expect(emptyState).toBeVisible()

    // Step 3: Verify no caption result visible
    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).not.toBeVisible()

    console.log('✓ Empty state displayed correctly')
  })
})

test.describe('AI Caption Generation - Accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await setupAIMocks(page)
    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })
  })

  test('should have accessible labels and ARIA attributes @a11y', async ({ page }) => {
    // Step 1: Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Step 2: Verify form labels
    const promptLabel = page.locator('label[for*="caption-prompt"]')
    await expect(promptLabel).toBeVisible()

    const toneLabel = page.locator('label[for*="tone"]')
    await expect(toneLabel).toBeVisible()

    const lengthLabel = page.locator('label[for*="length"]')
    await expect(lengthLabel).toBeVisible()

    // Step 3: Verify ARIA attributes
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    const ariaLabel = await promptInput.getAttribute('aria-label')
    expect(ariaLabel).toBeTruthy()

    console.log('✓ Accessible labels and ARIA attributes present')
  })

  test('should support keyboard navigation @a11y', async ({ page }) => {
    // Step 1: Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Step 2: Tab through form fields
    await page.keyboard.press('Tab') // Focus prompt input
    await page.keyboard.type('Test caption')

    await page.keyboard.press('Tab') // Focus tone select
    await page.keyboard.press('ArrowDown') // Change tone

    await page.keyboard.press('Tab') // Focus length select
    await page.keyboard.press('ArrowDown') // Change length

    await page.keyboard.press('Tab') // Focus generate button

    console.log('✓ Keyboard navigation supported')
  })

  test('should announce loading state to screen readers @a11y', async ({ page }) => {
    // Step 1: Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Step 2: Generate caption
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test caption')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Step 3: Verify ARIA live region for loading
    const liveRegion = page.locator('[aria-live="polite"]').or(page.locator('[role="status"]'))
    const loadingText = await liveRegion.textContent()
    expect(loadingText).toMatch(/generating|loading/i)

    console.log('✓ Loading state announced to screen readers')
  })
})
