# Data Validation: [FEATURE_NAME]

**Purpose**: Validate data integrity, input validation, and data consistency for [FEATURE_NAME]

---

## 📋 Instructions for Using This Template

This template is designed to be **portable across any project**. Replace all placeholders in `[BRACKETS]` with your project-specific values:

### Data Validation Placeholders

- `[FEATURE_NAME]` - Name of the feature being tested (e.g., "User Registration", "Product Catalog", "Order Checkout")
- `[/feature-route]` - URL route to the feature (e.g., "/register", "/products", "/checkout")
- `[API_ENDPOINT]` - Backend API endpoint (e.g., "/api/v1/users", "/api/v1/products")
- `[DATA_TYPE]` - Type of data being validated (e.g., "user profile", "product information", "order data")
- `[FIELD_NAME]` - Name of the field being validated (e.g., "email", "phone", "price", "quantity")
- `[VALIDATION_RULE]` - Specific validation rule (e.g., "email format", "phone format", "minimum length")
- `[MIN_VALUE]` / `[MAX_VALUE]` - Numeric boundaries for validation
- `[MIN_LENGTH]` / `[MAX_LENGTH]` - String length boundaries
- `[REQUIRED_FIELDS]` - List of required fields
- `[DATABASE_TABLE]` - Database table name (e.g., "users", "products", "orders")

### Example Transformation

**Template Version**:

```markdown
| Field        | Validation Rule   | Expected Behavior   |
| ------------ | ----------------- | ------------------- |
| [FIELD_NAME] | [VALIDATION_RULE] | [Expected behavior] |
```

**Your Implementation** (E-commerce Project):

```markdown
| Field         | Validation Rule               | Expected Behavior                           |
| ------------- | ----------------------------- | ------------------------------------------- |
| Product Price | Must be positive number       | Rejects negative or zero values             |
| Quantity      | Must be integer between 1-999 | Rejects decimals, zero, and values over 999 |
| Email         | Must match email format       | Rejects invalid email formats               |
```

**Your Implementation** (Healthcare Project):

```markdown
| Field             | Validation Rule         | Expected Behavior                               |
| ----------------- | ----------------------- | ----------------------------------------------- |
| Patient Age       | Must be integer 0-150   | Rejects negative, decimals, or unrealistic ages |
| Blood Pressure    | Must be format "120/80" | Rejects invalid systolic/diastolic patterns     |
| Prescription Date | Cannot be future date   | Rejects dates after today                       |
```

**Your Implementation** (Education Project):

```markdown
| Field           | Validation Rule             | Expected Behavior                       |
| --------------- | --------------------------- | --------------------------------------- |
| Student ID      | Must be 8-digit number      | Rejects non-numeric, wrong length       |
| GPA             | Must be decimal 0.0-4.0     | Rejects values outside range            |
| Enrollment Date | Must be valid academic year | Rejects dates outside academic calendar |
```

---

## Validation Categories

### Input Validation

- **Field-level validation**: Individual field requirements
- **Cross-field validation**: Dependencies between fields
- **Format validation**: Email, phone, URLs, dates, etc.
- **Type validation**: String, number, boolean, array, object
- **Range validation**: Min/max values, string length, array size
- **Pattern validation**: Regular expressions, custom patterns

### Data Integrity

- **Required fields**: All mandatory fields present
- **Referential integrity**: Foreign keys and relationships valid
- **Unique constraints**: No duplicate values where uniqueness required
- **Null handling**: Proper handling of null/undefined values
- **Default values**: Correct default values applied

### Business Logic Validation

- **Business rules**: Domain-specific validation rules
- **State transitions**: Valid state changes
- **Calculations**: Computed values are correct
- **Temporal rules**: Date/time constraints
- **Quantity rules**: Stock levels, capacity constraints

---

## Field-Level Validation Test Scenarios

### Scenario 1: Required Field Validation

**Given** a form with required fields for [FEATURE_NAME]
**When** user attempts to submit without filling required fields
**Then** form should display validation errors for each missing field
**And** form submission should be blocked until all required fields are filled

**Required Fields**:

- `[REQUIRED_FIELD_1]` - [Description]
- `[REQUIRED_FIELD_2]` - [Description]
- `[REQUIRED_FIELD_3]` - [Description]

**Maestro Test Pattern**:

```yaml
# Required Field Validation Test
url: http://127.0.0.1:3201[/feature-route]
tags:
  - regression
  - [feature]
  - validation
  - required-fields

---
# Setup
- runFlow: ../../common/console-guard-enhanced.yaml
- runFlow: ../../common/network-monitor.yaml

# Navigate to form
- launchApp
- extendedWaitUntil:
    visible: '[Feature Form Heading]'
    timeout: 5000

# Attempt to submit empty form
- tapOn:
    text: 'Submit'

# Verify validation errors appear
- evalScript:
    label: Verify required field validation errors
    script: |
      const requiredFields = [
        '[REQUIRED_FIELD_1]',
        '[REQUIRED_FIELD_2]',
        '[REQUIRED_FIELD_3]'
      ];

      const missingErrors = [];

      for (const fieldName of requiredFields) {
        const errorElement = document.querySelector(`[data-testid="${fieldName}-error"]`);
        if (!errorElement || !errorElement.textContent.trim()) {
          missingErrors.push(fieldName);
        }
      }

      if (missingErrors.length > 0) {
        throw new Error(`Missing validation errors for fields: ${missingErrors.join(', ')}`);
      }

      console.log('All required field validation errors displayed correctly');

# Verify form submission blocked
- evalScript:
    label: Verify form not submitted
    script: |
      // Check that we're still on the form page (not redirected to success page)
      const currentURL = window.location.pathname;
      if (!currentURL.includes('[/feature-route]')) {
        throw new Error('Form was submitted despite validation errors');
      }

# Health check
- runFlow: ../../common/validate-health.yaml
```

