# [FEATURE_NAME] - Edge Cases & Error Scenarios

**Purpose**: Document and validate error handling, boundary conditions, and edge cases for [FEATURE_NAME]

---

## 📋 Instructions for Using This Template

This template is designed to be **portable across any project**. Replace all placeholders in `[BRACKETS]` with your project-specific values:

### Common Placeholders

- `[FEATURE_NAME]` - Name of the feature (e.g., "Payment Processing", "User Registration")
- `[USER_ROLE]` - User role (e.g., "Customer", "User", "Member")
- `[/feature-route]` - URL route (e.g., "/payment", "/register")
- `[API_ENDPOINT]` - Backend API endpoint (e.g., "/api/v1/payment")
- `[error-message]` - Expected error message text
- `[field-name]` - Form field identifier

### Example Transformation

**Template Version**:

```markdown
**When** submits form with empty [field-name]
**Then** sees error: "[error-message]"
```

**Your Implementation**:

```markdown
**When** submits form with empty email field
**Then** sees error: "Email is required"
```

---

## Overview

Edge case testing validates how the system handles:

- ❌ Invalid inputs and malformed data
- ⚠️ Boundary conditions and limits
- 🚫 Unauthorized access attempts
- 🔌 Network failures and timeouts
- 💾 Data conflicts and race conditions
- 🔄 State management errors

### Testing Principles

- **Fail Gracefully**: No crashes, clear error messages
- **User Guidance**: Help users correct mistakes
- **Data Protection**: Don't lose user work
- **Security**: Block malicious attempts
- **Recovery**: Users can recover from errors

---

## Input Validation Errors

### Scenario 1: Empty Required Fields

**Objective**: Validate that required fields cannot be submitted empty

**Prerequisites**:

- User is on [FEATURE_NAME] form
- Form has required fields

**Test Cases**:

#### 1.1: Submit with All Fields Empty

```yaml
**Given** user is on [FEATURE_NAME] form
**When** clicks "Submit" without filling any fields
**Then** sees validation errors for all required fields
**And** form is not submitted
**And** user remains on current page
```

**Expected Error Messages**:

- `data-testid="[field1]-error"`: "[Field 1] is required"
- `data-testid="[field2]-error"`: "[Field 2] is required"

**UI Behavior**:

- Focus moves to first invalid field
- All error messages visible simultaneously
- Submit button remains enabled (allows retry)

---

#### 1.2: Submit with One Required Field Empty

```yaml
**Given** user filled most required fields
**When** leaves [field-name] empty and clicks "Submit"
**Then** sees error: "[Field name] is required"
**And** previously entered data is preserved
**And** can correct and resubmit
```

---

### Scenario 2: Invalid Data Format

**Objective**: Validate that fields reject improperly formatted input

#### 2.1: Invalid Email Format

```yaml
**Given** user is on form with email field
**When** enters invalid email: "[invalid-example]"
**Then** sees error: "Please enter a valid email address"
**And** field is highlighted/marked as invalid
```

**Invalid Email Examples**:

- `plaintext` (no @ symbol)
- `user@` (no domain)
- `@domain.com` (no user)
- `user@domain` (no TLD)
- `user name@domain.com` (spaces)

---

#### 2.2: Invalid Phone Number Format

```yaml
**Given** user is on form with phone field
**When** enters invalid phone: "[invalid-example]"
**Then** sees error: "Please enter a valid phone number"
```

**Invalid Phone Examples**:

- `123` (too short)
- `abcdefghij` (letters)
- `555-555-555-555` (too long)

---

#### 2.3: Invalid Date Format

```yaml
**Given** user is on form with date field
**When** enters invalid date: "[invalid-example]"
**Then** sees error: "Please enter a valid date"
```

**Invalid Date Examples**:

- `13/32/2025` (invalid month/day)
- `02/30/2025` (February 30th doesn't exist)
- `2025-13-01` (month 13 doesn't exist)

---

### Scenario 3: Boundary Value Testing

**Objective**: Test minimum and maximum acceptable values

#### 3.1: Text Length Limits

| Field     | Min Length | Max Length | Test Values            |
| --------- | ---------- | ---------- | ---------------------- |
| [Field 1] | [X] chars  | [Y] chars  | Test at X-1, X, Y, Y+1 |
| [Field 2] | [X] chars  | [Y] chars  | Test at X-1, X, Y, Y+1 |

**Test Case - Below Minimum**:

```yaml
**Given** field requires minimum [X] characters
**When** enters [X-1] characters
**Then** sees error: "Must be at least [X] characters"
```

**Test Case - Above Maximum**:

```yaml
**Given** field allows maximum [Y] characters
**When** attempts to enter [Y+1] characters
**Then** input is truncated at [Y] characters
**Or** sees error: "Maximum [Y] characters allowed"
```

---

#### 3.2: Numeric Range Limits

| Field           | Min Value | Max Value | Test Values                    |
| --------------- | --------- | --------- | ------------------------------ |
| [Numeric Field] | [MIN]     | [MAX]     | Test at MIN-1, MIN, MAX, MAX+1 |

**Test Case - Below Minimum**:

```yaml
**Given** field requires value ≥ [MIN]
**When** enters value < [MIN]
**Then** sees error: "Value must be at least [MIN]"
```

**Test Case - Above Maximum**:

```yaml
**Given** field allows value ≤ [MAX]
**When** enters value > [MAX]
**Then** sees error: "Value cannot exceed [MAX]"
```

---

### Scenario 4: Special Characters & Injection Attempts

**Objective**: Validate protection against malicious input

#### 4.1: SQL Injection Attempts

```yaml
**Given** user is on text input field
**When** enters SQL injection string: "'; DROP TABLE users; --"
**Then** input is sanitized or escaped
**And** no database error occurs
**And** sees generic error OR input is accepted as plain text
```

**Test Strings**:

- `' OR '1'='1`
- `'; DROP TABLE users; --`
- `admin'--`
- `1' UNION SELECT NULL--`

---

#### 4.2: XSS (Cross-Site Scripting) Attempts

```yaml
**Given** user is on text input field
**When** enters XSS payload: "<script>alert('XSS')</script>"
**Then** script does not execute
**And** input is sanitized/escaped
**And** renders as plain text if displayed
```

**Test Strings**:

- `<script>alert('XSS')</script>`
- `<img src=x onerror=alert('XSS')>`
- `javascript:alert('XSS')`
- `<iframe src="javascript:alert('XSS')"></iframe>`

---

#### 4.3: HTML Injection

```yaml
**Given** user is on text input field
**When** enters HTML tags: "<h1>Test</h1><p>Content</p>"
**Then** HTML is escaped and rendered as plain text
**Or** only allowed tags are rendered (if rich text supported)
```

---

## Network & API Errors

### Scenario 5: Network Failures

#### 5.1: Complete Network Loss

```yaml
**Given** user is performing [feature action]
**When** network connection is lost mid-request
**Then** sees error: "Network error. Please check your connection."
**And** data entered is preserved
**And** can retry after connection restored
```

**Expected Behavior**:

- Timeout after [X] seconds
- Clear error message
- Retry mechanism available
- No data loss

---

#### 5.2: Slow Network (Timeout)

```yaml
**Given** user submits [feature action]
**When** API response takes > [timeout] seconds
**Then** sees timeout error message
**And** loading indicator stops
**And** form remains editable for retry
```

---

### Scenario 6: Backend API Errors

#### 6.1: 400 Bad Request

```yaml
**Given** user submits valid-looking data
**When** backend rejects with 400 Bad Request
**Then** sees error message explaining issue
**And** can correct and resubmit
```

**Error Message Example**: "Invalid data format. Please check your inputs."

---

#### 6.2: 401 Unauthorized (Session Expired)

```yaml
**Given** user is authenticated and using feature
**When** session expires during action
**Then** sees message: "Your session has expired"
**And** is redirected to login page
**And** can log back in and resume work
```

**Data Preservation**:

- Form data saved to localStorage/sessionStorage
- Restored after re-authentication

---

#### 6.3: 403 Forbidden (Insufficient Permissions)

```yaml
**Given** user attempts unauthorized action
**When** backend returns 403 Forbidden
**Then** sees error: "You don't have permission to perform this action"
**And** is NOT redirected (stays on page)
**And** can navigate away or request access
```

---

#### 6.4: 404 Not Found (Resource Missing)

```yaml
**Given** user navigates to [/feature/specific-id]
**When** resource ID doesn't exist
**Then** sees "Resource not found" error
**And** gets option to return to [safe page]
```

---

#### 6.5: 500 Internal Server Error

```yaml
**Given** user submits action
**When** backend encounters internal error
**Then** sees user-friendly error: "Something went wrong. Please try again."
**And** error is logged for debugging
**And** can retry action
```

**Important**: Never expose internal error details to users

---

#### 6.6: 503 Service Unavailable

```yaml
**Given** user attempts to use feature
**When** backend service is down/overloaded
**Then** sees: "Service temporarily unavailable. Please try again later."
**And** gets estimated restoration time (if available)
```

---

## Data Conflict & Race Conditions

### Scenario 7: Concurrent Modification

#### 7.1: Optimistic Locking Conflict

```yaml
**Given** User A and User B both edit same record
**When** User A saves changes
**And** User B saves changes (without seeing User A's updates)
**Then** User B sees conflict error
**And** gets option to:
  - View current version
  - Merge changes
  - Overwrite (with warning)
```

---

#### 7.2: Duplicate Submission Prevention

```yaml
**Given** user submits form
**When** clicks "Submit" multiple times rapidly
**Then** only ONE submission is processed
**And** button is disabled after first click
**And** subsequent clicks are ignored
```

**Expected Behavior**:

- Button disabled immediately on click
- Loading indicator shown
- No duplicate database records created

---

### Scenario 8: Stale Data Handling

#### 8.1: Data Refresh After Long Session

```yaml
**Given** user has page open for extended period
**When** data changes on backend
**And** user performs action with stale data
**Then** sees notification: "Data has been updated. Refreshing..."
**And** page data refreshes automatically
```

---

## Authorization & Security Errors

### Scenario 9: Unauthorized Access Attempts

#### 9.1: Direct URL Access Without Auth

```yaml
**Given** unauthenticated user
**When** navigates directly to [/protected-route]
**Then** is redirected to login page
**And** sees message: "Please log in to continue"
**And** is redirected back after successful login
```

---

#### 9.2: Access After Logout

```yaml
**Given** user is logged in and using feature
**When** logs out in another tab
**And** attempts action in original tab
**Then** sees "Session expired" message
**And** is redirected to login
```

---

#### 9.3: Token/Session Tampering

```yaml
**Given** malicious user manipulates auth token
**When** attempts to make API request
**Then** request is rejected with 401
**And** user is logged out
**And** token is invalidated
```

---

## State Management Errors

### Scenario 10: Invalid State Transitions

#### 10.1: Out-of-Order Actions

```yaml
**Given** feature requires multi-step process
**When** user skips to later step without completing earlier steps
**Then** sees error: "Please complete [previous step] first"
**And** is redirected to correct step
```

---

#### 10.2: Browser Back Button Issues

```yaml
**Given** user completed [feature action]
**When** clicks browser back button
**Then** sees appropriate state (not stale data)
**And** cannot resubmit completed action
**And** sees warning if action is not repeatable
```

---

## Maestro E2E Test Pattern

### Edge Case Test Example

**File**: `tests/maestro/[feature]/[feature]-edge-cases-001.yaml`

```yaml
# [FEATURE_NAME] - Error Handling Validation
url: [http://localhost:PORT/feature-route]
tags:
  - regression
  - [feature]
  - edge-cases
  - error-handling

---
# Setup monitoring
- runFlow: ../../common/console-guard-enhanced.yaml
- runFlow: ../../common/network-monitor.yaml

# Navigate to feature
- launchApp
# [... authentication steps ...]
- tapOn:
    text: '[FEATURE_NAME]'
- extendedWaitUntil:
    visible: '[Feature Heading]'
    timeout: 5000

# Test: Submit empty required fields
- tapOn:
    text: 'Submit'
- extendedWaitUntil:
    visible: '[Error message or validation]'
    timeout: 3000
- evalScript:
    label: Verify validation errors shown
    script: |
      const errors = document.querySelectorAll('[data-testid$="-error"]');
      if (errors.length === 0) {
        throw new Error('No validation errors shown for empty required fields');
      }

# Test: Invalid email format
- tapOn:
    text: 'Email'
- inputText: 'invalid-email'
- tapOn:
    text: 'Submit'
- evalScript:
    label: Verify email validation error
    script: |
      const emailError = document.querySelector('[data-testid="email-error"]');
      if (!emailError || !emailError.textContent.includes('valid email')) {
        throw new Error('Email validation error not shown');
      }

# Verify no console errors (UI handled gracefully)
- runFlow: ../../common/validate-health.yaml
```

---

## Test Coverage Checklist

### Input Validation

- [ ] Empty required fields rejected
- [ ] Invalid formats rejected (email, phone, date)
- [ ] Minimum length enforced
- [ ] Maximum length enforced
- [ ] Numeric ranges validated
- [ ] Special characters handled safely
- [ ] SQL injection attempts blocked
- [ ] XSS attempts sanitized

### Error Handling

- [ ] Network failures handled gracefully
- [ ] Timeout errors communicated clearly
- [ ] API errors display user-friendly messages
- [ ] 401/403/404/500 errors handled appropriately
- [ ] Data preserved on errors when possible
- [ ] Retry mechanisms available

### Security

- [ ] Unauthorized access blocked
- [ ] Session expiration handled
- [ ] Token tampering detected
- [ ] Malicious input sanitized

### Data Integrity

- [ ] Duplicate submissions prevented
- [ ] Concurrent modifications handled
- [ ] Stale data detected
- [ ] Invalid state transitions blocked

---

## Error Message Guidelines

### Good Error Messages

✅ **Clear**: "Email is required"
✅ **Actionable**: "Password must be at least 8 characters"
✅ **Specific**: "Phone number must be in format: (XXX) XXX-XXXX"
✅ **Friendly**: "Oops! Something went wrong. Please try again."

### Bad Error Messages

❌ **Vague**: "Error"
❌ **Technical**: "NullPointerException in UserService.java:42"
❌ **Blame**: "You entered invalid data"
❌ **Useless**: "An error occurred"

---

## Related Documentation

- **[README.md](./README.md)** - Feature overview
- **[green-path.md](./green-path.md)** - Happy path scenarios
- **[security.md](./security.md)** - Security testing
- **[data-validation.md](./data-validation.md)** - Data integrity
- **[backend-integration.md](./backend-integration.md)** - API integration

---

## Notes for Test Authors

### Testing Strategy

1. **Test happy path first** - ensure feature works before testing failures
2. **Prioritize critical errors** - focus on data loss, security, crashes
3. **Test realistic scenarios** - common user mistakes, not just edge cases
4. **Verify error recovery** - users can fix mistakes and continue

### Common Mistakes

- Testing only extreme edge cases, ignoring common user errors
- Not verifying data preservation after errors
- Accepting generic "Error" messages instead of helpful guidance
- Not testing error scenarios across different user roles
- Forgetting to test browser-specific behaviors (back button, refresh)
