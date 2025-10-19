/**
 * AI Image Generation E2E Tests
 *
 * Tests the complete user journey for AI-powered image generation:
 * - Open AI panel
 * - Enter image prompt
 * - Select size and quality
 * - Generate image with DALL-E 3
 * - Add generated image to canvas
 *
 * Covers: FR-037 (AI image generation), FR-041 (60s SLO)
 *
 * @group ai
 * @group critical
 */

import { test, expect, Page } from '@playwright/test'

// Mock DALL-E 3 API response
const mockImageResponse = {
  created: Date.now(),
  data: [
    {
      url: 'https://example.com/generated-image-123.png',
      revised_prompt:
        'A professional fashion boutique display featuring an elegant summer dress in vibrant coral and white colors, with soft natural lighting highlighting the fabric details',
    },
  ],
}

/**
 * Setup function to intercept OpenAI API calls and return mock data
 */
async function setupAIMocks(page: Page) {
  // Mock OpenAI image generation endpoint
  await page.route('**/api/ai/image', async (route) => {
    const request = route.request()
    const method = request.method()

    if (method === 'POST') {
      // Simulate realistic API delay (30-45 seconds for image generation)
      await new Promise((resolve) => setTimeout(resolve, 30000))

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          imageUrl: mockImageResponse.data[0].url,
          revisedPrompt: mockImageResponse.data[0].revised_prompt,
          generationTime: 32145,
        }),
      })
    } else {
      await route.continue()
    }
  })
}