---

### Scenario 2: String Format Validation

**Given** fields requiring specific string formats (email, phone, URL, etc.)
**When** user enters invalid format
**Then** validation error should display
**And** error message should explain correct format

**String Format Fields**:

| Field       | Format        | Valid Example       | Invalid Example |
| ----------- | ------------- | ------------------- | --------------- |
| Email       | RFC 5322      | user@example.com    | user@.com       |
| Phone       | [Your format] | (555) 123-4567      | 555-123         |
| URL         | http(s)://... | https://example.com | example         |
| Postal Code | [Your format] | 12345               | ABC             |
| Date        | YYYY-MM-DD    | 2025-10-08          | 10/08/2025      |

**Maestro Test Pattern**:

```yaml
# String Format Validation Test
url: http://127.0.0.1:3201[/feature-route]
tags:
  - regression
  - [feature]
  - validation
  - format-validation

---
# Setup
- runFlow: ../../common/console-guard-enhanced.yaml

# Navigate to form
- launchApp
- extendedWaitUntil:
    visible: '[Feature Form Heading]'
    timeout: 5000

# Test invalid email format
- tapOn:
    text: 'Email Address'
- inputText: 'invalid-email@'
- tapOn:
    text: '[Next Field]' # Trigger blur event

- evalScript:
    label: Verify email format validation
    script: |
      const emailError = document.querySelector('[data-testid="email-error"]');
      if (!emailError || !emailError.textContent.includes('valid email')) {
        throw new Error('Email format validation error not displayed');
      }
      console.log('Email format validation working correctly');

# Test invalid phone format
- tapOn:
    text: 'Phone Number'
- inputText: '555-12' # Too short
- tapOn:
    text: '[Next Field]'

- evalScript:
    label: Verify phone format validation
    script: |
      const phoneError = document.querySelector('[data-testid="phone-error"]');
      if (!phoneError || phoneError.textContent.trim() === '') {
        throw new Error('Phone format validation error not displayed');
      }
      console.log('Phone format validation working correctly');

# Test valid formats clear errors
- tapOn:
    text: 'Email Address'
- inputText: 'user@example.com' # Clear field and enter valid email
- tapOn:
    text: '[Next Field]'

- evalScript:
    label: Verify valid email clears error
    script: |
      const emailError = document.querySelector('[data-testid="email-error"]');
      if (emailError && emailError.textContent.trim() !== '') {
        throw new Error('Email error not cleared for valid input');
      }
      console.log('Valid email format accepted');

# Health check
- runFlow: ../../common/validate-health.yaml
```

---

### Scenario 3: Numeric Range Validation

**Given** numeric fields with min/max constraints
**When** user enters values outside valid range
**Then** validation error should display with allowed range

**Numeric Fields with Constraints**:

| Field     | Min Value   | Max Value   | Data Type | Notes              |
| --------- | ----------- | ----------- | --------- | ------------------ |
| [FIELD_1] | [MIN_VALUE] | [MAX_VALUE] | Integer   | [Additional notes] |
| [FIELD_2] | [MIN_VALUE] | [MAX_VALUE] | Decimal   | [Additional notes] |
| [FIELD_3] | [MIN_VALUE] | [MAX_VALUE] | Float     | [Additional notes] |

**Test Cases**:

- Below minimum: `[MIN_VALUE - 1]` → Should reject
- Minimum: `[MIN_VALUE]` → Should accept
- Within range: `[MID_VALUE]` → Should accept
- Maximum: `[MAX_VALUE]` → Should accept
- Above maximum: `[MAX_VALUE + 1]` → Should reject
- Decimal in integer field: `[VALUE].5` → Should reject (if integer required)
- Negative (if not allowed): `-[VALUE]` → Should reject

**Maestro Test Pattern**:

```yaml
# Numeric Range Validation Test
url: http://127.0.0.1:3201[/feature-route]
tags:
  - regression
  - [feature]
  - validation
  - numeric-validation

---
# Setup
- runFlow: ../../common/console-guard-enhanced.yaml

# Navigate to form
- launchApp
- extendedWaitUntil:
    visible: '[Feature Form Heading]'
    timeout: 5000

# Test value below minimum
- tapOn:
    text: '[Numeric Field Label]'
- inputText: '[BELOW_MIN_VALUE]'
- tapOn:
    text: '[Next Field]'

- evalScript:
    label: Verify minimum value validation
    script: |
      const error = document.querySelector('[data-testid="[field-name]-error"]');
      if (!error || !error.textContent.includes('minimum')) {
        throw new Error('Minimum value validation error not displayed');
      }
      console.log('Minimum value validation working');

# Test value above maximum
- tapOn:
    text: '[Numeric Field Label]'
- inputText: '[ABOVE_MAX_VALUE]'
- tapOn:
    text: '[Next Field]'

- evalScript:
    label: Verify maximum value validation
    script: |
      const error = document.querySelector('[data-testid="[field-name]-error"]');
      if (!error || !error.textContent.includes('maximum')) {
        throw new Error('Maximum value validation error not displayed');
      }
      console.log('Maximum value validation working');

# Test decimal in integer field (if applicable)
- tapOn:
    text: '[Integer Field Label]'
- inputText: '[VALUE].5'
- tapOn:
    text: '[Next Field]'

- evalScript:
    label: Verify integer validation
    script: |
      const error = document.querySelector('[data-testid="[integer-field]-error"]');
      if (!error || !error.textContent.includes('integer') && !error.textContent.includes('whole number')) {
        throw new Error('Integer validation error not displayed');
      }
      console.log('Integer validation working');

# Test valid value within range
- tapOn:
    text: '[Numeric Field Label]'
- inputText: '[VALID_MID_VALUE]'
- tapOn:
    text: '[Next Field]'

- evalScript:
    label: Verify valid value accepted
    script: |
      const error = document.querySelector('[data-testid="[field-name]-error"]');
      if (error && error.textContent.trim() !== '') {
        throw new Error('Valid value rejected: ' + error.textContent);
      }
      console.log('Valid numeric value accepted');

# Health check
- runFlow: ../../common/validate-health.yaml
```

