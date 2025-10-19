# [FEATURE_NAME] - Green Path Test Scenarios

**Purpose**: Document and validate the primary happy path user flows for [FEATURE_NAME]

---

## 📋 Instructions for Using This Template

This template is designed to be **portable across any project**. Replace all placeholders in `[BRACKETS]` with your project-specific values:

### Common Placeholders

- `[FEATURE_NAME]` - Name of the feature (e.g., "Checkout", "User Profile", "Dashboard")
- `[FEATURE_ID]` - Machine-readable identifier (e.g., "checkout", "user-profile")
- `[USER_ROLE]` - Primary user role (e.g., "Customer", "User", "Member")
- `[/feature-route]` - URL route (e.g., "/checkout", "/profile")
- `[feature-container]` - data-testid value for main container
- `[feature-action]` - Primary action (e.g., "complete purchase", "update profile")

### Example Transformation

**Template Version**:

```markdown
**Given** a logged-in [USER_ROLE]
**When** navigates to [/feature-route]
**Then** sees [FEATURE_NAME] page
```

**Your Implementation** (E-commerce):

```markdown
**Given** a logged-in Customer
**When** navigates to /checkout
**Then** sees Checkout page
```

---

## Overview

Green path scenarios represent the **primary success flows** where users accomplish their intended goals without errors or obstacles. These are the most critical user journeys that must work flawlessly.

### Success Criteria

- ✅ All primary user flows complete successfully
- ✅ Data is saved/retrieved correctly
- ✅ UI updates reflect backend state changes
- ✅ Navigation flows work as expected
- ✅ Feedback messages are clear and helpful

---

## Primary User Flow

### Flow 1: [Primary User Action - e.g., "Complete Feature Workflow"]

**User Goal**: [What the user wants to accomplish]

**Prerequisites**:

- User is authenticated as [USER_ROLE]
- User has necessary permissions
- [Any required data/setup exists]

**Steps**:

#### Step 1: Navigate to Feature

```yaml
**Given** a logged-in [USER_ROLE]
**When** navigates to [/feature-route]
**Then** sees [FEATURE_NAME] page
**And** page loads within 3 seconds
**And** [feature-container] is visible
```

**Expected UI State**:

- `data-testid="[feature-container]"` visible
- Page title: "[FEATURE_NAME]"
- No console errors
- Loading states handled gracefully

---

#### Step 2: View Content/Data

```yaml
**Given** user is on [FEATURE_NAME] page
**When** page finishes loading
**Then** sees [primary content element]
**And** data is displayed correctly
**And** [count/list of items] matches expected
```

**Expected UI State**:

- `data-testid="[content-element]"` populated with data
- Data format matches design specifications
- Empty states handled if no data exists

---

#### Step 3: Interact with Primary Feature

```yaml
**Given** user sees [primary content]
**When** clicks [primary action button]
**Then** [expected interaction occurs]
**And** UI updates to reflect action
**And** feedback message appears
```

**Expected UI State**:

- `data-testid="[action-button]"` clickable
- Button shows loading state during processing
- Success message: "[success message text]"

---

#### Step 4: Complete Action/Submit

```yaml
**Given** user has [completed prerequisite steps]
**When** clicks "Submit" or "Save"
**Then** data is saved successfully
**And** sees confirmation message
**And** is redirected to [next page] OR stays on current page
```

**Expected UI State**:

- `data-testid="[submit-button]"` triggers submission
- Success confirmation visible
- Form resets OR data updates visible

---

#### Step 5: Verify Results

```yaml
**Given** user completed [feature action]
**When** [navigates to results page / refreshes / checks data]
**Then** sees updated data
**And** changes persist across page reloads
**And** data matches what was submitted
```

**Expected Backend State**:

- API endpoint: `[API_ENDPOINT]` returns 200
- Database record created/updated
- Changes visible to other users (if applicable)

---

## Secondary User Flows

### Flow 2: [Alternative Success Path]

**User Goal**: [Alternative way to accomplish goal]

**Prerequisites**:

- [List prerequisites]

**Steps**:

1. [Step 1 description]
2. [Step 2 description]
3. [Step 3 description]

**Expected Outcome**: [What success looks like]

---

### Flow 3: [Optional Feature Usage]

**User Goal**: [Optional feature user might use]

**Prerequisites**:

- [List prerequisites]

**Steps**:

1. [Step 1 description]
2. [Step 2 description]

**Expected Outcome**: [What success looks like]

---

## Data Validation (Green Path)

### Valid Input Examples

| Field     | Valid Input     | Expected Behavior               |
| --------- | --------------- | ------------------------------- |
| [Field 1] | [Example value] | Accepted, saved correctly       |
| [Field 2] | [Example value] | Accepted, formatted as [format] |
| [Field 3] | [Example value] | Accepted, validated by [rule]   |

### Data Persistence Checks

- [ ] Data saved to database correctly
- [ ] Data retrievable after page refresh
- [ ] Data visible to appropriate users
- [ ] Data format matches schema
- [ ] Timestamps recorded accurately

---

## API Integration (Green Path)

### Happy Path API Calls

#### 1. GET [/api/feature-data]

```http
GET [/api/v1/feature-data]
Authorization: Bearer {jwt_token}
```

**Expected Response (200)**:

```json
{
  "data": [
    {
      "id": "123",
      "field1": "value1",
      "field2": "value2"
    }
  ],
  "metadata": {
    "total": 1,
    "page": 1
  }
}
```

