# [FEATURE_NAME] - Navigation Map & Routing

**Purpose**: Document and validate all navigation paths, routing, and user journey flows for [FEATURE_NAME]

---

## 📋 Instructions for Using This Template

This template is designed to be **portable across any project**. Replace all placeholders in `[BRACKETS]` with your project-specific values:

### Common Placeholders

- `[FEATURE_NAME]` - Name of the feature (e.g., "User Profile", "Product Catalog")
- `[/feature-route]` - Main feature route (e.g., "/profile", "/products")
- `[/sub-route]` - Sub-routes within feature (e.g., "/profile/edit", "/products/123")
- `[USER_ROLE]` - User role (e.g., "Customer", "User", "Member")
- `[navigation-element]` - Navigation UI element (e.g., "main-nav", "breadcrumb")
- `[entry-point]` - How users reach the feature

### Example Transformation

**Template Version**:

```markdown
**From**: [entry-point]
**To**: [/feature-route]
**Method**: [navigation method]
```

**Your Implementation**:

```markdown
**From**: Homepage
**To**: /products
**Method**: Main navigation menu
```

---

## Overview

Navigation testing validates:

- 🗺️ Users can reach all feature pages
- 🔗 Links and buttons navigate correctly
- ⬅️ Back/forward browser buttons work
- 📍 Breadcrumbs reflect current location
- 🔄 Deep links work correctly
- 🚫 Invalid routes are handled

### Success Criteria

- All navigation paths are accessible
- URLs are human-readable and shareable
- Browser history works correctly
- Navigation states persist appropriately
- 404 pages for invalid routes

---

## Feature Entry Points

### How Users Reach [FEATURE_NAME]

#### Entry Point 1: Main Navigation

```yaml
**From**: Any page in application
**Navigation Element**: Main navigation menu
**Trigger**: Click "[FEATURE_NAME]" link
**Destination**: [/feature-route]
**Expected**: Feature landing page loads
```

**Visual Indicators**:

- `data-testid="nav-[feature]"` highlighted/active
- Page title updates to "[FEATURE_NAME]"
- Breadcrumb shows: Home > [FEATURE_NAME]

---

#### Entry Point 2: Direct URL Access

```yaml
**From**: External source (bookmark, email, etc.)
**URL**: [https://domain.com/feature-route]
**Expected**:
  - Authenticated users: Feature loads directly
  - Unauthenticated: Redirect to login, then to feature
```

**Deep Link Support**:

- `[/feature-route]` - Main feature page
- `[/feature-route/sub-page]` - Sub-pages directly accessible
- `[/feature-route/item/123]` - Specific item pages

---

#### Entry Point 3: From Related Feature

```yaml
**From**: [Related Feature Page]
**Navigation Element**: Link or button
**Trigger**: Click "[Call-to-action text]"
**Destination**: [/feature-route] or [/feature-route/sub-page]
**Context**: May pass data via URL params or state
```

---

#### Entry Point 4: Search Results

```yaml
**From**: Search page
**Navigation Element**: Search result link
**Trigger**: Click result for [FEATURE_NAME]
**Destination**: [/feature-route/specific-item]
**Expected**: Lands on specific item within feature
```

---

## Navigation Structure

### Route Hierarchy

```
[/feature-route]                    # Main feature page
├── [/feature-route/sub-page-1]     # Sub-page 1
├── [/feature-route/sub-page-2]     # Sub-page 2
│   ├── [/sub-page-2/item/123]      # Specific item
│   └── [/sub-page-2/action]        # Action page
└── [/feature-route/settings]       # Feature settings
```

### Route Table

| Route                         | Purpose              | Auth Required | Access Control |
| ----------------------------- | -------------------- | ------------- | -------------- |
| `[/feature-route]`            | Main feature page    | Yes/No        | [ROLE]         |
| `[/feature-route/sub-page-1]` | [Purpose]            | Yes/No        | [ROLE]         |
| `[/feature-route/sub-page-2]` | [Purpose]            | Yes/No        | [ROLE]         |
| `[/feature-route/item/:id]`   | Individual item view | Yes/No        | [ROLE]         |
| `[/feature-route/new]`        | Create new item      | Yes/No        | [ROLE]         |
| `[/feature-route/edit/:id]`   | Edit item            | Yes/No        | [ROLE]         |

---

## Internal Navigation Flows

### Flow 1: Browse → View → Action

```yaml
Step 1: List View
**Current**: [/feature-route]
**Action**: Click item "[Item Name]"
**Destination**: [/feature-route/item/123]
**URL Parameters**: id=123
**Expected**: Item detail page loads

Step 2: Item Detail
**Current**: [/feature-route/item/123]
**Action**: Click "Edit" button
**Destination**: [/feature-route/edit/123]
**Expected**: Edit form loads with item data

Step 3: Edit & Save
**Current**: [/feature-route/edit/123]
**Action**: Click "Save"
**Destination**: [/feature-route/item/123] (back to detail)
**Expected**: Shows updated data, success message
```

**Back Button Behavior**:

- From `/edit/123`: Returns to `/item/123`
- From `/item/123`: Returns to `/feature-route`

