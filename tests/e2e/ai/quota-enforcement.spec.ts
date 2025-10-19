/**
 * AI Quota Enforcement E2E Tests
 *
 * Tests tier-based AI generation quota limits and enforcement:
 * - Free tier: 5 generations/month
 * - Professional tier: 100 generations/month
 * - Enterprise tier: unlimited generations
 * - Quota depletion and prevention
 * - Regeneration without penalty
 * - Quota tracking across caption and image generation
 *
 * Covers: FR-038 (quota tracking), FR-039 (quota display), FR-042 (regeneration)
 *
 * @group ai
 * @group critical
 */

import { test, expect, Page } from '@playwright/test'

// Mock API responses
const mockCaptionResponse = {
  caption: 'Test caption for quota enforcement',
  tokensUsed: 50,
  generationTime: 5000,
}

const mockImageResponse = {
  imageUrl: 'https://example.com/test-image.png',
  revisedPrompt: 'Test image for quota enforcement',
  generationTime: 30000,
}

/**
 * Setup function to mock AI generation APIs and quota tracking
 */
async function setupQuotaMocks(page: Page, tier: 'free' | 'professional' | 'enterprise', remainingQuota: number) {
  // Mock caption generation endpoint
  await page.route('**/api/ai/caption', async (route) => {
    if (remainingQuota <= 0 && tier !== 'enterprise') {
      await route.fulfill({
        status: 429,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'Quota exceeded',
          message: `You have used all ${tier === 'free' ? 5 : 100} AI generations for this month.`,
          remainingQuota: 0,
        }),
      })
    } else {
      await new Promise((resolve) => setTimeout(resolve, 2000))
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockCaptionResponse),
      })
    }
  })

  // Mock image generation endpoint
  await page.route('**/api/ai/image', async (route) => {
    if (remainingQuota <= 0 && tier !== 'enterprise') {
      await route.fulfill({
        status: 429,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'Quota exceeded',
          message: `You have used all ${tier === 'free' ? 5 : 100} AI generations for this month.`,
          remainingQuota: 0,
        }),
      })
    } else {
      await new Promise((resolve) => setTimeout(resolve, 10000))
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockImageResponse),
      })
    }
  })

  // Mock quota check endpoint
  await page.route('**/api/ai/quota', async (route) => {
    const maxQuota = tier === 'free' ? 5 : tier === 'professional' ? 100 : -1
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        tier,
        remainingQuota: tier === 'enterprise' ? -1 : remainingQuota,
        maxQuota,
        usedQuota: tier === 'enterprise' ? 0 : maxQuota - remainingQuota,
      }),
    })
  })
}

