# Role-Based Access Control: [FEATURE_NAME]

**Purpose**: Validate role-based access control (RBAC) for [FEATURE_NAME] across all user roles

---

## 📋 Instructions for Using This Template

This template is designed to be **portable across any project**. Replace all placeholders in `[BRACKETS]` with your project-specific values:

### Role Placeholders

- `[ROLE_1]` - Your project's primary user role (e.g., "Customer", "Student", "Employee")
- `[ROLE_2]` - Your project's secondary user role (e.g., "Manager", "Teacher", "Supervisor")
- `[ADMIN_ROLE]` - Your project's administrative role (e.g., "Admin", "Superuser", "Owner")
- `[PUBLIC_USER]` - Unauthenticated or public user role

### Other Placeholders

- `[FEATURE_NAME]` - Name of the feature being tested (e.g., "Dashboard", "Checkout", "Reports")
- `[/feature-route]` - URL route to the feature (e.g., "/dashboard", "/checkout")
- `[API_ENDPOINT]` - Backend API endpoint (e.g., "/api/v1/orders")

### Example Transformation

**Template Version**:

```markdown
| Role     | Can Access Page |
| -------- | --------------- |
| [ROLE_1] | ✅ / ❌         |
```

**Your Implementation** (E-commerce Project):

```markdown
| Role     | Can Access Page |
| -------- | --------------- |
| Customer | ✅              |
```

**Your Implementation** (Education Project):

```markdown
| Role    | Can Access Page |
| ------- | --------------- |
| Student | ✅              |
```

---

## Access Matrix

| Role          | Can Access Page | Can View Content | Can Edit/Submit | Redirect/Restrictions |
| ------------- | --------------- | ---------------- | --------------- | --------------------- |
| [ROLE_1]      | ✅ / ❌         | ✅ / ❌          | ✅ / ❌         | [Behavior]            |
| [ROLE_2]      | ✅ / ❌         | ✅ / ❌          | ✅ / ❌         | [Behavior]            |
| [ADMIN_ROLE]  | ✅ / ❌         | ✅ / ❌          | ✅ / ❌         | [Behavior]            |
| [PUBLIC_USER] | ✅ / ❌         | ✅ / ❌          | ✅ / ❌         | [Behavior]            |

## Test Scenarios

### Scenario 1: [ROLE_1] Access

**Given** a registered [ROLE_1] user
**When** navigates to [/feature-route]
**Then** [expected behavior]
**And** [additional assertions]

**Access Level**: [Full / Read-Only / Restricted / Denied]
**Features Available**: [List specific features accessible to [ROLE_1]]

### Scenario 2: [ROLE_2] Access

**Given** a registered [ROLE_2] user
**When** navigates to [/feature-route]
**Then** [expected behavior]
**And** [additional assertions]

**Access Level**: [Full / Read-Only / Restricted / Denied]
**Features Available**: [List specific features accessible to [ROLE_2]]

### Scenario 3: [ADMIN_ROLE] Access

**Given** a registered [ADMIN_ROLE] user
**When** navigates to [/feature-route]
**Then** [expected behavior]
**And** [additional assertions]

**Access Level**: [Full / Read-Only / Restricted / Denied]
**Features Available**: [List specific features accessible to [ADMIN_ROLE]]

### Scenario 4: [PUBLIC_USER]/Anonymous Access

**Given** an unauthenticated user
**When** navigates to [/feature-route]
**Then** [expected behavior]
**And** [additional assertions]

**Access Level**: [Public / Requires Auth]
**Redirect**: [Where unauthenticated users are redirected]

## Role-Specific Features

### [ROLE_1] Features

[List features only [ROLE_1] can access in this feature area]

- Feature 1: [Description]
- Feature 2: [Description]

### [ROLE_2] Features

[List features only [ROLE_2] can access in this feature area]

- Feature 1: [Description]
- Feature 2: [Description]

### [ADMIN_ROLE] Features

[List features only [ADMIN_ROLE] can access in this feature area]

- Feature 1: [Description]
- Feature 2: [Description]

## Access Restrictions

### What [ROLE_1] CANNOT Access

- [Restricted feature 1]
- [Restricted feature 2]

### What [ROLE_2] CANNOT Access

- [Restricted feature 1]
- [Restricted feature 2]

### What [ADMIN_ROLE] CANNOT Access

- [Restricted feature 1]
- [Restricted feature 2]

## Error Scenarios

### Scenario: [Role] Attempts Unauthorized Action

**Given** a signed-in [Role] user
**When** attempts to access [restricted feature/endpoint]
**Then** sees [error message / 403 Forbidden / redirect]
**And** [additional security behavior]

### Scenario: Invalid Role Assignment

**Given** a user with invalid or missing role
**When** attempts to sign in or access feature
**Then** [error handling behavior]
**And** [recommended user action]

## Backend Validation

### API Endpoint Security

- **Endpoint**: `[API_ENDPOINT]`
- **[ROLE_1] Access**: ✅ / ❌ [HTTP status code]
- **[ROLE_2] Access**: ✅ / ❌ [HTTP status code]
- **[ADMIN_ROLE] Access**: ✅ / ❌ [HTTP status code]
- **[PUBLIC_USER] Access**: ✅ / ❌ [HTTP status code]

### Data Scope Restrictions

- **[ROLE_1]**: Can only access their own data
- **[ROLE_2]**: Can access [specific data scope]
- **[ADMIN_ROLE]**: Can access [specific data scope]

## Test Coverage

- [ ] All role access scenarios tested
- [ ] Backend API authorization validated
- [ ] Error states properly handled
- [ ] Redirects work as expected
- [ ] Role-specific features verified
- [ ] Unauthorized access blocked
- [ ] Security headers validated
- [ ] Audit logging confirmed

## Reference

See: `docs/test_cases/role-matrix.md` for complete RBAC reference

---

## Related Documentation

- **[README.md](./README.md)** - Feature overview
- **[green-path.md](./green-path.md)** - Happy path scenarios
- **[edge-cases.md](./edge-cases.md)** - Error scenarios
- **[security.md](./security.md)** - Security testing
- **[backend-integration.md](./backend-integration.md)** - API integration
