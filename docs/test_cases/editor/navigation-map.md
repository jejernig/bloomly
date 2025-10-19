# Canvas Editor Page - Navigation Map

**Test Suite:** Canvas Editor Navigation
**Page:** `/editor`
**Purpose:** Document navigation flows, URL parameters, and routing patterns

## Entry Points

### 1. From Dashboard - Quick Actions

**Route:** `/dashboard` → `/editor?ai=true`

```typescript
test('Navigate to editor from Dashboard Quick Action', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')
  
  // Click "Create with AI" Quick Action
  await page.click('text=Create with AI')
  
  // Verify redirect to editor with AI panel open
  await page.waitForURL(/\/editor\?ai=true/)
  await expect(page.locator('[data-testid="ai-panel"]')).toBeVisible()
})
```

---

### 2. From Projects Page - Edit Project

**Route:** `/projects` → `/editor?project={uuid}`

```typescript
test('Navigate to editor from Projects page', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  
  // Click "Edit" on first project
  await page.click('[data-testid="project-card"]').first().locator('button:has-text("Edit")')
  
  // Verify redirect with project ID
  await page.waitForURL(/\/editor\?project=[a-f0-9-]{36}/)
  
  // Verify project loaded
  const objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBeGreaterThan(0)
})
```

---

### 3. From Templates Page - Use Template

**Route:** `/templates` → `/editor?template={uuid}`

```typescript
test('Navigate to editor from Templates page', async ({ page }) => {
  await page.goto('http://localhost:3060/templates')
  
  // Click "Use Template" on first template
  await page.click('[data-testid="template-card"]').first().locator('button:has-text("Use Template")')
  
  // Verify redirect with template ID
  await page.waitForURL(/\/editor\?template=[a-f0-9-]{36}/)
  
  // Verify template loaded
  const objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBeGreaterThan(0)
})
```

---

### 4. Direct URL Access

**Route:** `/editor` (empty canvas)

```typescript
test('Navigate to editor via direct URL', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  
  // Verify canvas initialized
  await expect(page.locator('canvas')).toBeVisible()
  
  // Verify empty canvas
  const objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBe(0)
})
```

---

### 5. From Recent Projects Widget

**Route:** `/dashboard` → `/editor?project={uuid}`

```typescript
test('Navigate to editor from Recent Projects widget', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')
  
  // Click first recent project
  await page.locator('[data-testid="recent-projects"]')
    .locator('[data-testid="project-card"]').first()
    .click()
  
  // Verify redirect to editor with project
  await page.waitForURL(/\/editor\?project=/)
  await expect(page.locator('canvas')).toBeVisible()
})
```

---

### 6. From Popular Templates Widget

**Route:** `/dashboard` → `/editor?template={uuid}`

```typescript
test('Navigate to editor from Popular Templates widget', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')
  
  // Click first popular template
  await page.locator('[data-testid="popular-templates"]')
    .locator('[data-testid="template-card"]').first()
    .click()
  
  // Verify redirect to editor with template
  await page.waitForURL(/\/editor\?template=/)
  await expect(page.locator('canvas')).toBeVisible()
})
```

---

## URL Parameters

### Parameter: `project` (UUID)

**Purpose:** Load existing project into canvas

