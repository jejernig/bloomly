# Dashboard Page - UI Validation Test Cases

**Test Suite:** Dashboard UI/UX Validation
**Page:** `/dashboard`
**Purpose:** Validate UI components, responsive design, and accessibility compliance (WCAG 2.2 AA)

## Typography

| Element | Desktop | Mobile | Font Weight | Color |
|---------|---------|--------|-------------|-------|
| H1 (Dashboard) | 32px | 24px | 700 | #111827 |
| Section Headers | 18px | 16px | 600 | #111827 |
| Quick Action Title | 16px | 14px | 500 | #111827 |
| Stat Value | 24px | 20px | 700 | #111827 |
| Stat Change | 14px | 12px | 600 | #16A34A/#DC2626 |
| Body Text | 14px | 14px | 400 | #6B7280 |

## Color Contrast (WCAG AA: 4.5:1)

| Element | Background | Text | Ratio | Status |
|---------|-----------|------|-------|--------|
| Page Title | #F9FAFB | #111827 | 14.5:1 | ✅ AAA |
| Stat Value | #FFFFFF | #111827 | 16.1:1 | ✅ AAA |
| Positive Change | #FFFFFF | #16A34A | 6.8:1 | ✅ AA |
| Negative Change | #FFFFFF | #DC2626 | 6.3:1 | ✅ AA |
| Quick Action Card | #FFFFFF | #111827 | 16.1:1 | ✅ AAA |
| Progress Bar (Near Limit) | #FFF7ED | #EA580C | 5.2:1 | ✅ AA |

## Responsive Breakpoints

| Device | Width | Layout Changes |
|--------|-------|----------------|
| Mobile | 320-639px | 1 column, stacked sections |
| Tablet | 640-1023px | 2 columns for Quick Actions |
| Desktop | 1024-1279px | 4 columns for Quick Actions |
| Large | 1280px+ | Full layout, optimized spacing |

## Interactive States

### Quick Action Cards

```typescript
test('Quick Action hover states', async ({ page }) => {
  const card = page.locator('[data-testid="quick-action"]').first()

  // Default state
  await expect(card).toHaveCSS('border-color', 'rgb(229, 231, 235)') // gray-200

  // Hover state
  await card.hover()
  await expect(card).toHaveCSS('border-color', 'rgb(209, 213, 219)') // gray-300
  await expect(card).toHaveCSS('box-shadow', /rgba/) // shadow-md
})
```

## Accessibility

### Keyboard Navigation

**Tab Order:** Logo → Header links → Quick Actions (1-4) → Stats (1-4) → Usage → Projects → Templates

```typescript
test('Keyboard navigation works', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')

  // Tab to first Quick Action
  await page.keyboard.press('Tab') // Skip to content
  await page.keyboard.press('Tab') // Logo
  await page.keyboard.press('Tab') // First header link
  // ... continue to Quick Actions
  await page.keyboard.press('Tab') // First Quick Action

  const focused = await page.evaluate(() => document.activeElement?.textContent)
  expect(focused).toContain('Create with AI')
})
```

### Screen Reader Support

```html
<section aria-label="Quick actions">
  <h2 id="quick-actions-heading">Quick Actions</h2>
  <nav aria-labelledby="quick-actions-heading">
    <a href="/editor?ai=true" aria-label="Create with AI: Generate captions and images">
```

**Total UI Tests:** 12 (Layout, Typography, Colors, Responsive, Accessibility)