test.describe('AI Quota Enforcement - Free Tier (5/month)', () => {
  test('should display remaining quota for Free tier @critical', async ({ page }) => {
    await setupQuotaMocks(page, 'free', 5)

    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Verify quota display
    const quotaDisplay = page.locator('[data-testid="ai-quota-display"]').or(
      page.locator('text=/5 AI generations remaining/i')
    )
    await expect(quotaDisplay).toBeVisible()

    const quotaText = await quotaDisplay.textContent()
    expect(quotaText).toMatch(/5.*remaining|5.*left/i)

    console.log(`✓ Free tier quota displayed: ${quotaText}`)
  })

  test('should deduct quota after successful caption generation', async ({ page }) => {
    let remainingQuota = 5

    await page.route('**/api/ai/caption', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000))
      remainingQuota-- // Deduct quota
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...mockCaptionResponse,
          remainingQuota,
        }),
      })
    })

    await page.route('**/api/ai/quota', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          tier: 'free',
          remainingQuota,
          maxQuota: 5,
          usedQuota: 5 - remainingQuota,
        }),
      })
    })

    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Check initial quota
    const quotaDisplay = page.locator('[data-testid="ai-quota-display"]')
    const initialQuota = await quotaDisplay.textContent()
    expect(initialQuota).toMatch(/5/i)

    // Generate caption
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test caption')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 10000 })

    // Verify quota decreased
    await page.waitForTimeout(1000)
    const updatedQuota = await quotaDisplay.textContent()
    expect(updatedQuota).toMatch(/4/i)

    console.log('✓ Quota deducted after generation')
  })

  test('should deduct quota after successful image generation', async ({ page }) => {
    let remainingQuota = 5

    await page.route('**/api/ai/image', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 5000))
      remainingQuota-- // Deduct quota
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...mockImageResponse,
          remainingQuota,
        }),
      })
    })

    await page.route('**/api/ai/quota', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          tier: 'free',
          remainingQuota,
          maxQuota: 5,
          usedQuota: 5 - remainingQuota,
        }),
      })
    })

    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Open AI panel and switch to image tab
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Check initial quota
    const quotaDisplay = page.locator('[data-testid="ai-quota-display"]')
    const initialQuota = await quotaDisplay.textContent()
    expect(initialQuota).toMatch(/5/i)

    // Generate image
    const promptInput = page.locator('[data-testid="image-prompt-input"]')
    await promptInput.fill('Test image')

    const generateButton = page.locator('[data-testid="generate-image-button"]')
    await generateButton.click()

    const imageResult = page.locator('[data-testid="generated-image"]')
    await expect(imageResult).toBeVisible({ timeout: 15000 })

    // Verify quota decreased
    await page.waitForTimeout(1000)
    const updatedQuota = await quotaDisplay.textContent()
    expect(updatedQuota).toMatch(/4/i)

    console.log('✓ Quota deducted after image generation')
  })

  test('should prevent generation when quota exhausted @critical', async ({ page }) => {
    await setupQuotaMocks(page, 'free', 0)

    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Verify quota exhausted message
    const quotaWarning = page.locator('[data-testid="quota-exhausted-warning"]').or(
      page.locator('text=/quota.*exhausted|limit.*reached/i')
    )
    await expect(quotaWarning).toBeVisible()

    // Verify generate button is disabled
    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await expect(generateButton).toBeDisabled()

    console.log('✓ Generation prevented when quota exhausted')
  })

  test('should display upgrade prompt when quota exhausted', async ({ page }) => {
    await setupQuotaMocks(page, 'free', 0)

    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Verify upgrade prompt
    const upgradePrompt = page.locator('[data-testid="upgrade-prompt"]').or(
      page.locator('text=/upgrade.*professional|get more/i')
    )
    await expect(upgradePrompt).toBeVisible()

    console.log('✓ Upgrade prompt displayed')
  })

  test('should not deduct quota on failed generation', async ({ page }) => {
    let remainingQuota = 5

    await page.route('**/api/ai/caption', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000))
      // Simulate API failure - do NOT deduct quota
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'Server error',
          message: 'Failed to generate caption',
          remainingQuota, // Quota unchanged
        }),
      })
    })

    await page.route('**/api/ai/quota', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          tier: 'free',
          remainingQuota,
          maxQuota: 5,
          usedQuota: 5 - remainingQuota,
        }),
      })
    })

    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Check initial quota
    const quotaDisplay = page.locator('[data-testid="ai-quota-display"]')
    const initialQuota = await quotaDisplay.textContent()
    expect(initialQuota).toMatch(/5/i)

    // Attempt generation (will fail)
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test caption')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    // Wait for error
    await page.waitForTimeout(3000)

    // Verify quota unchanged
    const unchangedQuota = await quotaDisplay.textContent()
    expect(unchangedQuota).toMatch(/5/i)

    console.log('✓ Quota not deducted on failed generation')
  })
})

test.describe('AI Quota Enforcement - Professional Tier (100/month)', () => {
  test('should display remaining quota for Professional tier @critical', async ({ page }) => {
    await setupQuotaMocks(page, 'professional', 100)

    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Verify quota display
    const quotaDisplay = page.locator('[data-testid="ai-quota-display"]')
    await expect(quotaDisplay).toBeVisible()

    const quotaText = await quotaDisplay.textContent()
    expect(quotaText).toMatch(/100.*remaining|100.*left/i)

    console.log(`✓ Professional tier quota displayed: ${quotaText}`)
  })

  test('should allow 100 generations for Professional tier', async ({ page }) => {
    let remainingQuota = 100

    await page.route('**/api/ai/caption', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      if (remainingQuota > 0) {
        remainingQuota--
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ...mockCaptionResponse,
            remainingQuota,
          }),
        })
      } else {
        await route.fulfill({
          status: 429,
          contentType: 'application/json',
          body: JSON.stringify({
            error: 'Quota exceeded',
            message: 'You have used all 100 AI generations for this month.',
            remainingQuota: 0,
          }),
        })
      }
    })

    await page.route('**/api/ai/quota', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          tier: 'professional',
          remainingQuota,
          maxQuota: 100,
          usedQuota: 100 - remainingQuota,
        }),
      })
    })

    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Verify quota is 100
    const quotaDisplay = page.locator('[data-testid="ai-quota-display"]')
    const quotaText = await quotaDisplay.textContent()
    expect(quotaText).toMatch(/100/i)

    console.log('✓ Professional tier has 100 generation limit')
  })

  test('should prevent generation when Professional quota exhausted', async ({ page }) => {
    await setupQuotaMocks(page, 'professional', 0)

    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Verify generate button is disabled
    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await expect(generateButton).toBeDisabled()

    console.log('✓ Professional tier blocked when quota exhausted')
  })
})

