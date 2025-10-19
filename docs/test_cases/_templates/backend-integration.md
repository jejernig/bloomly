# [Feature Name] - Backend API Integration Template

## Overview

This document details backend API dependencies for the [Feature Name] feature and provides patterns for validating API integration in Maestro E2E tests.

**Purpose**: Document all backend API endpoints, request/response formats, error handling, and provide Maestro test patterns for validating API integration.

## API Endpoints

### 1. [HTTP Method] `/api/v1/[feature]/[endpoint]`

**Purpose**: [Brief description of what this endpoint does]

**Authentication**: [Required/Optional] ([Auth method, e.g., Supabase JWT])

**Request**:

```http
[HTTP Method] /api/v1/[feature]/[endpoint]
Authorization: Bearer {jwt_token}
Content-Type: application/json

{
  "field1": "value1",
  "field2": "value2"
}
```

**Success Response (200)**:

```json
{
  "data": {
    "id": "example-001",
    "field1": "value1",
    "field2": "value2"
  },
  "metadata": {
    "timestamp": "2025-01-08T20:00:00Z"
  }
}
```

**Error Responses**:

- `400 Bad Request`: [Description of when this occurs]
- `401 Unauthorized`: Invalid or expired JWT token
- `403 Forbidden`: User not authorized to access this resource
- `404 Not Found`: [Description of when this occurs]
- `500 Internal Server Error`: Backend service unavailable

**UI Impact**:

- **Success**: [What happens in UI when request succeeds]
- **Error**: [How errors are displayed to user]
- **Loading**: [What loading states are shown]

---

## Maestro Integration Test Patterns

### Pattern 1: Enhanced Console & Network Monitoring

**Purpose**: Capture console errors, warnings, exceptions, AND network failures

**Implementation**: Add to test setup before navigation

```yaml
- runFlow: ../../common/console-guard-enhanced.yaml
- runFlow: ../../common/network-monitor.yaml
```

**Validation**: Add after all interactions

```yaml
- runFlow: ../../common/validate-health.yaml
```

### Pattern 2: API Response Validation

**Purpose**: Verify API calls succeed and return expected data structure

**Implementation**: After page loads and API calls complete

```yaml
- evalScript:
    label: Verify [feature] API returned data
    script: |
      // Wait for React state to populate from API
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Check that data rendered from API
      const dataElements = document.querySelectorAll('[data-testid="[feature]-data-element"]');
      if (dataElements.length === 0) {
        throw new Error('No data elements found - API may have failed or returned empty array');
      }

      // Verify first element has expected data structure
      const firstElement = dataElements[0];
      const requiredField = firstElement.querySelector('[data-testid="[required-field]"]');

      if (!requiredField || !requiredField.textContent.trim()) {
        throw new Error('[Feature] element missing required field - API response may be malformed');
      }
```

### Pattern 3: Network Request Monitoring

**Purpose**: Track all API calls and detect failures

**Implementation**: Use enhanced network monitor from common flows

```yaml
- runFlow: ../../common/network-monitor.yaml

# ... test interactions ...

- evalScript:
    label: Check for network failures
    script: |
      const networkErrors = window.__vetlinkedNetworkErrors || [];
      const featureAPIErrors = networkErrors.filter(err => 
        err.includes('/api/v1/[feature]')
      );

      if (featureAPIErrors.length > 0) {
        throw new Error('[Feature] API calls failed:\n' + featureAPIErrors.join('\n'));
      }
```

### Pattern 4: Data-Driven Validation

**Purpose**: Verify UI displays actual backend data, not placeholder content

**Implementation**: After API calls complete

```yaml
- evalScript:
    label: Verify [feature] displays real data from API
    script: |
      const dataElement = document.querySelector('[data-testid="[feature]-data"]');
      if (!dataElement) {
        throw new Error('[Feature] data element not found');
      }

      const value = dataElement.getAttribute('data-value') || dataElement.textContent.trim();
      if (!value || value === 'Loading...' || value === 'N/A') {
        throw new Error('[Feature] data element shows placeholder - API may have failed');
      }
```

---

## Complete Test Example

**File**: `tests/maestro/[feature]/[feature]-integration-001.yaml`

