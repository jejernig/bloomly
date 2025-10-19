# Templates Page - Edge Case Test Cases

**Test Suite:** Templates Page Edge Cases
**Page:** `/templates`
**Purpose:** Validate error handling, boundary conditions, and failure recovery

## Test 1: API Failure with Retry Logic

```typescript
test('Templates API retries on 500 error', async ({ page }) => {
  let attempts = 0

  await page.route('**/api/templates*', route => {
    attempts++
    if (attempts < 3) {
      route.fulfill({ status: 500, body: JSON.stringify({ error: 'Server error' }) })
    } else {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          data: [{ id: '1', title: 'Test Template', category: 'fashion' }],
          total: 1,
          hasMore: false
        })
      })
    }
  })

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]', { timeout: 10000 })

  expect(attempts).toBe(3) // Verified retry logic (2 retries + 1 success)
})
```

---

## Test 2: API Failure No Retry on 403

```typescript
test('Templates API does not retry on 403 error', async ({ page }) => {
  let attempts = 0

  await page.route('**/api/templates*', route => {
    attempts++
    route.fulfill({ 
      status: 403, 
      body: JSON.stringify({ error: 'Forbidden', code: 'TIER_INSUFFICIENT' }) 
    })
  })

  await page.goto('http://localhost:3060/templates')
  await page.waitForTimeout(3000)

  // Should only attempt once (no retry for 4xx errors)
  expect(attempts).toBe(1)

  // Verify error message shown
  await expect(page.locator('[data-testid="error-message"]')).toBeVisible()
})
```

---

## Test 3: Search Timeout Handling

```typescript
test('Search timeout handled gracefully', async ({ page }) => {
  await page.route('**/api/templates*search=*', route => {
    // Never resolve (simulate timeout)
  })

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  await page.fill('[data-testid="search-input"]', 'summer')
  await page.waitForTimeout(500) // Debounce

  // Wait for timeout (10s default)
  await page.waitForTimeout(11000)

  // Verify timeout message
  await expect(page.locator('[role="alert"]')).toContainText('timeout')

  // Verify retry button
  await expect(page.locator('button:has-text("Try Again")')).toBeVisible()
})
```

---

## Test 4: Special Characters in Search

```typescript
test('Special characters in search handled correctly', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const specialSearches = [
    '<script>alert("xss")</script>',
    'summer<img src=x>',
    'fashion & style',
    'sale "50% off"',
    "winter's collection"
  ]

  for (const search of specialSearches) {
    await page.fill('[data-testid="search-input"]', search)
    await page.waitForTimeout(500)

    // Verify encoded in URL
    expect(page.url()).toContain('search=' + encodeURIComponent(search))

    // Verify no script execution
    const alerts = []
    page.on('dialog', dialog => alerts.push(dialog.message()))
    await page.waitForTimeout(1000)
    expect(alerts.length).toBe(0)

    // Clear search
    await page.fill('[data-testid="search-input"]', '')
    await page.waitForTimeout(500)
  }
})
```

---

## Test 5: Thumbnail Load Failure

```typescript
test('Thumbnail load failure shows fallback', async ({ page }) => {
  await page.route('**/cloudinary.com/**', route => {
    route.fulfill({ status: 404 })
  })

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const firstCard = page.locator('[data-testid="template-card"]').first()
  const thumbnail = firstCard.locator('[data-testid="template-thumbnail"]')

  // Verify fallback image or placeholder shown
  await expect(thumbnail).toBeVisible()
  
  const src = await thumbnail.getAttribute('src')
  expect(src).toContain('placeholder') // Fallback placeholder image
})
```

---

## Test 6: Infinite Scroll Failure

```typescript
test('Infinite scroll failure shows error message', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  // Fail next batch request
  await page.route('**/api/templates*offset=12*', route => {
    route.fulfill({ status: 500, body: JSON.stringify({ error: 'Server error' }) })
  })

  // Scroll to bottom
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))

  // Wait for error message
  await expect(page.locator('[role="alert"]')).toContainText('Failed to load')

  // Verify retry button
  await expect(page.locator('button:has-text("Try Again")')).toBeVisible()

  // Verify existing templates still visible
  const count = await page.locator('[data-testid="template-card"]').count()
  expect(count).toBe(12) // Original batch still there
})
```