---

### Scenario 4: String Length Validation

**Given** text fields with length constraints
**When** user enters text outside valid length
**Then** validation error should display with length requirements

**String Length Constraints**:

| Field     | Min Length   | Max Length   | Notes              |
| --------- | ------------ | ------------ | ------------------ |
| [FIELD_1] | [MIN_LENGTH] | [MAX_LENGTH] | [Additional notes] |
| [FIELD_2] | [MIN_LENGTH] | [MAX_LENGTH] | [Additional notes] |
| [FIELD_3] | [MIN_LENGTH] | [MAX_LENGTH] | [Additional notes] |

**Test Cases**:

- Below minimum length: `[MIN_LENGTH - 1]` characters → Should reject
- Minimum length: `[MIN_LENGTH]` characters → Should accept
- Within range: `[MID_LENGTH]` characters → Should accept
- Maximum length: `[MAX_LENGTH]` characters → Should accept
- Above maximum length: `[MAX_LENGTH + 1]` characters → Should reject or truncate
- Empty string: `""` → Should reject (if required)

**Maestro Test Pattern**:

```yaml
# String Length Validation Test
url: http://127.0.0.1:3201[/feature-route]
tags:
  - regression
  - [feature]
  - validation
  - string-length

---
# Setup
- runFlow: ../../common/console-guard-enhanced.yaml

# Navigate to form
- launchApp
- extendedWaitUntil:
    visible: '[Feature Form Heading]'
    timeout: 5000

# Test below minimum length
- tapOn:
    text: '[Text Field Label]'
- inputText: '[TOO_SHORT_TEXT]'
- tapOn:
    text: '[Next Field]'

- evalScript:
    label: Verify minimum length validation
    script: |
      const error = document.querySelector('[data-testid="[field-name]-error"]');
      if (!error || !error.textContent.includes('minimum') && !error.textContent.includes('at least')) {
        throw new Error('Minimum length validation error not displayed');
      }
      console.log('Minimum length validation working');

# Test above maximum length
- tapOn:
    text: '[Text Field Label]'
- inputText: '[TOO_LONG_TEXT]'
- tapOn:
    text: '[Next Field]'

- evalScript:
    label: Verify maximum length validation
    script: |
      const error = document.querySelector('[data-testid="[field-name]-error"]');
      const input = document.querySelector('[data-testid="[field-name]"]');

      // Check if error displayed OR input was truncated to max length
      if (error && error.textContent.includes('maximum')) {
        console.log('Maximum length validation error displayed');
      } else if (input && input.value.length === [MAX_LENGTH]) {
        console.log('Input truncated to maximum length');
      } else {
        throw new Error('Maximum length not enforced');
      }

# Test valid length
- tapOn:
    text: '[Text Field Label]'
- inputText: '[VALID_LENGTH_TEXT]'
- tapOn:
    text: '[Next Field]'

- evalScript:
    label: Verify valid length accepted
    script: |
      const error = document.querySelector('[data-testid="[field-name]-error"]');
      if (error && error.textContent.trim() !== '') {
        throw new Error('Valid length rejected: ' + error.textContent);
      }
      console.log('Valid string length accepted');

# Health check
- runFlow: ../../common/validate-health.yaml
```

---

## Cross-Field Validation Test Scenarios

### Scenario 5: Dependent Field Validation

**Given** fields with dependencies on other fields
**When** related field values conflict
**Then** validation error should explain the constraint

**Common Cross-Field Validations**:

| Primary Field | Dependent Field  | Validation Rule                   | Example                               |
| ------------- | ---------------- | --------------------------------- | ------------------------------------- |
| Start Date    | End Date         | End Date must be after Start Date | Start: 2025-01-01, End: 2025-01-02 ✅ |
| Minimum Value | Maximum Value    | Max must be greater than Min      | Min: 10, Max: 20 ✅                   |
| Password      | Confirm Password | Both must match                   | password123 = password123 ✅          |
| Country       | State/Province   | State must be valid for Country   | US + California ✅                    |
| [FIELD_1]     | [FIELD_2]        | [Your rule]                       | [Your example]                        |

**Maestro Test Pattern**:

```yaml
# Cross-Field Validation Test
url: http://127.0.0.1:3201[/feature-route]
tags:
  - regression
  - [feature]
  - validation
  - cross-field

---
# Setup
- runFlow: ../../common/console-guard-enhanced.yaml

# Navigate to form
- launchApp
- extendedWaitUntil:
    visible: '[Feature Form Heading]'
    timeout: 5000

# Test: End Date before Start Date (should fail)
- tapOn:
    text: 'Start Date'
- inputText: '2025-12-31'
- tapOn:
    text: 'End Date'
- inputText: '2025-01-01' # Before start date
- tapOn:
    text: '[Next Field]'

- evalScript:
    label: Verify date range validation
    script: |
      const error = document.querySelector('[data-testid="end-date-error"]');
      if (!error || !error.textContent.toLowerCase().includes('after')) {
        throw new Error('Date range validation error not displayed');
      }
      console.log('Date range validation working');

# Test: Password mismatch (should fail)
- tapOn:
    text: 'Password'
- inputText: 'SecurePass123!'
- tapOn:
    text: 'Confirm Password'
- inputText: 'DifferentPass456!'
- tapOn:
    text: '[Next Field]'

- evalScript:
    label: Verify password match validation
    script: |
      const error = document.querySelector('[data-testid="confirm-password-error"]');
      if (!error || !error.textContent.toLowerCase().includes('match')) {
        throw new Error('Password match validation error not displayed');
      }
      console.log('Password match validation working');

# Test: Valid cross-field values (should pass)
- tapOn:
    text: 'Password'
- inputText: 'SecurePass123!'
- tapOn:
    text: 'Confirm Password'
- inputText: 'SecurePass123!'
- tapOn:
    text: '[Next Field]'

- evalScript:
    label: Verify matching passwords accepted
    script: |
      const error = document.querySelector('[data-testid="confirm-password-error"]');
      if (error && error.textContent.trim() !== '') {
        throw new Error('Matching passwords rejected: ' + error.textContent);
      }
      console.log('Matching passwords accepted');

# Health check
- runFlow: ../../common/validate-health.yaml
```

---

## API Data Validation Test Scenarios

### Scenario 6: API Request Validation

**Given** API endpoint at `[API_ENDPOINT]`
**When** invalid data is sent in request
**Then** API should return 400 Bad Request with validation errors

**API Request Validation**:

| Field     | Invalid Value   | Expected HTTP Status | Expected Error Message |
| --------- | --------------- | -------------------- | ---------------------- |
| [FIELD_1] | [Invalid value] | 400                  | [Error message]        |
| [FIELD_2] | [Invalid value] | 400                  | [Error message]        |
| [FIELD_3] | [Invalid value] | 400                  | [Error message]        |

**Maestro Test Pattern**:

```yaml
# API Request Validation Test
url: http://127.0.0.1:3201[/feature-route]
tags:
  - regression
  - [feature]
  - validation
  - api-validation

---
# Setup
- runFlow: ../../common/console-guard-enhanced.yaml
- runFlow: ../../common/network-monitor.yaml

# Navigate to form
- launchApp
- extendedWaitUntil:
    visible: '[Feature Form Heading]'
    timeout: 5000

# Submit form with invalid data
- tapOn:
    text: '[Field 1]'
- inputText: '[INVALID_VALUE_1]'
- tapOn:
    text: '[Field 2]'
- inputText: '[INVALID_VALUE_2]'
- tapOn:
    text: 'Submit'

# Wait for API response
- extendedWaitUntil:
    visible: '[Error Message Element]'
    timeout: 5000

# Verify API returned 400 Bad Request
- evalScript:
    label: Verify API validation response
    script: |
      // Check network errors for API call
      const networkErrors = window.__vetlinkedNetworkErrors || [];
      const apiCall = networkErrors.find(err => err.includes('[API_ENDPOINT]'));

      if (!apiCall) {
        // No error means it might have succeeded (which is wrong)
        // Check if we're on success page
        const currentURL = window.location.pathname;
        if (currentURL.includes('success')) {
          throw new Error('Invalid data was accepted by API');
        }
      }

      // Verify 400 status code in console or network tab
      const performanceEntries = performance.getEntriesByType('resource');
      const apiEntry = performanceEntries.find(entry => 
        entry.name.includes('[API_ENDPOINT]')
      );

      if (apiEntry) {
        console.log('API call detected:', apiEntry.name);
      }

# Verify error message displayed to user
- evalScript:
    label: Verify validation error message displayed
    script: |
      const errorElement = document.querySelector('[data-testid="api-error-message"]');
      if (!errorElement || errorElement.textContent.trim() === '') {
        throw new Error('API validation error not displayed to user');
      }

      console.log('API validation error displayed:', errorElement.textContent);

# Health check
- runFlow: ../../common/validate-health.yaml
```

---

### Scenario 7: API Response Validation

**Given** API endpoint returns data
**When** response is received
**Then** response should match expected schema

**Expected API Response Schema**:

```json
{
  "[DATA_TYPE]": {
    "[FIELD_1]": "[DATA_TYPE]",
    "[FIELD_2]": "[DATA_TYPE]",
    "[FIELD_3]": "[DATA_TYPE]",
    "required_fields": ["[FIELD_1]", "[FIELD_2]"]
  }
}
```

**Schema Validation Checks**:

- All required fields are present
- Field data types match expected types
- No unexpected additional fields (if strict schema)
- Nested objects have correct structure
- Arrays contain expected item types

**Maestro Test Pattern**:

```yaml
# API Response Validation Test
url: http://127.0.0.1:3201[/feature-route]
tags:
  - regression
  - [feature]
  - validation
  - api-response

---
# Setup
- runFlow: ../../common/console-guard-enhanced.yaml
- runFlow: ../../common/network-monitor.yaml

# Navigate to page that calls API
- launchApp
- extendedWaitUntil:
    visible: '[Page Heading]'
    timeout: 5000

# Wait for API call to complete
- extendedWaitUntil:
    visible: '[Data Loaded Indicator]'
    timeout: 5000

# Validate API response schema
- evalScript:
    label: Validate API response schema
    script: |
      // Capture API response from component state or network
      const apiData = window.__apiResponse || null;

      if (!apiData) {
        throw new Error('No API response data found');
      }

      // Define expected schema
      const expectedSchema = {
        '[FIELD_1]': 'string',
        '[FIELD_2]': 'number',
        '[FIELD_3]': 'boolean',
        '[FIELD_4]': 'object'
      };

      const requiredFields = ['[FIELD_1]', '[FIELD_2]'];

      // Validate required fields present
      const missingFields = requiredFields.filter(field => !(field in apiData));
      if (missingFields.length > 0) {
        throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
      }

      // Validate field types
      const typeErrors = [];
      for (const [field, expectedType] of Object.entries(expectedSchema)) {
        if (field in apiData) {
          const actualType = typeof apiData[field];
          if (actualType !== expectedType) {
            typeErrors.push(`${field}: expected ${expectedType}, got ${actualType}`);
          }
        }
      }

      if (typeErrors.length > 0) {
        throw new Error(`Type validation errors: ${typeErrors.join(', ')}`);
      }

      console.log('API response schema validation passed');

# Health check
- runFlow: ../../common/validate-health.yaml
```

---

## Database Validation Test Scenarios

### Scenario 8: Database Constraint Validation

**Given** database table `[DATABASE_TABLE]` with constraints
**When** data is inserted/updated
**Then** constraints should be enforced

**Database Constraints**:

| Constraint Type | Field     | Rule                           | Example               |
| --------------- | --------- | ------------------------------ | --------------------- |
| NOT NULL        | [FIELD_1] | Cannot be null                 | ❌ NULL               |
| UNIQUE          | [FIELD_2] | Must be unique                 | ❌ Duplicate email    |
| CHECK           | [FIELD_3] | Must meet condition            | ❌ Age < 0            |
| FOREIGN KEY     | [FIELD_4] | Must reference existing record | ❌ Invalid user_id    |
| DEFAULT         | [FIELD_5] | Default value if not provided  | ✅ created_at = NOW() |

**Test Cases**:

1. **NOT NULL Constraint**:
   - Attempt to insert record with NULL value in NOT NULL field
   - Expected: Database rejects with constraint violation error
   - API should return 400 Bad Request with clear error message

2. **UNIQUE Constraint**:
   - Attempt to insert duplicate value in UNIQUE field
   - Expected: Database rejects with unique constraint violation
   - API should return 409 Conflict with clear error message

3. **CHECK Constraint**:
   - Attempt to insert value that fails CHECK condition
   - Expected: Database rejects with check constraint violation
   - API should return 400 Bad Request with constraint details

4. **FOREIGN KEY Constraint**:
   - Attempt to insert record with non-existent foreign key reference
   - Expected: Database rejects with foreign key violation
   - API should return 400 Bad Request indicating invalid reference

**Validation via API Testing**:

Since Maestro cannot directly test database constraints, we validate them through API error responses:

```yaml
# Database Constraint Validation via API
url: http://127.0.0.1:3201[/feature-route]
tags:
  - regression
  - [feature]
  - validation
  - database-constraints

---
# Setup
- runFlow: ../../common/console-guard-enhanced.yaml
- runFlow: ../../common/network-monitor.yaml

# Test UNIQUE constraint violation (duplicate email)
- launchApp
- extendedWaitUntil:
    visible: '[Feature Form Heading]'
    timeout: 5000

- tapOn:
    text: 'Email'
- inputText: '[EXISTING_EMAIL]' # Email that already exists in database
- tapOn:
    text: 'Password'
- inputText: 'ValidPassword123!'
- tapOn:
    text: 'Submit'

# Verify duplicate error
- extendedWaitUntil:
    visible: '[Error Message]'
    timeout: 5000

- evalScript:
    label: Verify unique constraint error
    script: |
      const errorElement = document.querySelector('[data-testid="email-error"]');
      if (!errorElement || 
          (!errorElement.textContent.includes('already exists') &&
           !errorElement.textContent.includes('duplicate') &&
           !errorElement.textContent.includes('already taken'))) {
        throw new Error('Unique constraint violation error not displayed properly');
      }
      console.log('Unique constraint validation working');

# Health check
- runFlow: ../../common/validate-health.yaml
```

---

### Scenario 9: Referential Integrity Validation

**Given** related records across multiple tables
**When** operations affect related data
**Then** referential integrity should be maintained

**Referential Integrity Checks**:

| Parent Table   | Child Table   | Foreign Key | Cascade Behavior             |
| -------------- | ------------- | ----------- | ---------------------------- |
| [PARENT_TABLE] | [CHILD_TABLE] | [FK_FIELD]  | [ON DELETE CASCADE/RESTRICT] |
| [TABLE_1]      | [TABLE_2]     | [FK_FIELD]  | [ON DELETE CASCADE/RESTRICT] |

**Test Cases**:

1. **Valid Foreign Key Reference**:
   - Insert child record with valid parent reference
   - Expected: Insert succeeds