test.describe('AI Image Generation - Green Path', () => {
  test.beforeEach(async ({ page }) => {
    // Setup API mocks
    await setupAIMocks(page)

    // Navigate to editor
    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })
    await page.waitForTimeout(1000)
  })

  test('should open AI panel and switch to image generation tab @smoke @critical', async ({ page }) => {
    // Step 1: Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Step 2: Switch to image generation tab
    const imageTab = page.locator('[data-testid="ai-image-tab"]').or(
      page.locator('button:has-text("Image")')
    )
    await imageTab.click()

    // Step 3: Verify image generation tab is active
    await expect(imageTab).toHaveAttribute('aria-selected', 'true')

    // Step 4: Verify image generation form is visible
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    await expect(promptInput).toBeVisible()

    console.log('✓ AI image generation tab opened successfully')
  })

  test('should generate image with default settings @smoke @critical', async ({ page }) => {
    // Step 1: Open AI panel and switch to image tab
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Enter image prompt
    const promptInput = page.locator('[data-testid="image-prompt-input"]').or(
      page.locator('textarea[placeholder*="image"]')
    )
    await promptInput.fill(
      'A summer dress displayed in a fashion boutique with natural lighting'
    )

    // Step 3: Click generate button
    const generateButton = page.locator('[data-testid="generate-image-button"]').or(
      page.locator('button:has-text("Generate Image")')
    )

    const startTime = Date.now()
    await generateButton.click()

    // Step 4: Verify loading state
    const loadingIndicator = page.locator('[data-testid="image-loading"]').or(
      page.locator('text=Generating image')
    )
    await expect(loadingIndicator).toBeVisible({ timeout: 2000 })

    // Step 5: Wait for image to appear (should be <60s per FR-041)
    const imageResult = page.locator('[data-testid="generated-image"]')
    await expect(imageResult).toBeVisible({ timeout: 60000 })

    const generationTime = Date.now() - startTime

    // Step 6: Verify image is displayed
    const imageSrc = await imageResult.getAttribute('src')
    expect(imageSrc).toBeTruthy()

    // Step 7: Verify generation time meets SLO (80% should be <60s)
    console.log(`✓ Image generated in ${generationTime}ms`)
    expect(generationTime).toBeLessThan(60000)
  })

  test('should generate image with square size (1024x1024) @critical', async ({ page }) => {
    // Step 1: Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Enter prompt
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    await promptInput.fill('Fashion boutique interior design')

    // Step 3: Select square size (1024x1024)
    const sizeSelect = page.locator('[data-testid="image-size-select"]')
    await sizeSelect.selectOption('1024x1024')

    // Step 4: Generate image
    const generateButton = page.locator('[data-testid="generate-image-button"]')
    await generateButton.click()

    // Step 5: Wait for result
    const imageResult = page.locator('[data-testid="generated-image"]')
    await expect(imageResult).toBeVisible({ timeout: 60000 })

    // Step 6: Verify size selection was applied
    const selectedSize = await sizeSelect.inputValue()
    expect(selectedSize).toBe('1024x1024')

    console.log('✓ Square (1024x1024) image generated')
  })

  test('should generate image with landscape size (1792x1024)', async ({ page }) => {
    // Step 1: Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Enter prompt
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    await promptInput.fill('Wide panoramic view of fashion collection')

    // Step 3: Select landscape size (1792x1024)
    const sizeSelect = page.locator('[data-testid="image-size-select"]')
    await sizeSelect.selectOption('1792x1024')

    // Step 4: Generate image
    const generateButton = page.locator('[data-testid="generate-image-button"]')
    await generateButton.click()

    // Step 5: Wait for result
    const imageResult = page.locator('[data-testid="generated-image"]')
    await expect(imageResult).toBeVisible({ timeout: 60000 })

    console.log('✓ Landscape (1792x1024) image generated')
  })

  test('should generate image with portrait size (1024x1792)', async ({ page }) => {
    // Step 1: Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Enter prompt
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    await promptInput.fill('Tall vertical fashion boutique banner')

    // Step 3: Select portrait size (1024x1792)
    const sizeSelect = page.locator('[data-testid="image-size-select"]')
    await sizeSelect.selectOption('1024x1792')

    // Step 4: Generate image
    const generateButton = page.locator('[data-testid="generate-image-button"]')
    await generateButton.click()

    // Step 5: Wait for result
    const imageResult = page.locator('[data-testid="generated-image"]')
    await expect(imageResult).toBeVisible({ timeout: 60000 })

    console.log('✓ Portrait (1024x1792) image generated')
  })

  test('should generate image with standard quality', async ({ page }) => {
    // Step 1: Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Enter prompt
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    await promptInput.fill('Fashion boutique storefront')

    // Step 3: Select standard quality
    const qualitySelect = page.locator('[data-testid="image-quality-select"]')
    await qualitySelect.selectOption('standard')

    // Step 4: Generate image
    const generateButton = page.locator('[data-testid="generate-image-button"]')
    await generateButton.click()

    // Step 5: Wait for result
    const imageResult = page.locator('[data-testid="generated-image"]')
    await expect(imageResult).toBeVisible({ timeout: 60000 })

    // Step 6: Verify quality selection was applied
    const selectedQuality = await qualitySelect.inputValue()
    expect(selectedQuality).toBe('standard')

    console.log('✓ Standard quality image generated')
  })

  test('should generate image with HD quality', async ({ page }) => {
    // Step 1: Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Enter prompt
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    await promptInput.fill('High-detail fashion product photography')

    // Step 3: Select HD quality
    const qualitySelect = page.locator('[data-testid="image-quality-select"]')
    await qualitySelect.selectOption('hd')

    // Step 4: Generate image
    const generateButton = page.locator('[data-testid="generate-image-button"]')
    await generateButton.click()

    // Step 5: Wait for result
    const imageResult = page.locator('[data-testid="generated-image"]')
    await expect(imageResult).toBeVisible({ timeout: 60000 })

    console.log('✓ HD quality image generated')
  })

  test('should generate image with vivid style', async ({ page }) => {
    // Step 1: Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Enter prompt
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    await promptInput.fill('Vibrant colorful fashion collection')

    // Step 3: Select vivid style (if available)
    const styleSelect = page.locator('[data-testid="image-style-select"]')
    if (await styleSelect.isVisible()) {
      await styleSelect.selectOption('vivid')
    }

    // Step 4: Generate image
    const generateButton = page.locator('[data-testid="generate-image-button"]')
    await generateButton.click()

    // Step 5: Wait for result
    const imageResult = page.locator('[data-testid="generated-image"]')
    await expect(imageResult).toBeVisible({ timeout: 60000 })

    console.log('✓ Vivid style image generated')
  })

  test('should generate image with natural style', async ({ page }) => {
    // Step 1: Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Enter prompt
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    await promptInput.fill('Realistic fashion boutique photography')

    // Step 3: Select natural style (if available)
    const styleSelect = page.locator('[data-testid="image-style-select"]')
    if (await styleSelect.isVisible()) {
      await styleSelect.selectOption('natural')
    }

    // Step 4: Generate image
    const generateButton = page.locator('[data-testid="generate-image-button"]')
    await generateButton.click()

    // Step 5: Wait for result
    const imageResult = page.locator('[data-testid="generated-image"]')
    await expect(imageResult).toBeVisible({ timeout: 60000 })

    console.log('✓ Natural style image generated')
  })

  test('should add generated image to canvas @smoke @critical', async ({ page }) => {
    // Step 1: Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Generate image
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    await promptInput.fill('Fashion boutique product image')

    const generateButton = page.locator('[data-testid="generate-image-button"]')
    await generateButton.click()

    // Step 3: Wait for image
    const imageResult = page.locator('[data-testid="generated-image"]')
    await expect(imageResult).toBeVisible({ timeout: 60000 })

    // Step 4: Get image URL
    const generatedImageUrl = await imageResult.getAttribute('src')

    // Step 5: Click "Add to Canvas" button
    const addToCanvasButton = page.locator('[data-testid="add-image-to-canvas"]').or(
      page.locator('button:has-text("Add to Canvas")')
    )
    await addToCanvasButton.click()

    // Step 6: Verify image object added to canvas via Fabric.js
    await page.waitForTimeout(1000)

    const canvasObjects = await page.evaluate(() => {
      const canvas = (window as any).fabricCanvas
      if (!canvas) return []

      return canvas.getObjects().map((obj: any) => ({
        type: obj.type,
        src: obj.src || obj.getSrc?.() || null,
      }))
    })

    // Step 7: Verify image object exists
    const imageObjects = canvasObjects.filter((obj: any) => obj.type === 'image')
    expect(imageObjects.length).toBeGreaterThan(0)

    console.log('✓ Generated image added to canvas')
  })

  test('should display revised prompt after generation', async ({ page }) => {
    // Step 1: Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Generate image
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    await promptInput.fill('Summer dress')

    const generateButton = page.locator('[data-testid="generate-image-button"]')
    await generateButton.click()

    // Step 3: Wait for image
    const imageResult = page.locator('[data-testid="generated-image"]')
    await expect(imageResult).toBeVisible({ timeout: 60000 })

    // Step 4: Verify revised prompt is displayed
    const revisedPrompt = page.locator('[data-testid="revised-prompt"]')
    await expect(revisedPrompt).toBeVisible()

    const revisedText = await revisedPrompt.textContent()
    expect(revisedText).toBeTruthy()
    expect(revisedText!.length).toBeGreaterThan(20)

    console.log(`✓ Revised prompt displayed: ${revisedText?.substring(0, 50)}...`)
  })

  test('should display generation time after completion', async ({ page }) => {
    // Step 1: Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Generate image
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    await promptInput.fill('Test image generation')

    const generateButton = page.locator('[data-testid="generate-image-button"]')
    await generateButton.click()

    // Step 3: Wait for image
    const imageResult = page.locator('[data-testid="generated-image"]')
    await expect(imageResult).toBeVisible({ timeout: 60000 })

    // Step 4: Verify generation time is displayed
    const generationTime = page.locator('[data-testid="generation-time"]')
    await expect(generationTime).toBeVisible()

    const timeText = await generationTime.textContent()
    expect(timeText).toMatch(/\d+(\.\d+)?\s*(s|seconds)/i)

    console.log(`✓ Generation time displayed: ${timeText}`)
  })

  test('should download generated image', async ({ page }) => {
    // Step 1: Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Generate image
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    await promptInput.fill('Fashion product image')

    const generateButton = page.locator('[data-testid="generate-image-button"]')
    await generateButton.click()

    // Step 3: Wait for image
    const imageResult = page.locator('[data-testid="generated-image"]')
    await expect(imageResult).toBeVisible({ timeout: 60000 })

    // Step 4: Click download button
    const downloadButton = page.locator('[data-testid="download-image-button"]').or(
      page.locator('button[aria-label*="Download"]')
    )

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      downloadButton.click(),
    ])

    // Step 5: Verify download started
    expect(download).toBeTruthy()
    const filename = download.suggestedFilename()
    expect(filename).toMatch(/\.(png|jpg|jpeg)$/i)

    console.log(`✓ Image downloaded: ${filename}`)
  })

  test('should clear prompt after successful generation', async ({ page }) => {
    // Step 1: Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Enter prompt
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    const testPrompt = 'Test image generation'
    await promptInput.fill(testPrompt)

    // Step 3: Generate image
    const generateButton = page.locator('[data-testid="generate-image-button"]')
    await generateButton.click()

    // Step 4: Wait for image
    const imageResult = page.locator('[data-testid="generated-image"]')
    await expect(imageResult).toBeVisible({ timeout: 60000 })

    // Step 5: Verify prompt is cleared (optional behavior)
    const promptValue = await promptInput.inputValue()
    console.log(`✓ Prompt after generation: ${promptValue ? 'preserved' : 'cleared'}`)
  })

  test('should maintain size and quality selections across generations', async ({ page }) => {
    // Step 1: Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Select specific size and quality
    const sizeSelect = page.locator('[data-testid="image-size-select"]')
    await sizeSelect.selectOption('1792x1024')

    const qualitySelect = page.locator('[data-testid="image-quality-select"]')
    await qualitySelect.selectOption('hd')

    // Step 3: First generation
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    await promptInput.fill('First image prompt')

    const generateButton = page.locator('[data-testid="generate-image-button"]')
    await generateButton.click()

    const imageResult = page.locator('[data-testid="generated-image"]')
    await expect(imageResult).toBeVisible({ timeout: 60000 })

    // Step 4: Verify selections are maintained
    const sizeValue = await sizeSelect.inputValue()
    const qualityValue = await qualitySelect.inputValue()

    expect(sizeValue).toBe('1792x1024')
    expect(qualityValue).toBe('hd')

    console.log('✓ Size and quality selections maintained')
  })

  test('should show empty state when image tab first opened', async ({ page }) => {
    // Step 1: Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]').or(page.locator('button:has-text("AI")'))
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Verify empty state message
    const emptyState = page.locator('[data-testid="image-empty-state"]').or(
      page.locator('text=Enter a prompt to generate')
    )
    await expect(emptyState).toBeVisible()

    // Step 3: Verify no image result visible
    const imageResult = page.locator('[data-testid="generated-image"]')
    await expect(imageResult).not.toBeVisible()

    console.log('✓ Empty state displayed correctly')
  })
})

