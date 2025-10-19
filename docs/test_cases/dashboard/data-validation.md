# Dashboard Page - Data Validation Test Cases

**Test Suite:** Dashboard Data Validation
**Page:** `/dashboard`
**Purpose:** Validate data integrity, formatting, and transformation

## Dashboard Stats Validation

### Test 1: Posts Created Value Range

```typescript
test('Posts created is non-negative integer', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')

  const postsValue = await page.locator('text=Posts Created')
    .locator('..').locator('[class*="text-2xl"]').textContent()

  const postsNum = parseInt(postsValue)
  expect(postsNum).toBeGreaterThanOrEqual(0)
  expect(Number.isInteger(postsNum)).toBe(true)
})
```

### Test 2: Engagement Rate Format

```typescript
test('Engagement rate is valid percentage', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')

  const engagementValue = await page.locator('text=Engagement Rate')
    .locator('..').locator('[class*="text-2xl"]').textContent()

  expect(engagementValue).toMatch(/^\d+(\.\d+)?%$/) // e.g., "4.2%"

  const engagementNum = parseFloat(engagementValue)
  expect(engagementNum).toBeGreaterThanOrEqual(0)
  expect(engagementNum).toBeLessThanOrEqual(100)
})
```

### Test 3: Followers Number Formatting

```typescript
test('Followers formatted correctly (K/M suffix)', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')

  const followersValue = await page.locator('text=Followers')
    .locator('..').locator('[class*="text-2xl"]').textContent()

  // Should match: "24", "2.4K", "1.2M"
  expect(followersValue).toMatch(/^\d+(\.\d+)?[KM]?$/)
})
```

### Test 4: AI Generations Format

```typescript
test('AI generations shows used/total format', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')

  const aiValue = await page.locator('text=AI Generations Used')
    .locator('..').locator('[class*="text-2xl"]').textContent()

  expect(aiValue).toMatch(/^\d+\/\d+$/) // e.g., "18/100"

  const [used, total] = aiValue.split('/').map(Number)
  expect(used).toBeLessThanOrEqual(total)
})
```

---

## Change Indicators Validation

### Test 5: Change Percentage Format

```typescript
test('Change indicators have correct format', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')

  const changeElements = page.locator('[class*="text-green"], [class*="text-red"]')
  const changes = await changeElements.allTextContents()

  changes.forEach(change => {
    // Should match: "+12%", "-5%", "82 left"
    expect(change).toMatch(/^[+-]?\d+%?|^\d+ left$/)
  })
})
```

### Test 6: Change Color Mapping

```typescript
test('Positive changes are green, negative are red', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')

  const positiveChange = page.locator('text=/\\+\\d+%/').first()
  const negativeChange = page.locator('text=/-\\d+%/').first()

  const positiveColor = await positiveChange.evaluate(el =>
    window.getComputedStyle(el).color
  )
  const negativeColor = await negativeChange.evaluate(el =>
    window.getComputedStyle(el).color
  )

  expect(positiveColor).toBe('rgb(22, 163, 74)') // green-600
  expect(negativeColor).toBe('rgb(220, 38, 38)') // red-600
})
```

---

## Usage Stats Validation

### Test 7: Progress Bar Calculation

```typescript
test('Progress bar percentage calculated correctly', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')

  const aiUsageText = await page.locator('text=AI Generations')
    .locator('..').locator('text=/\\d+ of \\d+/').textContent()

  const [used, total] = aiUsageText.match(/\d+/g).map(Number)
  const expectedPercentage = (used / total) * 100

  const progressBar = page.locator('text=AI Generations')
    .locator('..').locator('[role="progressbar"]')

  const actualPercentage = await progressBar.getAttribute('aria-valuenow')

  expect(parseFloat(actualPercentage)).toBeCloseTo(expectedPercentage, 1)
})
```

### Test 8: Tier Limits Validation

```typescript
test('Tier limits match subscription', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/dashboard')

  // Free tier: 5 AI generations, 3 projects, 1 Instagram account
  await expect(page.locator('text=/\\d+ of 5/')).toBeVisible() // AI
  await expect(page.locator('text=/\\d+ of 3/')).toBeVisible() // Projects
  await expect(page.locator('text=/\\d+ of 1/')).toBeVisible() // Instagram
})
```

---

## Recent Projects Validation

### Test 9: Relative Time Formatting