2. **Invalid Foreign Key Reference**:
   - Attempt to insert child record with non-existent parent ID
   - Expected: Database rejects with foreign key violation
   - API returns 400 Bad Request

3. **CASCADE DELETE (if configured)**:
   - Delete parent record
   - Expected: Related child records automatically deleted
   - Verify child records no longer exist

4. **RESTRICT DELETE (if configured)**:
   - Attempt to delete parent record with existing child records
   - Expected: Database rejects deletion
   - API returns 409 Conflict indicating dependent records exist

**Maestro Test Pattern** (via UI/API):

```yaml
# Referential Integrity Validation
url: http://127.0.0.1:3201[/feature-route]
tags:
  - regression
  - [feature]
  - validation
  - referential-integrity

---
# Setup
- runFlow: ../../common/console-guard-enhanced.yaml
- runFlow: ../../common/network-monitor.yaml

# Test invalid foreign key reference
- launchApp
- extendedWaitUntil:
    visible: '[Feature Form Heading]'
    timeout: 5000

# Select non-existent related record
- tapOn:
    text: '[Related Entity Dropdown]'
- tapOn:
    text: '[Invalid/Deleted Entity]' # ID that doesn't exist in parent table
- tapOn:
    text: 'Submit'

# Verify foreign key error
- extendedWaitUntil:
    visible: '[Error Message]'
    timeout: 5000

- evalScript:
    label: Verify foreign key constraint error
    script: |
      const errorElement = document.querySelector('[data-testid="api-error-message"]');
      if (!errorElement || 
          (!errorElement.textContent.includes('invalid') &&
           !errorElement.textContent.includes('not found') &&
           !errorElement.textContent.includes('does not exist'))) {
        throw new Error('Foreign key constraint violation error not displayed');
      }
      console.log('Foreign key constraint validation working');

# Health check
- runFlow: ../../common/validate-health.yaml
```

---

## Special Data Type Validation

### Scenario 10: Date and Time Validation

**Given** date/time fields
**When** invalid dates are entered
**Then** validation should reject invalid dates

**Date/Time Validation Rules**:

| Validation Type | Rule                           | Invalid Example | Valid Example    |
| --------------- | ------------------------------ | --------------- | ---------------- |
| Date Format     | YYYY-MM-DD                     | 10/08/2025      | 2025-10-08       |
| Future Date     | Cannot be in future            | 2026-01-01      | 2025-01-01       |
| Past Date       | Cannot be in past              | 2020-01-01      | 2025-10-08       |
| Date Range      | Within specific range          | 1900-01-01      | 2000-01-01       |
| Leap Year       | February 29 only in leap years | 2025-02-29      | 2024-02-29       |
| Business Hours  | 9:00 AM - 5:00 PM              | 8:00 PM         | 2:00 PM          |
| Time Zone       | Valid timezone                 | EST (ambiguous) | America/New_York |

**Maestro Test Pattern**:

```yaml
# Date/Time Validation Test
url: http://127.0.0.1:3201[/feature-route]
tags:
  - regression
  - [feature]
  - validation
  - date-time

---
# Setup
- runFlow: ../../common/console-guard-enhanced.yaml

# Navigate to form
- launchApp
- extendedWaitUntil:
    visible: '[Feature Form Heading]'
    timeout: 5000

# Test invalid date format
- tapOn:
    text: 'Date'
- inputText: '13/45/2025' # Invalid month and day
- tapOn:
    text: '[Next Field]'

- evalScript:
    label: Verify date format validation
    script: |
      const error = document.querySelector('[data-testid="date-error"]');
      if (!error || !error.textContent.toLowerCase().includes('invalid date')) {
        throw new Error('Date format validation error not displayed');
      }
      console.log('Date format validation working');

# Test future date (if not allowed)
- tapOn:
    text: 'Date'
- inputText: '2030-01-01' # Far future date
- tapOn:
    text: '[Next Field]'

- evalScript:
    label: Verify future date validation
    script: |
      const error = document.querySelector('[data-testid="date-error"]');
      if (!error || !error.textContent.toLowerCase().includes('future')) {
        throw new Error('Future date validation error not displayed');
      }
      console.log('Future date validation working');

# Test invalid leap year date (Feb 29 in non-leap year)
- tapOn:
    text: 'Date'
- inputText: '2025-02-29' # 2025 is not a leap year
- tapOn:
    text: '[Next Field]'

- evalScript:
    label: Verify leap year validation
    script: |
      const error = document.querySelector('[data-testid="date-error"]');
      if (!error || !error.textContent.toLowerCase().includes('invalid')) {
        throw new Error('Leap year date validation error not displayed');
      }
      console.log('Leap year validation working');

# Health check
- runFlow: ../../common/validate-health.yaml
```

---

### Scenario 11: File Upload Validation

**Given** file upload field
**When** invalid files are uploaded
**Then** validation should reject invalid files

**File Upload Validation Rules**:

| Validation Type  | Rule                | Invalid Example              | Valid Example      |
| ---------------- | ------------------- | ---------------------------- | ------------------ |
| File Type        | Allowed extensions  | .exe, .sh                    | .pdf, .jpg         |
| MIME Type        | Allowed MIME types  | application/x-executable     | image/jpeg         |
| File Size        | Max size limit      | 15MB file (if limit is 10MB) | 5MB file           |
| File Name        | Valid characters    | file<>.txt                   | file-name.txt      |
| Virus Scan       | No malware detected | infected.exe                 | clean-document.pdf |
| Image Dimensions | Min/max dimensions  | 100x100 (if min is 200x200)  | 1920x1080          |