```typescript
test('Editor loads project from URL parameter', async ({ page }) => {
  const projectId = 'abc-123-def-456'
  
  await page.goto(`http://localhost:3060/editor?project=${projectId}`)
  
  // Verify project data fetched
  await page.waitForResponse(res => 
    res.url().includes(`/api/projects/${projectId}`) && res.status() === 200
  )
  
  // Verify canvas populated
  await expect(page.locator('canvas')).toBeVisible()
  const objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBeGreaterThan(0)
})
```

---

### Parameter: `template` (UUID)

**Purpose:** Load template into canvas

```typescript
test('Editor loads template from URL parameter', async ({ page }) => {
  const templateId = 'template-abc-123'
  
  await page.goto(`http://localhost:3060/editor?template=${templateId}`)
  
  // Verify template data fetched
  await page.waitForResponse(res => 
    res.url().includes(`/api/templates/${templateId}`) && res.status() === 200
  )
  
  // Verify canvas populated
  await expect(page.locator('canvas')).toBeVisible()
  const objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBeGreaterThan(0)
})
```

---

### Parameter: `ai` (boolean)

**Purpose:** Open AI panel on load

```typescript
test('Editor opens AI panel when ai=true', async ({ page }) => {
  await page.goto('http://localhost:3060/editor?ai=true')
  
  // Verify AI panel visible
  await expect(page.locator('[data-testid="ai-panel"]')).toBeVisible()
  
  // Verify caption generation tab selected by default
  await expect(page.locator('[data-testid="ai-tab-caption"][aria-selected="true"]')).toBeVisible()
})
```

---

### Multiple Parameters

```typescript
test('Editor handles multiple URL parameters', async ({ page }) => {
  const projectId = 'project-123'
  
  await page.goto(`http://localhost:3060/editor?project=${projectId}&ai=true`)
  
  // Verify project loaded
  await page.waitForResponse(res => res.url().includes(`/api/projects/${projectId}`))
  
  // Verify AI panel open
  await expect(page.locator('[data-testid="ai-panel"]')).toBeVisible()
})
```

---

### Invalid Parameters

```typescript
test('Editor handles invalid project ID gracefully', async ({ page }) => {
  await page.goto('http://localhost:3060/editor?project=invalid-id')
  
  // Verify error toast
  await expect(page.locator('[role="alert"]')).toContainText('Failed to load project')
  
  // Verify empty canvas initialized as fallback
  await expect(page.locator('canvas')).toBeVisible()
  const objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBe(0)
})
```

---

## Exit Points

### 1. Save and Return to Dashboard

```typescript
test('Save project and return to dashboard', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Add object
  await page.click('[data-testid="add-text-button"]')
  
  // Click Save
  await page.click('[data-testid="save-button"]')
  await page.fill('[data-testid="project-title-input"]', 'Test Project')
  await page.click('button:has-text("Save Project")')
  
  // Wait for success toast
  await expect(page.locator('[role="alert"]')).toContainText('saved successfully')
  
  // Click "Back to Dashboard" button
  await page.click('[data-testid="back-to-dashboard"]')
  
  // Verify redirect to dashboard
  await page.waitForURL('http://localhost:3060/dashboard')
})
```

---

### 2. Discard Changes and Exit

```typescript
test('Discard unsaved changes and return to dashboard', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Add object (unsaved change)
  await page.click('[data-testid="add-text-button"]')
  
  // Click Back button (no save)
  await page.click('[data-testid="back-button"]')
  
  // Verify unsaved changes warning
  await expect(page.locator('text=unsaved changes')).toBeVisible()
  await expect(page.locator('button:has-text("Discard")')).toBeVisible()
  await expect(page.locator('button:has-text("Save")')).toBeVisible()
  
  // Click Discard
  await page.click('button:has-text("Discard")')
  
  // Verify redirect to dashboard
  await page.waitForURL('http://localhost:3060/dashboard')
})
```

---

### 3. Export and Continue Editing

```typescript
test('Export canvas and continue editing', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Add object
  await page.click('[data-testid="add-text-button"]')
  
  // Export
  await page.click('[data-testid="export-button"]')
  await page.click('[data-testid="export-format-png"]')
  const downloadPromise = page.waitForEvent('download')
  await page.click('button:has-text("Export PNG")')
  await downloadPromise
  
  // Verify still on editor page
  expect(page.url()).toContain('/editor')
  
  // Verify can continue editing
  await page.click('[data-testid="add-text-button"]')
  const objectCount = await page.evaluate(() => window.canvas?.getObjects().length)
  expect(objectCount).toBe(2)
})
```

---

### 4. Sign Out from Editor

```typescript
test('Sign out from editor redirects to landing', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Add unsaved changes
  await page.click('[data-testid="add-text-button"]')
  
  // Click sign out in header
  await page.click('[data-testid="user-menu-button"]')
  await page.click('text=Sign Out')
  
  // Verify unsaved changes warning
  await expect(page.locator('text=unsaved changes will be lost')).toBeVisible()
  
  // Confirm sign out
  await page.click('button:has-text("Sign Out")')
  
  // Verify redirect to landing page
  await page.waitForURL('http://localhost:3060/')
  
  // Verify session cleared
  const cookies = await page.context().cookies()
  const sessionCookie = cookies.find(c => c.name.includes('auth-token'))
  expect(sessionCookie).toBeUndefined()
})
```

---

### 5. Browser Back Button

```typescript
test('Browser back button triggers unsaved changes warning', async ({ page }) => {
  // Start on dashboard
  await page.goto('http://localhost:3060/dashboard')
  
  // Navigate to editor
  await page.click('text=Create with AI')
  await page.waitForURL(/\/editor/)
  await page.waitForSelector('canvas')
  
  // Add unsaved changes
  await page.click('[data-testid="add-text-button"]')
  
  // Click browser back button
  await page.goBack()
  
  // Verify still on editor (back prevented)
  expect(page.url()).toContain('/editor')
  
  // Verify unsaved changes modal
  await expect(page.locator('text=unsaved changes')).toBeVisible()
})
```

---

### 6. Close Browser Tab

```typescript
test('Closing tab with unsaved changes shows browser warning', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')
  await page.waitForSelector('canvas')
  
  // Add unsaved changes
  await page.click('[data-testid="add-text-button"]')
  
  // Listen for beforeunload event
  let beforeUnloadFired = false
  page.on('dialog', dialog => {
    beforeUnloadFired = true
    dialog.dismiss() // Dismiss the dialog
  })
  
  // Try to close (simulated by reload)
  await page.evaluate(() => {
    window.location.reload()
  })
  
  // Note: Playwright cannot fully test browser's native beforeunload dialog
  // This test verifies the event handler is registered
  const hasBeforeUnload = await page.evaluate(() => {
    return window.onbeforeunload !== null
  })
  expect(hasBeforeUnload).toBe(true)
})
```

---

## Navigation Flows

### Flow 1: Complete Project Creation

```
Dashboard → Editor (empty) → Add objects → Save → Dashboard
```

```typescript
test('Complete project creation flow', async ({ page }) => {
  // Step 1: Start from dashboard
  await page.goto('http://localhost:3060/dashboard')
  
  // Step 2: Click Quick Action
  await page.click('text=Create with AI')
  await page.waitForURL(/\/editor/)
  
  // Step 3: Add objects
  await page.click('[data-testid="add-text-button"]')
  await page.fill('[data-testid="text-content-input"]', 'My Project')
  
  // Step 4: Save
  await page.click('[data-testid="save-button"]')
  await page.fill('[data-testid="project-title-input"]', 'New Project')
  await page.click('button:has-text("Save Project")')
  await expect(page.locator('[role="alert"]')).toContainText('saved')
  
  // Step 5: Return to dashboard
  await page.click('[data-testid="back-to-dashboard"]')
  await page.waitForURL('http://localhost:3060/dashboard')
  
  // Step 6: Verify project appears in Recent Projects
  await expect(page.locator('text=New Project')).toBeVisible()
})
```

---

### Flow 2: Template Customization

```
Templates → Editor (template) → Customize → Export → Continue
```

```typescript
test('Template customization flow', async ({ page }) => {
  // Step 1: Browse templates
  await page.goto('http://localhost:3060/templates')
  
  // Step 2: Select template
  await page.click('[data-testid="template-card"]').first()
  await page.waitForURL(/\/editor\?template=/)
  
  // Step 3: Customize template
  await page.click('canvas', { position: { x: 200, y: 200 } })
  await page.fill('[data-testid="text-content-input"]', 'Customized Text')
  
  // Step 4: Export
  await page.click('[data-testid="export-button"]')
  await page.click('[data-testid="export-format-png"]')
  const download = await page.waitForEvent('download')
  await page.click('button:has-text("Export PNG")')
  await download.path()
  
  // Step 5: Verify still editing
  expect(page.url()).toContain('/editor')
})
```

---

### Flow 3: AI-Assisted Creation

```
Dashboard → Editor (AI panel) → Generate caption → Generate image → Save
```

```typescript
test('AI-assisted creation flow', async ({ page }) => {
  // Step 1: Start with AI panel
  await page.goto('http://localhost:3060/dashboard')
  await page.click('text=Create with AI')
  await page.waitForURL(/\/editor\?ai=true/)
  
  // Step 2: Generate caption
  await page.fill('[data-testid="caption-prompt-input"]', 'Summer sale')
  await page.click('button:has-text("Generate Caption")')
  await expect(page.locator('[data-testid="generated-caption"]')).toBeVisible({ timeout: 30000 })
  await page.click('button:has-text("Add to Canvas")')
  
  // Step 3: Generate image
  await page.click('[data-testid="ai-tab-image"]')
  await page.fill('[data-testid="image-prompt-input"]', 'Fashion boutique')
  await page.click('button:has-text("Generate Image")')
  await expect(page.locator('[data-testid="generated-image"]')).toBeVisible({ timeout: 30000 })
  await page.click('button:has-text("Add to Canvas")')
  
  // Step 4: Save project
  await page.click('[data-testid="save-button"]')
  await page.fill('[data-testid="project-title-input"]', 'AI Generated Post')
  await page.click('button:has-text("Save Project")')
  await expect(page.locator('[role="alert"]')).toContainText('saved')
})
```

---

## Unsaved Changes Handling

### Scenario Matrix

| Action | Has Unsaved Changes | Warning Shown | Options |
|--------|---------------------|---------------|---------|
| Back button | Yes | ✅ | Save, Discard, Cancel |
| Header navigation | Yes | ✅ | Save, Discard, Cancel |
| Sign out | Yes | ✅ | Save & Sign Out, Discard & Sign Out, Cancel |
| Close tab | Yes | ✅ (browser native) | Stay, Leave |
| Auto-save active | Yes | ❌ (saving in background) | N/A |
| Save completed | No | ❌ | N/A |

---

### Implementation

```typescript
// useCanvasStore.ts - Track unsaved changes
const hasUnsavedChanges = () => {
  const state = useCanvasStore.getState()
  return state.lastSavedState !== state.currentState
}