---

### Flow 2: Create New Item

```yaml
Step 1: Initiate Creation
**Current**: [/feature-route]
**Action**: Click "Create New" or "+ Add"
**Destination**: [/feature-route/new]
**Expected**: Empty form loads

Step 2: Submit Creation
**Current**: [/feature-route/new]
**Action**: Fill form, click "Create"
**Destination**: [/feature-route/item/456] (new item)
**Expected**: New item page, success message

Step 3: Navigate Back
**Current**: [/feature-route/item/456]
**Action**: Click back or breadcrumb
**Destination**: [/feature-route]
**Expected**: New item visible in list
```

---

### Flow 3: Multi-Step Process

```yaml
Step 1: Start Process
**Current**: [/feature-route]
**Action**: Click "Start [Process]"
**Destination**: [/feature-route/process/step-1]
**URL Parameters**: ?step=1
**Expected**: Step 1 form

Step 2: Progress to Next Step
**Current**: [/feature-route/process/step-1]
**Action**: Complete step 1, click "Next"
**Destination**: [/feature-route/process/step-2]
**URL Parameters**: ?step=2
**Expected**: Step 2 form, step 1 data preserved

Step 3: Complete Process
**Current**: [/feature-route/process/step-3]
**Action**: Complete final step, click "Finish"
**Destination**: [/feature-route/success]
**Expected**: Confirmation page
```

**State Preservation**:

- Back button navigates between steps without data loss
- Direct URL access to `/step-2` redirects to `/step-1` if prerequisites not met
- Process can be resumed if abandoned mid-flow

---

## Navigation UI Elements

### Primary Navigation

#### Main Nav Menu

```yaml
**Location**: Header/Sidebar
**Element**: `data-testid="main-nav"`
**Links**:
  - Home
  - [FEATURE_NAME] (current)
  - [Other Features]

**Active State**:
  - `data-testid="nav-[feature]"` has class `active` or `selected`
  - Visual indicator (highlight, underline, etc.)
```

---

### Breadcrumbs

#### Breadcrumb Navigation

```yaml
**Location**: Top of page below header
**Element**: `data-testid="breadcrumb"`
**Format**: Home > [Parent] > [FEATURE_NAME] > [Current Page]

**Example Breadcrumbs**:
├── Home > [FEATURE_NAME]
├── Home > [FEATURE_NAME] > [Sub-page]
└── Home > [FEATURE_NAME] > [Sub-page] > Item 123
```

**Functionality**:

- Each breadcrumb segment is clickable
- Current page is not clickable
- Clicking segment navigates to that level

---

### Contextual Navigation

#### Action Buttons

```yaml
**Common Actions**:
- "Back to [Parent Page]"
- "Cancel" (returns to previous page)
- "Save & Continue"
- "View All [Items]"

**Navigation Behavior**:
- "Cancel" preserves data OR warns about unsaved changes
- "Back" respects browser history
- Actions navigate to logical next step
```

---

## Browser Navigation

### Back Button Handling

#### Scenario 1: Standard Navigation

```yaml
**User Path**: Page A → Page B → [Back Button]
**Expected**: Returns to Page A
**State**: Page A state preserved (scroll position, filters, etc.)
```

---

#### Scenario 2: Form Submission

```yaml
**User Path**: Form Page → Submit → Success Page → [Back Button]
**Expected**:
  - Returns to Form Page OR listing page (not resubmit)
  - Shows warning if resubmission risk exists
  - Does NOT resubmit form automatically
```

---

#### Scenario 3: Multi-Step Process

```yaml
**User Path**: Step 1 → Step 2 → Step 3 → [Back Button]
**Expected**: Returns to Step 2
**State**: Step 2 data preserved from previous visit
```

---

### Forward Button Handling

```yaml
**User Path**: Page A → Page B → [Back] → [Forward]
**Expected**: Returns to Page B
**State**: Page B state preserved
```

---

### Page Refresh Handling

```yaml
**Scenario**: User on [/feature-route/sub-page]
**Action**: Refresh page (F5 or Cmd+R)
**Expected**:
  - Page reloads at same URL
  - Data fetches from backend
  - Authentication state preserved
  - Form data preserved (if unsaved) OR cleared (after save)
```

---

## URL Parameters & State

### Query Parameters

| Parameter         | Purpose       | Example           | Behavior             |
| ----------------- | ------------- | ----------------- | -------------------- |
| `?id=[value]`     | Specific item | `?id=123`         | Loads item 123       |
| `?page=[num]`     | Pagination    | `?page=2`         | Shows page 2         |
| `?sort=[field]`   | Sorting       | `?sort=date`      | Sorts by date        |
| `?filter=[value]` | Filtering     | `?filter=active`  | Filters active items |
| `?search=[term]`  | Search query  | `?search=keyword` | Search results       |

**Shareable URLs**:

- All query parameters are preserved when sharing links
- Deep links with parameters work correctly
- Invalid parameters are handled gracefully (default to safe values)

---

### Route Parameters