**Maestro Test Pattern**:

```yaml
# File Upload Validation Test
url: http://127.0.0.1:3201[/feature-route]
tags:
  - regression
  - [feature]
  - validation
  - file-upload

---
# Setup
- runFlow: ../../common/console-guard-enhanced.yaml

# Navigate to upload page
- launchApp
- extendedWaitUntil:
    visible: '[Upload Form Heading]'
    timeout: 5000

# Test invalid file type
- evalScript:
    label: Attempt to upload invalid file type
    script: |
      const input = document.querySelector('input[type="file"]');
      if (!input) {
        throw new Error('File input not found');
      }

      // Create a fake File object with invalid type
      const file = new File(['content'], 'malware.exe', { 
        type: 'application/x-msdownload' 
      });

      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      input.files = dataTransfer.files;

      // Trigger change event
      const event = new Event('change', { bubbles: true });
      input.dispatchEvent(event);

      // Wait for validation
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Check for error message
      const errorElement = document.querySelector('[data-testid="file-upload-error"]');
      if (!errorElement || !errorElement.textContent.toLowerCase().includes('file type')) {
        throw new Error('File type validation error not displayed');
      }

      console.log('File type validation working:', errorElement.textContent);

# Test file size limit
- evalScript:
    label: Attempt to upload oversized file
    script: |
      const input = document.querySelector('input[type="file"]');

      // Create large file (11MB if limit is 10MB)
      const largeContent = new Array(11 * 1024 * 1024).fill('x').join('');
      const file = new File([largeContent], 'large-file.pdf', { 
        type: 'application/pdf' 
      });

      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      input.files = dataTransfer.files;

      const event = new Event('change', { bubbles: true });
      input.dispatchEvent(event);

      await new Promise(resolve => setTimeout(resolve, 1000));

      const errorElement = document.querySelector('[data-testid="file-upload-error"]');
      if (!errorElement || !errorElement.textContent.toLowerCase().includes('size')) {
        throw new Error('File size validation error not displayed');
      }

      console.log('File size validation working:', errorElement.textContent);

# Health check
- runFlow: ../../common/validate-health.yaml
```

---

## Data Consistency Validation

### Scenario 12: State Transition Validation

**Given** entity with state machine
**When** invalid state transition is attempted
**Then** transition should be rejected

**Valid State Transitions**:

```
[INITIAL_STATE] → [STATE_2] ✅
[INITIAL_STATE] → [STATE_3] ❌ (invalid transition)
[STATE_2] → [FINAL_STATE] ✅
[STATE_3] → [INITIAL_STATE] ❌ (cannot go backward)
```

**State Transition Matrix**:

| From State | To State  | Valid? | Notes                   |
| ---------- | --------- | ------ | ----------------------- |
| [STATE_1]  | [STATE_2] | ✅     | Normal progression      |
| [STATE_1]  | [STATE_3] | ❌     | Must go through STATE_2 |
| [STATE_2]  | [STATE_3] | ✅     | Normal progression      |
| [STATE_3]  | [STATE_1] | ❌     | Cannot reverse          |

**Test Cases**:

1. Test valid state transitions succeed
2. Test invalid state transitions are rejected
3. Test state cannot skip intermediate states
4. Test state cannot reverse (if unidirectional)
5. Test final states cannot transition further

---

### Scenario 13: Calculated Field Validation

**Given** fields with calculated values
**When** related fields change
**Then** calculated fields should update correctly

**Calculated Fields**:

| Calculated Field | Formula   | Input Fields         | Expected Behavior                    |
| ---------------- | --------- | -------------------- | ------------------------------------ |
| [CALC_FIELD_1]   | [Formula] | [Input 1], [Input 2] | Auto-updates when inputs change      |
| [CALC_FIELD_2]   | [Formula] | [Input 3], [Input 4] | Read-only, cannot be manually edited |
| [CALC_FIELD_3]   | [Formula] | [Input 5], [Input 6] | Validates against business rules     |

**Example: E-commerce Order Total**:

```
Subtotal = Sum of (item.price * item.quantity)
Tax = Subtotal * tax_rate
Shipping = shipping_method.cost
Discount = apply_discount_code(subtotal)
Total = Subtotal + Tax + Shipping - Discount
```

**Maestro Test Pattern**:

```yaml
# Calculated Field Validation Test
url: http://127.0.0.1:3201[/feature-route]
tags:
  - regression
  - [feature]
  - validation
  - calculated-fields

---
# Setup
- runFlow: ../../common/console-guard-enhanced.yaml

# Navigate to form with calculated fields
- launchApp
- extendedWaitUntil:
    visible: '[Feature Form Heading]'
    timeout: 5000

# Enter values in input fields
- tapOn:
    text: '[Input Field 1]'
- inputText: '[VALUE_1]'
- tapOn:
    text: '[Input Field 2]'
- inputText: '[VALUE_2]'

# Verify calculated field updates
- evalScript:
    label: Verify calculated field auto-updates
    script: |
      // Wait for calculation to complete
      await new Promise(resolve => setTimeout(resolve, 500));

      const calculatedField = document.querySelector('[data-testid="[calculated-field]"]');
      if (!calculatedField) {
        throw new Error('Calculated field not found');
      }

      const calculatedValue = calculatedField.value || calculatedField.textContent;

      // Perform expected calculation
      const input1 = parseFloat('[VALUE_1]');
      const input2 = parseFloat('[VALUE_2]');
      const expectedValue = input1 + input2;  // Or your formula

      const actualValue = parseFloat(calculatedValue);

      if (Math.abs(actualValue - expectedValue) > 0.01) {  // Allow small floating point error
        throw new Error(`Calculated field incorrect: expected ${expectedValue}, got ${actualValue}`);
      }

      console.log('Calculated field correct:', actualValue);

# Attempt to manually edit calculated field (should be read-only)
- tapOn:
    text: '[Calculated Field]'
- inputText: '999999'

- evalScript:
    label: Verify calculated field is read-only
    script: |
      const calculatedField = document.querySelector('[data-testid="[calculated-field]"]');
      const value = calculatedField.value || calculatedField.textContent;

      if (value === '999999') {
        throw new Error('Calculated field should be read-only but accepted manual input');
      }

      console.log('Calculated field is correctly read-only');

# Health check
- runFlow: ../../common/validate-health.yaml
```