**UI Impact**: Data displayed in `[feature-container]`

---

#### 2. POST [/api/feature-action]

```http
POST [/api/v1/feature-action]
Authorization: Bearer {jwt_token}
Content-Type: application/json

{
  "field1": "value1",
  "field2": "value2"
}
```

**Expected Response (201)**:

```json
{
  "data": {
    "id": "new-123",
    "status": "success",
    "created_at": "2025-01-08T20:00:00Z"
  }
}
```

**UI Impact**: Success message shown, data updated

---

## Maestro E2E Test Pattern

### Complete Green Path Test

**File**: `tests/maestro/[feature]/[feature]-green-path-001.yaml`

```yaml
# [FEATURE_NAME] - Primary Green Path Flow
url: [http://localhost:PORT/feature-route]
tags:
  - smoke
  - [feature]
  - green-path

---
# Setup: Enhanced monitoring
- runFlow: ../../common/console-guard-enhanced.yaml
- runFlow: ../../common/network-monitor.yaml

# Authentication
- launchApp
- extendedWaitUntil:
    visible: 'Sign in'
    timeout: 5000
- tapOn:
    text: 'Email'
- inputText: ${TEST_USER_EMAIL}
- tapOn:
    text: 'Password'
- inputText: ${TEST_PASSWORD}
- tapOn:
    text: 'Sign In'
- extendedWaitUntil:
    visible: 'Dashboard'
    timeout: 5000

# Navigate to Feature
- tapOn:
    text: '[FEATURE_NAME]'
- extendedWaitUntil:
    visible: '[Feature Page Heading]'
    timeout: 5000

# Validate Container Exists
- evalScript:
    label: Verify [feature] container
    script: |
      const container = document.querySelector('[data-testid="[feature-container]"]');
      if (!container) {
        throw new Error('[FEATURE_NAME] container not found');
      }

# Validate Data Loaded
- evalScript:
    label: Verify [feature] data loaded
    script: |
      await new Promise(resolve => setTimeout(resolve, 1000));

      const dataElements = document.querySelectorAll('[data-testid="[feature-data-element]"]');
      if (dataElements.length === 0) {
        throw new Error('No data found - API may have failed');
      }

# Perform Primary Action
- tapOn:
    text: '[Primary Action Button]'
- extendedWaitUntil:
    visible: '[Success Message or Next Step]'
    timeout: 5000

# Validate Success
- evalScript:
    label: Verify action completed successfully
    script: |
      const successIndicator = document.querySelector('[data-testid="[success-element]"]');
      if (!successIndicator) {
        throw new Error('Success indicator not found - action may have failed');
      }

# Verify No Network Failures
- evalScript:
    label: Check for network failures
    script: |
      const networkErrors = window.__vetlinkedNetworkErrors || [];
      const featureAPIErrors = networkErrors.filter(err => 
        err.includes('[/api/feature]')
      );

      if (featureAPIErrors.length > 0) {
        throw new Error('[FEATURE_NAME] API failures detected:\n' + featureAPIErrors.join('\n'));
      }

# Comprehensive health check
- runFlow: ../../common/validate-health.yaml
```

---

## Test Coverage Checklist

### Green Path Validation

- [ ] Primary user flow completes end-to-end
- [ ] All UI elements render correctly
- [ ] Data loads from backend successfully
- [ ] User actions trigger expected behavior
- [ ] Success messages display appropriately
- [ ] Navigation flows work correctly
- [ ] Data persists after actions
- [ ] No console errors during flow
- [ ] No network request failures
- [ ] Page performance meets targets (< 3s load)

### User Experience

- [ ] Loading states handled gracefully
- [ ] Success feedback is clear and immediate
- [ ] Transitions are smooth
- [ ] Forms are intuitive
- [ ] Help text is available when needed

---

## Performance Benchmarks (Green Path)

| Metric               | Target  | Current | Status |
| -------------------- | ------- | ------- | ------ |
| Initial page load    | < 3s    | [TBD]   | ⏳     |
| Data fetch time      | < 1s    | [TBD]   | ⏳     |
| Action response time | < 500ms | [TBD]   | ⏳     |
| Full flow completion | < 30s   | [TBD]   | ⏳     |

---

## Related Documentation

- **[README.md](./README.md)** - Feature overview
- **[edge-cases.md](./edge-cases.md)** - Error scenarios
- **[navigation-map.md](./navigation-map.md)** - Navigation flows
- **[role-based.md](./role-based.md)** - Permission testing
- **[backend-integration.md](./backend-integration.md)** - API integration
- **[performance.md](./performance.md)** - Performance testing

---

## Notes for Test Authors

### Best Practices

- Start with the simplest, most common user path
- Test with realistic data that matches production patterns
- Verify data persistence across page reloads
- Include timing/performance assertions
- Use descriptive test names and labels

### Common Pitfalls to Avoid

- Don't skip authentication/authorization steps
- Don't assume data exists - verify loading states
- Don't ignore race conditions in async operations
- Don't test only with perfect, sanitized data
- Don't forget to verify backend state changes

### Debugging Tips

- Use `console-guard-enhanced.yaml` to catch JavaScript errors
- Use `network-monitor.yaml` to detect API failures
- Add strategic `await` delays for async operations
- Use `data-testid` selectors for reliable element targeting
- Check browser console logs if tests fail unexpectedly