| Parameter | Purpose           | Example         | Validation              |
| --------- | ----------------- | --------------- | ----------------------- |
| `:id`     | Item identifier   | `/item/123`     | Must be valid ID format |
| `:slug`   | Human-readable ID | `/item/my-item` | Alphanumeric + hyphens  |
| `:action` | Action type       | `/process/edit` | Must be allowed action  |

**Error Handling**:

- Invalid `:id` → 404 page
- Missing required parameter → Redirect to parent route
- Unauthorized access → 403 error or login redirect

---

## Error Routes

### 404 - Page Not Found

```yaml
**Trigger**: Navigate to non-existent route
**Examples**:
  - [/feature-route/invalid-page]
  - [/feature-route/item/999999] (ID doesn't exist)

**Expected**:
  - Clear "Page Not Found" message
  - Link to return to [/feature-route] or home
  - Suggestions for related pages
  - 404 status code for SEO
```

---

### 403 - Forbidden

```yaml
**Trigger**: Navigate to route without permission
**Examples**:
  - [/feature-route/admin] (non-admin user)
  - [/feature-route/item/123] (not owner)

**Expected**:
  - "Access Denied" message
  - Explanation of required permission
  - Link to request access OR return to safe page
  - 403 status code
```

---

### Redirect Handling

#### Login Redirect

```yaml
**Scenario**: Unauthenticated user accesses protected route
**Original URL**: [/feature-route/protected-page]
**Redirect**: [/login?returnUrl=/feature-route/protected-page]
**After Login**: Redirects back to [/feature-route/protected-page]
```

---

## Maestro E2E Navigation Test

**File**: `tests/maestro/[feature]/[feature]-navigation-001.yaml`

```yaml
# [FEATURE_NAME] - Navigation Flow Validation
url: [http://localhost:PORT]
tags:
  - smoke
  - [feature]
  - navigation

---
# Setup monitoring
- runFlow: ../../common/console-guard-enhanced.yaml

# Test: Navigate from home to feature
- launchApp
- tapOn:
    text: '[FEATURE_NAME]'
- extendedWaitUntil:
    visible: '[Feature Heading]'
    timeout: 5000
- evalScript:
    label: Verify URL changed to feature route
    script: |
      const expectedPath = '[/feature-route]';
      if (!window.location.pathname.includes(expectedPath)) {
        throw new Error(`Expected path ${expectedPath}, got ${window.location.pathname}`);
      }

# Test: Navigate to sub-page
- tapOn:
    text: '[Sub-page Link Text]'
- extendedWaitUntil:
    visible: '[Sub-page Heading]'
    timeout: 5000
- evalScript:
    label: Verify breadcrumb navigation
    script: |
      const breadcrumb = document.querySelector('[data-testid="breadcrumb"]');
      if (!breadcrumb || !breadcrumb.textContent.includes('[FEATURE_NAME]')) {
        throw new Error('Breadcrumb navigation not showing correctly');
      }

# Test: Browser back button
- evalScript:
    label: Simulate back button
    script: |
      window.history.back();
- extendedWaitUntil:
    visible: '[Feature Heading]'
    timeout: 3000
- evalScript:
    label: Verify returned to previous page
    script: |
      if (!window.location.pathname.includes('[/feature-route]')) {
        throw new Error('Back button did not navigate correctly');
      }

# Verify no errors
- runFlow: ../../common/validate-health.yaml
```

---

## Test Coverage Checklist

### Entry Points

- [ ] Main navigation links work
- [ ] Direct URL access works
- [ ] Deep links work
- [ ] Cross-feature navigation works
- [ ] Search result links work

### Internal Navigation

- [ ] All internal links navigate correctly
- [ ] Breadcrumbs update correctly
- [ ] Active nav states update
- [ ] Multi-step processes maintain state

### Browser Controls

- [ ] Back button works correctly
- [ ] Forward button works correctly
- [ ] Page refresh preserves state
- [ ] Bookmark navigation works

### URL Handling

- [ ] Query parameters work
- [ ] Route parameters validated
- [ ] Shareable URLs work
- [ ] Invalid URLs handled

### Error Handling

- [ ] 404 pages for invalid routes
- [ ] 403 pages for unauthorized access
- [ ] Redirects work correctly
- [ ] Login redirects preserve returnUrl

---

## Related Documentation

- **[README.md](./README.md)** - Feature overview
- **[green-path.md](./green-path.md)** - Happy path scenarios
- **[role-based.md](./role-based.md)** - Permission-based access
- **[ui-validation.md](./ui-validation.md)** - UI/UX validation
- **[edge-cases.md](./edge-cases.md)** - Error scenarios

---

## Notes for Test Authors

### Testing Best Practices

- Test navigation from multiple entry points
- Verify URL changes reflect navigation
- Test back/forward browser buttons
- Validate breadcrumbs update correctly
- Check that deep links work
- Test with and without authentication

### Common Issues

- Back button causing form resubmission
- Breadcrumbs not updating correctly
- Active nav states not highlighting
- Deep links breaking with auth redirects
- Query parameters not preserved during navigation
- Browser history getting polluted with intermediate states