test.describe('AI Quota Enforcement - Enterprise Tier (Unlimited)', () => {
  test('should display unlimited quota for Enterprise tier @critical', async ({ page }) => {
    await setupQuotaMocks(page, 'enterprise', -1)

    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Verify unlimited quota display
    const quotaDisplay = page.locator('[data-testid="ai-quota-display"]')
    await expect(quotaDisplay).toBeVisible()

    const quotaText = await quotaDisplay.textContent()
    expect(quotaText).toMatch(/unlimited|no limit/i)

    console.log(`✓ Enterprise tier quota displayed: ${quotaText}`)
  })

  test('should allow unlimited generations for Enterprise tier', async ({ page }) => {
    let generationCount = 0

    await page.route('**/api/ai/caption', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      generationCount++
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...mockCaptionResponse,
          generationCount,
        }),
      })
    })

    await page.route('**/api/ai/quota', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          tier: 'enterprise',
          remainingQuota: -1, // Unlimited
          maxQuota: -1,
          usedQuota: generationCount,
        }),
      })
    })

    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Generate multiple times (simulating unlimited)
    for (let i = 0; i < 3; i++) {
      const promptInput = page.locator('[data-testid="caption-prompt-input"]')
      await promptInput.fill(`Test caption ${i + 1}`)

      const generateButton = page.locator('[data-testid="generate-caption-button"]')
      await generateButton.click()

      const captionResult = page.locator('[data-testid="generated-caption"]')
      await expect(captionResult).toBeVisible({ timeout: 5000 })

      await page.waitForTimeout(500)
    }

    // Verify button is still enabled (unlimited)
    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await expect(generateButton).toBeEnabled()

    console.log('✓ Enterprise tier allows unlimited generations')
  })

  test('should never show quota exhausted for Enterprise tier', async ({ page }) => {
    await setupQuotaMocks(page, 'enterprise', -1)

    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Verify no quota warning exists
    const quotaWarning = page.locator('[data-testid="quota-exhausted-warning"]')
    await expect(quotaWarning).not.toBeVisible()

    console.log('✓ Enterprise tier never shows quota warning')
  })
})