```yaml
# [Feature] E2E Integration Test with API Validation
# Validates both UI rendering AND backend API integration
url: http://127.0.0.1:3201/sign-in
tags:
  - regression
  - [feature]
  - integration

---
# Setup: Enhanced monitoring
- runFlow: ../../common/console-guard-enhanced.yaml
- runFlow: ../../common/network-monitor.yaml

# Authentication
- launchApp
- extendedWaitUntil:
    visible: 'Sign in to your account'
    timeout: 5000
- tapOn:
    text: 'Email Address'
- inputText: ${MAESTRO_EXISTING_EMAIL}
- tapOn:
    text: 'Password'
- inputText: ${MAESTRO_TEST_PASSWORD}
- tapOn:
    text: 'Sign In'
- extendedWaitUntil:
    visible: 'Dashboard'
    timeout: 5000

# Navigate to [Feature]
- tapOn:
    text: '[Feature]'
- extendedWaitUntil:
    visible: '[Feature Page Heading]'
    timeout: 5000

# UI Validation: Verify container renders
- evalScript:
    label: Verify [feature] container exists
    script: |
      const container = document.querySelector('[data-testid="[feature]-container"]');
      if (!container) {
        throw new Error('[Feature] container not found');
      }

# API Validation: Verify data loaded from backend
- evalScript:
    label: Verify [feature] data loaded from API
    script: |
      await new Promise(resolve => setTimeout(resolve, 1000));

      const dataElements = document.querySelectorAll('[data-testid="[feature]-data-element"]');
      if (dataElements.length === 0) {
        throw new Error('No data found - /api/v1/[feature]/[endpoint] may have failed');
      }

      // Verify elements have data from API (not placeholder content)
      const firstElement = dataElements[0];
      const field = firstElement.querySelector('[data-testid="[feature]-field"]');
      if (!field || !field.textContent.trim()) {
        throw new Error('[Feature] element missing field - API response malformed');
      }

# Network Validation: Check for API failures
- evalScript:
    label: Verify no network failures occurred
    script: |
      const networkErrors = window.__vetlinkedNetworkErrors || [];
      const featureAPIErrors = networkErrors.filter(err => 
        err.includes('/api/v1/[feature]')
      );

      if (featureAPIErrors.length > 0) {
        throw new Error('[Feature] API failures detected:\n' + featureAPIErrors.join('\n'));
      }

# Comprehensive health check
- runFlow: ../../common/validate-health.yaml
```

---

## Test Coverage Requirements

### Minimum Coverage for Production Readiness

1. **Happy Path API Integration** ✅
   - All API endpoints must have successful response validation
   - UI must display actual backend data, not placeholder content
   - Network monitoring must confirm zero API failures

2. **Error Handling** ⚠️
   - 401/403 authentication failures must redirect to login
   - 404 errors must show user-friendly empty state
   - 500 errors must display error alert banner
   - Network failures must not crash the page

3. **Data Integrity** ✅
   - All data mutations must persist to backend
   - UI must reflect backend state accurately
   - Concurrent operations must be handled properly

4. **Performance** ⚠️
   - Initial page load with API calls must complete within 3 seconds
   - Data updates must complete within 1 second
   - Interactive elements must respond within 500ms

### Current Coverage Status

| Test Type             | Coverage | Notes                       |
| --------------------- | -------- | --------------------------- |
| **Smoke Tests**       | ❌       | [Update with actual status] |
| **Integration Tests** | ❌       | [Update with actual status] |
| **Error Scenarios**   | ❌       | [Update with actual status] |
| **Performance**       | ❌       | [Update with actual status] |

### Action Items

1. **Immediate**: [List immediate priorities]
2. **High Priority**: [List high priority items]
3. **Medium Priority**: [List medium priority items]
4. **Low Priority**: [List low priority items]

---

## Implementation Checklist

### For Test Authors

- [ ] Include `console-guard-enhanced.yaml` and `network-monitor.yaml` in test setup
- [ ] Add explicit API validation after page loads (verify data rendered from API)
- [ ] Use `window.__vetlinkedNetworkErrors` to detect API call failures
- [ ] Validate data integrity (e.g., updates persist to backend)
- [ ] Include comprehensive health check at test end
- [ ] Tag tests appropriately: `@integration`, `@[feature]`, `@regression`

### For Frontend Developers

- [ ] Ensure all interactive elements have `data-testid` attributes
- [ ] Add `data-testid` to data containers: `[feature]-container`
- [ ] Add `data-testid` to data elements: `[feature]-data-element`
- [ ] Add `data-testid` to interactive elements: buttons, forms, inputs
- [ ] Implement proper error handling for all API calls
- [ ] Display user-friendly error messages for 401, 404, 500 responses

### For Backend Developers

- [ ] Document all API endpoints in this file as they're created
- [ ] Provide fixture data for testing (success and error scenarios)
- [ ] Implement proper HTTP status codes (401, 403, 404, 500)
- [ ] Add request/response validation (schema validation)
- [ ] Monitor API performance and set SLA targets

---

## Related Documentation

- **Maestro Test Structure**: `tests/maestro/README.md`
- **Common Test Flows**: `tests/maestro/common/README.md`
- **[Feature] Feature Spec**: `specs/[phase]/feature-XXX-[feature].md`
- **[Feature] Test Cases**: `docs/test_cases/[feature]/`
- **Integration Dependency Matrix**: `docs/test_cases/integration-dependency-matrix.md`

---

## Instructions for Using This Template

1. **Copy this file** to `docs/test_cases/[your-feature]/backend-integration.md`
2. **Replace all placeholders** in square brackets `[like this]` with actual values
3. **Document all API endpoints** as they're developed
4. **Update test coverage status** as tests are created
5. **Keep checklists current** as implementation progresses
6. **Link to related documentation** in your project

### Placeholder Replacements

- `[Feature Name]` → Actual feature name (e.g., "Benefits Center", "Career Translation")
- `[feature]` → Lowercase feature identifier (e.g., "benefits", "career")
- `[HTTP Method]` → GET, POST, PATCH, DELETE, etc.
- `[endpoint]` → API endpoint path segment
- `[Feature Page Heading]` → Visible heading text on the page
- `[data-testid]` → Actual data-testid attribute value
- `[phase]` → Project phase (e.g., "phase-3")
- `[XXX]` → Feature number (e.g., "003")

### Example Transformation

**Template**:

```yaml
- tapOn:
    text: '[Feature]'
```

**Actual**:

```yaml
- tapOn:
    text: 'Benefits'
```