---

## Test 7: Use Template at Project Limit

```typescript
test('Free user blocked from using template at limit', async ({ page }) => {
  await signInAs(page, 'free-user-3projects@bloomly.io')

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const firstCard = page.locator('[data-testid="template-card"]').first()
  await firstCard.locator('button:has-text("Use Template")').click()

  // Verify project limit modal shown
  await expect(page.locator('[data-testid="project-limit-modal"]')).toBeVisible()
  await expect(page.locator('text=Project limit reached')).toBeVisible()
  await expect(page.locator('text=Free tier: 3 projects max')).toBeVisible()

  // Verify upgrade CTA
  await expect(page.locator('button:has-text("Upgrade")')).toBeVisible()

  // Verify did not navigate to editor
  expect(page.url()).not.toContain('/editor')
})
```

---

## Test 8: Locked Template (Tier Insufficient)

```typescript
test('Free user sees upgrade modal for professional template', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')

  await page.route('**/api/templates*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: [{
          id: '1',
          title: 'Premium Template',
          category: 'fashion',
          tier_required: 'professional',
          thumbnail_url: 'https://example.com/thumb.jpg',
          featured: true
        }],
        total: 1,
        hasMore: false
      })
    })
  })

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const firstCard = page.locator('[data-testid="template-card"]').first()

  // Verify locked badge shown
  await expect(firstCard.locator('[data-testid="locked-badge"]')).toBeVisible()

  // Click "Use Template" (should show upgrade modal)
  await firstCard.locator('button:has-text("Use Template")').click()

  // Verify upgrade modal
  await expect(page.locator('[data-testid="upgrade-modal"]')).toBeVisible()
  await expect(page.locator('text=Upgrade to Professional')).toBeVisible()
  await expect(page.locator('text=Unlock 50 premium templates')).toBeVisible()
})
```

---

## Test 9: Concurrent Filter + Search Operations

```typescript
test('Concurrent filter and search handled correctly', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  // Apply filter
  await page.click('[data-testid="category-filter-sale"]')
  
  // Immediately apply search (before filter completes)
  await page.fill('[data-testid="search-input"]', 'summer')

  await page.waitForTimeout(1000)

  // Verify both applied
  expect(page.url()).toContain('category=sale')
  expect(page.url()).toContain('search=summer')

  // Verify results match both criteria
  const categories = await page.locator('[data-testid="template-category"]').allTextContents()
  categories.forEach(cat => expect(cat.toLowerCase()).toContain('sale'))

  const titles = await page.locator('[data-testid="template-title"]').allTextContents()
  const hasMatch = titles.some(title => title.toLowerCase().includes('summer'))
  expect(hasMatch).toBe(true)
})
```

---

## Test 10: Browser Back During Modal

```typescript
test('Browser back closes modal and preserves filters', async ({ page }) => {
  await page.goto('http://localhost:3060/templates?category=sale')
  await page.waitForSelector('[data-testid="template-card"]')

  // Open preview modal
  await page.click('[data-testid="template-card"]:first-child button:has-text("Preview")')
  await expect(page.locator('[data-testid="template-preview-modal"]')).toBeVisible()

  // Verify URL has preview parameter
  expect(page.url()).toContain('preview=')

  // Press browser back
  await page.goBack()

  // Verify modal closed
  await expect(page.locator('[data-testid="template-preview-modal"]')).not.toBeVisible()

  // Verify filters preserved
  expect(page.url()).toContain('category=sale')
  expect(page.url()).not.toContain('preview=')
})
```

---

## Test 11: Malformed Template Data