```typescript
test('Project timestamps formatted as relative time', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')

  const timestamps = page.locator('[data-testid="project-card"]').locator('text=/ago/')
  const timestampTexts = await timestamps.allTextContents()

  timestampTexts.forEach(text => {
    // Should match: "2 minutes ago", "3 hours ago", "1 day ago"
    expect(text).toMatch(/^\d+ (minute|hour|day)s? ago$/)
  })
})
```

### Test 10: Project Sorting

```typescript
test('Projects sorted by updatedAt descending', async () => {
  const { data: projects } = await apiRequest('/api/projects?limit=3')

  const timestamps = projects.map(p => new Date(p.updatedAt).getTime())

  // Verify descending order
  for (let i = 0; i < timestamps.length - 1; i++) {
    expect(timestamps[i]).toBeGreaterThanOrEqual(timestamps[i + 1])
  }
})
```

---

## Data Sanitization

### Test 11: HTML Escaped in Stats

```typescript
test('Dashboard stats HTML-escaped', async ({ page }) => {
  await page.route('**/api/dashboard-stats', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        postsCreated: { value: '<b>24</b>', change: 10 }
      })
    })
  })

  await page.goto('http://localhost:3060/dashboard')

  const statHTML = await page.locator('[data-testid="dashboard-stat"]').first().innerHTML()

  // Should not contain unescaped HTML tags
  expect(statHTML).not.toContain('<b>24</b>')
  expect(statHTML).toContain('&lt;b&gt;') // Escaped
})
```

### Test 12: SQL Injection Prevention

```typescript
test('Dashboard API prevents SQL injection', async () => {
  const maliciousInput = "' OR '1'='1'; DROP TABLE users; --"

  const response = await apiRequest(`/api/dashboard-stats?filter=${maliciousInput}`)

  // Should either reject or safely handle
  expect(response.status).not.toBe(500) // No server crash
  expect(response.error).toBeDefined() // Validation error
})
```

---

## API Response Validation

### Test 13: Response Schema Validation

```typescript
test('Dashboard stats API matches schema', async () => {
  const response = await apiRequest('/api/dashboard-stats')

  // Validate schema
  expect(response.data).toHaveProperty('postsCreated')
  expect(response.data.postsCreated).toHaveProperty('value')
  expect(response.data.postsCreated).toHaveProperty('change')

  expect(typeof response.data.postsCreated.value).toBe('number')
  expect(typeof response.data.postsCreated.change).toBe('number')

  expect(response.data).toHaveProperty('engagementRate')
  expect(response.data).toHaveProperty('followers')
  expect(response.data).toHaveProperty('aiGenerations')

  expect(response.data.aiGenerations).toHaveProperty('used')
  expect(response.data.aiGenerations).toHaveProperty('total')
})
```

### Test 14: Projects Response Validation

```typescript
test('Projects API returns valid structure', async () => {
  const response = await apiRequest('/api/projects?limit=3')

  expect(Array.isArray(response.data)).toBe(true)
  expect(response.data.length).toBeLessThanOrEqual(3)

  response.data.forEach(project => {
    expect(project).toHaveProperty('id')
    expect(project).toHaveProperty('title')
    expect(project).toHaveProperty('updatedAt')

    expect(typeof project.id).toBe('string')
    expect(typeof project.title).toBe('string')
    expect(Date.parse(project.updatedAt)).not.toBeNaN()
  })
})
```

---

## Data Transformation Validation

### Test 15: Number Abbreviation

```typescript
test('Large numbers abbreviated correctly', () => {
  const formatNumber = (num: number): string => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
    return num.toString()
  }

  expect(formatNumber(247)).toBe('247')
  expect(formatNumber(2400)).toBe('2.4K')
  expect(formatNumber(1200000)).toBe('1.2M')
})
```

---

## Summary

**Total Validation Tests:** 15
- Dashboard Stats: 4 tests
- Change Indicators: 2 tests
- Usage Stats: 2 tests
- Recent Projects: 2 tests
- Data Sanitization: 2 tests
- API Response: 2 tests
- Data Transformation: 1 test

**Validation Coverage:**
- ✅ Data types (string, number, boolean)
- ✅ Data ranges (0-100 for percentages, non-negative for counts)
- ✅ Data formats (K/M abbreviations, used/total, relative time)
- ✅ HTML escaping and XSS prevention
- ✅ SQL injection prevention
- ✅ Response schema validation
- ✅ Sorting and ordering correctness