---

## Test Coverage Checklist

### Input Validation Coverage

- [ ] All required fields validated
- [ ] Email format validation working
- [ ] Phone format validation working
- [ ] URL format validation working
- [ ] Date format validation working
- [ ] Numeric range validation (min/max)
- [ ] String length validation (min/max)
- [ ] Pattern validation (regex)
- [ ] Type validation (string, number, boolean, etc.)

### Cross-Field Validation Coverage

- [ ] Password and confirm password match
- [ ] Start date and end date relationship
- [ ] Minimum and maximum value relationship
- [ ] Dependent field validation
- [ ] Conditional required fields

### API Validation Coverage

- [ ] API request validation (400 Bad Request for invalid data)
- [ ] API response schema validation
- [ ] Required fields in API response
- [ ] Correct data types in API response
- [ ] Error messages properly formatted

### Database Validation Coverage

- [ ] NOT NULL constraints enforced
- [ ] UNIQUE constraints enforced
- [ ] CHECK constraints enforced
- [ ] FOREIGN KEY constraints enforced
- [ ] DEFAULT values applied correctly
- [ ] Referential integrity maintained
- [ ] CASCADE behaviors working correctly

### Special Data Type Validation

- [ ] Date/time validation working
- [ ] Leap year date handling
- [ ] Future/past date restrictions
- [ ] File upload type validation
- [ ] File upload size validation
- [ ] File name validation
- [ ] Image dimension validation (if applicable)

### Business Logic Validation

- [ ] State transition validation
- [ ] Calculated fields update correctly
- [ ] Calculated fields are read-only
- [ ] Business rules enforced
- [ ] Quantity/capacity constraints validated

### Error Handling

- [ ] Validation errors display clear messages
- [ ] Multiple validation errors shown simultaneously
- [ ] Error messages explain how to fix issues
- [ ] Errors cleared when valid input provided
- [ ] Form submission blocked when errors exist

### User Experience

- [ ] Real-time validation (on blur/change)
- [ ] Submit-time validation
- [ ] Validation error styling clearly visible
- [ ] Accessibility: errors announced to screen readers
- [ ] Validation doesn't block typing in progress

---

## Notes for Test Authors

### Frontend Validation

- **Client-side validation** provides immediate feedback to users
- Always implement **server-side validation** as well (never trust client-side only)
- Use `data-testid` attributes to locate error message elements reliably
- Test both field-level validation (on blur) and form-level validation (on submit)

### Backend Validation

- **Always validate on the backend** even if frontend validation exists
- Return proper HTTP status codes: 400 for validation errors, 409 for conflicts
- Provide detailed error messages that explain what's wrong and how to fix it
- Use consistent error response format across all API endpoints

### Database Validation

- Database constraints are the **final line of defense**
- Test that constraint violations return user-friendly error messages (not raw DB errors)
- Verify that constraint violations don't crash the application
- Test CASCADE behaviors carefully (data loss can occur)

### Test Data

- Use realistic test data that covers edge cases
- Test boundary values (min, max, min-1, max+1)
- Test special characters and Unicode in text fields
- Test very long strings near character limits
- Test empty strings, null values, undefined

### Performance

- Validation should be fast (< 100ms for field-level validation)
- Don't make unnecessary API calls for validation that can be done client-side
- Debounce expensive validation (like checking email uniqueness)
- Show loading states during async validation

### Accessibility

- Validation errors must be announced to screen readers
- Use `aria-invalid` attribute on invalid fields
- Use `aria-describedby` to associate error messages with fields
- Ensure error messages have sufficient color contrast
- Don't rely on color alone to indicate errors

### Common Pitfalls

- ❌ Trusting client-side validation alone
- ❌ Not testing the "happy path" (valid data should be accepted!)
- ❌ Forgetting to test that errors clear when fixed
- ❌ Not testing API validation separately from UI validation
- ❌ Using alert() for validation errors (use inline error messages)
- ❌ Not testing edge cases and boundary values
- ❌ Exposing database constraint error messages directly to users

---

## Related Documentation

- **[README.md](./README.md)** - Feature overview
- **[green-path.md](./green-path.md)** - Happy path scenarios (where validation PASSES)
- **[edge-cases.md](./edge-cases.md)** - Error scenarios (where validation FAILS)
- **[backend-integration.md](./backend-integration.md)** - API integration testing
- **[security.md](./security.md)** - Security validation (injection prevention, etc.)
- **[role-based.md](./role-based.md)** - Authorization validation