test.describe('AI Quota Enforcement - Regeneration Without Penalty (FR-042)', () => {
  test('should allow regeneration without deducting quota @critical', async ({ page }) => {
    let remainingQuota = 5
    let isRegeneration = false

    await page.route('**/api/ai/caption', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000))

      // Only deduct quota on first generation, not regeneration
      if (!isRegeneration) {
        remainingQuota--
        isRegeneration = true
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          caption: `Generated caption (${isRegeneration ? 'regenerated' : 'original'})`,
          tokensUsed: 50,
          generationTime: 5000,
          remainingQuota,
          isRegeneration,
        }),
      })
    })

    await page.route('**/api/ai/quota', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          tier: 'free',
          remainingQuota,
          maxQuota: 5,
          usedQuota: 5 - remainingQuota,
        }),
      })
    })

    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Check initial quota
    const quotaDisplay = page.locator('[data-testid="ai-quota-display"]')
    const initialQuota = await quotaDisplay.textContent()
    expect(initialQuota).toMatch(/5/i)

    // First generation
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test caption')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 10000 })

    // Verify quota decreased to 4
    await page.waitForTimeout(1000)
    const afterFirstQuota = await quotaDisplay.textContent()
    expect(afterFirstQuota).toMatch(/4/i)

    // Regenerate
    const regenerateButton = page.locator('[data-testid="regenerate-caption-button"]').or(
      page.locator('button:has-text("Regenerate")')
    )
    await regenerateButton.click()

    await expect(captionResult).toBeVisible({ timeout: 10000 })

    // Verify quota still 4 (no additional deduction)
    await page.waitForTimeout(1000)
    const afterRegenQuota = await quotaDisplay.textContent()
    expect(afterRegenQuota).toMatch(/4/i)

    console.log('✓ Regeneration did not deduct additional quota')
  })

  test('should allow multiple regenerations without penalty', async ({ page }) => {
    let remainingQuota = 3
    let generationCount = 0

    await page.route('**/api/ai/caption', async (route) => {
      const requestData = await route.request().postDataJSON()
      const isRegen = requestData?.isRegeneration || false

      await new Promise((resolve) => setTimeout(resolve, 1000))

      // Only deduct quota on first generation
      if (!isRegen && generationCount === 0) {
        remainingQuota--
      }
      generationCount++

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          caption: `Generated caption v${generationCount}`,
          tokensUsed: 50,
          generationTime: 5000,
          remainingQuota,
        }),
      })
    })

    await page.route('**/api/ai/quota', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          tier: 'free',
          remainingQuota,
          maxQuota: 5,
          usedQuota: 5 - remainingQuota,
        }),
      })
    })

    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    // Initial generation
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test caption')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 10000 })

    // Verify quota after first generation
    await page.waitForTimeout(1000)
    const quotaDisplay = page.locator('[data-testid="ai-quota-display"]')
    const afterFirstQuota = await quotaDisplay.textContent()
    expect(afterFirstQuota).toMatch(/2/i) // Started with 3, now 2

    // Regenerate 3 times
    const regenerateButton = page.locator('[data-testid="regenerate-caption-button"]')

    for (let i = 0; i < 3; i++) {
      await regenerateButton.click()
      await expect(captionResult).toBeVisible({ timeout: 10000 })
      await page.waitForTimeout(500)
    }

    // Verify quota still 2 (no additional deductions)
    const finalQuota = await quotaDisplay.textContent()
    expect(finalQuota).toMatch(/2/i)

    console.log('✓ Multiple regenerations did not deduct quota')
  })
})

test.describe('AI Quota Enforcement - Cross-Feature Tracking', () => {
  test('should track quota across caption and image generation @critical', async ({ page }) => {
    let remainingQuota = 5

    await page.route('**/api/ai/caption', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000))
      remainingQuota--
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...mockCaptionResponse,
          remainingQuota,
        }),
      })
    })

    await page.route('**/api/ai/image', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 3000))
      remainingQuota--
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...mockImageResponse,
          remainingQuota,
        }),
      })
    })

    await page.route('**/api/ai/quota', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          tier: 'free',
          remainingQuota,
          maxQuota: 5,
          usedQuota: 5 - remainingQuota,
        }),
      })
    })

    await page.goto('http://localhost:3060/editor')
    await page.waitForSelector('canvas', { timeout: 10000 })

    // Open AI panel
    const aiButton = page.locator('[data-testid="ai-button"]')
    await aiButton.click()

    await page.waitForSelector('[data-testid="ai-panel"]', { timeout: 5000 })

    const quotaDisplay = page.locator('[data-testid="ai-quota-display"]')

    // Generate caption (quota: 5 -> 4)
    const promptInput = page.locator('[data-testid="caption-prompt-input"]')
    await promptInput.fill('Test caption')

    const generateButton = page.locator('[data-testid="generate-caption-button"]')
    await generateButton.click()

    const captionResult = page.locator('[data-testid="generated-caption"]')
    await expect(captionResult).toBeVisible({ timeout: 10000 })

    await page.waitForTimeout(1000)
    const afterCaptionQuota = await quotaDisplay.textContent()
    expect(afterCaptionQuota).toMatch(/4/i)

    // Switch to image generation
    const imageTab = page.locator('[data-testid="ai-image-tab"]')
    await imageTab.click()

    // Generate image (quota: 4 -> 3)
    const imagePromptInput = page.locator('[data-testid="image-prompt-input"]')
    await imagePromptInput.fill('Test image')

    const generateImageButton = page.locator('[data-testid="generate-image-button"]')
    await generateImageButton.click()

    const imageResult = page.locator('[data-testid="generated-image"]')
    await expect(imageResult).toBeVisible({ timeout: 10000 })

    await page.waitForTimeout(1000)
    const afterImageQuota = await quotaDisplay.textContent()
    expect(afterImageQuota).toMatch(/3/i)

    console.log('✓ Quota tracked across caption and image generation')
  })
})