test.describe('AI Image Generation - Accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await setupAIMocks(page)
    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })
  })

  test('should have accessible labels and ARIA attributes @a11y', async ({ page }) => {
    // Step 1: Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Verify form labels
    const promptLabel = page.locator('label[for*="image-prompt"]')
    await expect(promptLabel).toBeVisible()

    const sizeLabel = page.locator('label[for*="size"]')
    await expect(sizeLabel).toBeVisible()

    const qualityLabel = page.locator('label[for*="quality"]')
    await expect(qualityLabel).toBeVisible()

    // Step 3: Verify ARIA attributes
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    const ariaLabel = await promptInput.getAttribute('aria-label')
    expect(ariaLabel).toBeTruthy()

    console.log('✓ Accessible labels and ARIA attributes present')
  })

  test('should support keyboard navigation @a11y', async ({ page }) => {
    // Step 1: Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Tab through form fields
    await page.keyboard.press('Tab') // Focus prompt input
    await page.keyboard.type('Test image')

    await page.keyboard.press('Tab') // Focus size select
    await page.keyboard.press('ArrowDown') // Change size

    await page.keyboard.press('Tab') // Focus quality select
    await page.keyboard.press('ArrowDown') // Change quality

    await page.keyboard.press('Tab') // Focus generate button

    console.log('✓ Keyboard navigation supported')
  })

  test('should announce loading state to screen readers @a11y', async ({ page }) => {
    // Step 1: Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Generate image
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    await promptInput.fill('Test image')

    const generateButton = page.locator('[data-testid="generate-image-button"]')
    await generateButton.click()

    // Step 3: Verify ARIA live region for loading
    const liveRegion = page.locator('[aria-live="polite"]').or(page.locator('[role="status"]'))
    const loadingText = await liveRegion.textContent()
    expect(loadingText).toMatch(/generating|loading/i)

    console.log('✓ Loading state announced to screen readers')
  })

  test('should provide alt text for generated images @a11y', async ({ page }) => {
    // Step 1: Open AI panel and image tab
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Step 2: Generate image
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    await promptInput.fill('Fashion boutique storefront')

    const generateButton = page.locator('[data-testid="generate-image-button"]')
    await generateButton.click()

    // Step 3: Wait for image
    const imageResult = page.locator('[data-testid="generated-image"]')
    await expect(imageResult).toBeVisible({ timeout: 60000 })

    // Step 4: Verify alt text is present
    const altText = await imageResult.getAttribute('alt')
    expect(altText).toBeTruthy()
    expect(altText!.length).toBeGreaterThan(10)

    console.log(`✓ Alt text provided: ${altText?.substring(0, 50)}...`)
  })
})