```typescript
test('Malformed template data handled gracefully', async ({ page }) => {
  await page.route('**/api/templates*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: [
          { id: '1', title: 'Valid Template', category: 'fashion' },
          { id: '2' }, // Missing required fields
          { id: '3', title: null, category: 'sale' }, // Null title
          { id: '4', title: 'Template 4', category: 'invalid' } // Invalid category
        ],
        total: 4,
        hasMore: false
      })
    })
  })

  await page.goto('http://localhost:3060/templates')

  // Verify only valid template shown (or all with fallbacks)
  const cards = await page.locator('[data-testid="template-card"]').count()
  expect(cards).toBeGreaterThanOrEqual(1)

  // Verify no JavaScript errors
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.waitForTimeout(2000)
  expect(errors.length).toBe(0)
})
```

---

## Test 12: Like Template Twice (Duplicate Request)

```typescript
test('Duplicate like requests handled', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  const firstCard = page.locator('[data-testid="template-card"]').first()
  const likeButton = firstCard.locator('[data-testid="like-button"]')

  // Get initial like count
  const initialLikes = await firstCard.locator('[data-testid="like-count"]').textContent()
  const initialCount = parseInt(initialLikes.replace(/[^\d]/g, ''))

  // Click like button rapidly (twice)
  await likeButton.click()
  await likeButton.click()

  await page.waitForTimeout(1000)

  // Verify like count incremented only once
  const finalLikes = await firstCard.locator('[data-testid="like-count"]').textContent()
  const finalCount = parseInt(finalLikes.replace(/[^\d]/g, ''))
  expect(finalCount).toBe(initialCount + 1) // Not +2
})
```

---

## Test 13: Infinite Scroll End State

```typescript
test('Infinite scroll shows end message when no more templates', async ({ page }) => {
  await page.route('**/api/templates*', route => {
    const url = new URL(route.request().url())
    const offset = parseInt(url.searchParams.get('offset') || '0')

    if (offset === 0) {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          data: Array.from({ length: 12 }, (_, i) => ({
            id: `${i}`,
            title: `Template ${i}`,
            category: 'fashion'
          })),
          total: 12,
          hasMore: false
        })
      })
    } else {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          data: [],
          total: 12,
          hasMore: false
        })
      })
    }
  })

  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  // Scroll to bottom
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))

  await page.waitForTimeout(1000)

  // Verify end message
  await expect(page.locator('text=You\'ve reached the end')).toBeVisible()

  // Verify no loading spinner
  await expect(page.locator('[data-testid="loading-spinner"]')).not.toBeVisible()
})
```

---

## Test 14: Search with No Debounce Race Condition

```typescript
test('Rapid search typing handled correctly', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  await page.waitForSelector('[data-testid="template-card"]')

  let apiCallCount = 0
  await page.route('**/api/templates*search=*', route => {
    apiCallCount++
    route.continue()
  })

  // Type rapidly (10 characters in 1 second)
  const searchInput = page.locator('[data-testid="search-input"]')
  await searchInput.type('summersale', { delay: 100 })

  await page.waitForTimeout(500) // Debounce period

  // Should have made only 1 API call (debounced)
  expect(apiCallCount).toBe(1)
})
```

---

## Summary

**Total Edge Case Tests:** 14
- API failure with retry (500 error)
- API failure no retry (403 error)
- Search timeout (10s)
- Special characters in search (XSS prevention)
- Thumbnail load failure (fallback)
- Infinite scroll failure (error message)
- Use template at project limit (Free tier)
- Locked template (tier insufficient)
- Concurrent filter + search (race condition)
- Browser back during modal (history management)
- Malformed template data (graceful degradation)
- Duplicate like requests (deduplication)
- Infinite scroll end state (no more templates)
- Rapid search typing (debounce validation)

**Edge Cases Covered:**
- ✅ Network failures and retries
- ✅ Tier limit enforcement
- ✅ Input sanitization (XSS)
- ✅ Race conditions
- ✅ Data validation
- ✅ Browser navigation edge cases
- ✅ Loading state boundaries
- ✅ Duplicate request handling