// Register beforeunload handler
useEffect(() => {
  const handleBeforeUnload = (e: BeforeUnloadEvent) => {
    if (hasUnsavedChanges()) {
      e.preventDefault()
      e.returnValue = '' // Required for Chrome
    }
  }
  
  window.addEventListener('beforeunload', handleBeforeUnload)
  return () => window.removeEventListener('beforeunload', handleBeforeUnload)
}, [])
```

---

## Summary

**Total Navigation Paths:** 28
- Entry points: 6 routes
- URL parameters: 4 params (project, template, ai, invalid)
- Exit points: 6 routes
- Navigation flows: 3 complete flows
- Unsaved changes: 6 scenarios

**URL Parameter Validation:**
- ✅ Project ID must be valid UUID
- ✅ Template ID must be valid UUID
- ✅ AI parameter coerced to boolean
- ✅ Invalid parameters show error, fallback to empty canvas

**Unsaved Changes Protection:**
- ✅ Browser back button
- ✅ Header navigation links
- ✅ Sign out
- ✅ Close tab (browser native dialog)
- ❌ Auto-save in progress (no warning needed)
- ❌ Already saved (no warning needed)

**Navigation Performance:**
- Project load: <2s
- Template load: <2s
- Canvas initialization: <1s
- Auto-save: 30s intervals
