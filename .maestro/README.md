# Maestro Authentication Tests

Comprehensive test suite for cookie-based authentication using @supabase/ssr.

## Test Files

### 1. **auth-cookie-migration.yaml** (Primary Test)
Tests the @supabase/ssr migration and cookie-based authentication implementation.

**Coverage:**
- Initial unauthenticated state
- Protected route access without authentication (should redirect)
- Sign-in flow with demo user
- Dashboard data loading verification
- Session persistence across page reloads
- Session persistence across navigation
- Sign-out and cookie cleanup
- Re-authentication flow
- Invalid credentials handling
- Empty form validation

**Run Command:**
```bash
maestro test .maestro/auth-cookie-migration.yaml
```

---

### 2. **api-database-column-fixes.yaml**
Tests database column naming corrections (user_id, updated_at) and API route functionality.

**Coverage:**
- `/api/dashboard-stats` returns 200
- `/api/usage-stats` returns 200
- `/api/projects` returns 200 with correct `user_id` column
- Projects ordered by `updated_at` DESC
- Create project (INSERT with `user_id`)
- Update project (UPDATE with `user_id`)
- Delete project (DELETE with `user_id`)
- No database column errors

**Run Command:**
```bash
maestro test .maestro/api-database-column-fixes.yaml
```

---

### 3. **session-management.yaml**
Tests session persistence, cookie behavior, and multi-page navigation.

**Coverage:**
- Session persists across page reloads
- Session persists across navigation
- Session available in all protected routes
- Public routes accessible while authenticated
- Sign-out clears session properly
- Protected routes redirect after sign-out
- Back button navigation maintains session
- Remember me functionality
- Multiple rapid page loads

**Run Command:**
```bash
maestro test .maestro/session-management.yaml
```

---

### 4. **auth-edge-cases.yaml**
Tests edge cases, validation, and security scenarios.

**Coverage:**
- Email validation (invalid formats)
- Password requirements (minimum length)
- SQL injection attempts (safely rejected)
- XSS attempts (safely rejected)
- Extremely long input handling
- Special characters in passwords
- Case sensitivity in email
- Whitespace trimming
- Empty form submission
- Rapid repeated sign-in attempts
- Non-existent user error handling
- Correct email with wrong password
- Double-click sign-in button
- Navigation during sign-in
- Forgot password link
- Sign-up link
- Back to home link

**Run Command:**
```bash
maestro test .maestro/auth-edge-cases.yaml
```

---

### 5. **auth-e2e-comprehensive.yaml** (Full Journey)
Comprehensive end-to-end test covering the complete user journey.

**Coverage:**
- Full authentication flow (sign-in to sign-out)
- Dashboard data loading (all API calls succeed)
- Quick actions navigation
- Protected route navigation
- Session persistence verification
- User profile and settings
- Project CRUD operations
- Template usage
- Analytics access (tier-based)
- Post-sign-out verification
- Re-authentication flow

**Run Command:**
```bash
maestro test .maestro/auth-e2e-comprehensive.yaml
```

---

## Prerequisites

1. **Maestro CLI installed:**
   ```bash
   curl -Ls "https://get.maestro.mobile.dev" | bash
   ```

2. **Development server running:**
   ```bash
   npm run dev:frontend  # http://localhost:3060
   ```

3. **Demo user credentials:**
   - Email: `demo@bloomly.io`
   - Password: `Demo2025!`

4. **Supabase configured:**
   - `.env.local` with valid Supabase credentials
   - Database schema with `projects` table
   - Columns: `user_id`, `updated_at` (snake_case)

---

## Running Tests

### Run All Authentication Tests
```bash
maestro test .maestro/auth-*.yaml
```

### Run Single Test File
```bash
maestro test .maestro/auth-cookie-migration.yaml
```

### Run in Watch Mode (Auto-reload)
```bash
maestro test --watch .maestro/auth-cookie-migration.yaml
```

### Run with Device Selection
```bash
maestro test --device "iPhone 14" .maestro/auth-cookie-migration.yaml
```

### Generate Test Report
```bash
maestro test --format junit --output test-results.xml .maestro/auth-*.yaml
```

---

## Test Coverage Summary

| Test Category | Test File | Test Cases |
|---------------|-----------|------------|
| Cookie Auth Migration | `auth-cookie-migration.yaml` | 14 tests |
| Database Column Fixes | `api-database-column-fixes.yaml` | 12 tests |
| Session Management | `session-management.yaml` | 14 tests |
| Edge Cases & Security | `auth-edge-cases.yaml` | 18 tests |
| End-to-End Journey | `auth-e2e-comprehensive.yaml` | 13 phases |
| **Total** | **5 files** | **71+ test cases** |

---

## What Was Fixed (Background)

### @supabase/ssr Migration
- **Before:** localStorage-based authentication
- **After:** Cookie-based authentication using `createBrowserClient` from `@supabase/ssr`
- **Impact:** Server-side session validation, better security, SSR support

### Database Column Fixes
- **Issue:** API routes used camelCase (`userId`, `updatedAt`) but database uses snake_case
- **Fix:** Updated all API routes to use `user_id` and `updated_at`
- **Affected Files:**
  - `/src/app/api/projects/route.ts`
  - `/src/app/api/projects/[id]/route.ts`

### API Routes Fixed
- `/api/projects` - GET (list projects)
- `/api/projects` - POST (create project)
- `/api/projects/[id]` - GET (get single project)
- `/api/projects/[id]` - PUT (update project)
- `/api/projects/[id]` - DELETE (delete project)

All now return **200 OK** instead of **500 Internal Server Error**.

---

## Troubleshooting

### Test Fails: "Sign In" not visible
**Cause:** App not launched or dev server not running.
**Fix:** Ensure `npm run dev:frontend` is running on port 3060.

### Test Fails: "Dashboard" not visible after sign-in
**Cause:** Invalid credentials or authentication issue.
**Fix:**
1. Verify demo user exists in Supabase
2. Check browser console for errors
3. Verify Supabase environment variables

### Test Fails: "Failed to fetch projects"
**Cause:** Database column naming mismatch.
**Fix:** Verify API routes use `user_id` and `updated_at` (not `userId`, `updatedAt`).

### Test Fails: "column projects.userId does not exist"
**Cause:** API route still using camelCase column names.
**Fix:** Check `/src/app/api/projects/route.ts` and `[id]/route.ts` for correct column names.

---

## CI/CD Integration

### GitHub Actions Example
```yaml
name: Maestro Tests

on: [push, pull_request]

jobs:
  maestro:
    runs-on: macos-latest
    steps:
      - uses: actions/checkout@v3

      - name: Install dependencies
        run: npm install

      - name: Start dev server
        run: npm run dev:frontend &

      - name: Wait for server
        run: npx wait-on http://localhost:3060

      - name: Install Maestro
        run: curl -Ls "https://get.maestro.mobile.dev" | bash

      - name: Run Maestro tests
        run: maestro test .maestro/auth-*.yaml
```

---

## Best Practices

1. **Run tests locally before committing**
   ```bash
   maestro test .maestro/auth-cookie-migration.yaml
   ```

2. **Use specific test files during development**
   - Debugging auth flow? → `auth-cookie-migration.yaml`
   - Debugging API routes? → `api-database-column-fixes.yaml`
   - Full regression? → `auth-e2e-comprehensive.yaml`

3. **Update tests when authentication changes**
   - New auth provider? Add tests to `auth-edge-cases.yaml`
   - New protected route? Add to `session-management.yaml`
   - New API endpoint? Add to `api-database-column-fixes.yaml`

4. **Keep credentials in environment variables (future)**
   - Use Maestro environment variables for sensitive data
   - Don't hardcode credentials in test files

---

## Related Documentation

- [Maestro Documentation](https://maestro.mobile.dev/)
- [Supabase SSR Guide](https://supabase.com/docs/guides/auth/server-side-rendering)
- [Project Testing Strategy](../docs/testing-strategy.md)
- [Authentication Architecture](../docs/authentication.md)

---

## Templates Page Test Suite

### Test Files

**9 comprehensive test suites** for `/templates` page covering all test categories:

1. **templates-green-path.yaml** - Happy path scenarios (12 core workflows)
2. **templates-edge-cases.yaml** - Error handling, boundary conditions, failure recovery (14 tests)
3. **templates-navigation.yaml** - Entry/exit points, routing (all navigation paths)
4. **templates-rbac.yaml** - Authentication, authorization, tier permissions (5 scenarios)
5. **templates-ui-validation.yaml** - Responsive design, accessibility, WCAG 2.2 AA (8 validations)
6. **templates-backend-integration.yaml** - API endpoints, data flow, database operations (7 tests)
7. **templates-performance.yaml** - Core Web Vitals, load times, optimization (8 benchmarks)
8. **templates-security.yaml** - OWASP Top 10, XSS prevention, CSRF protection (8 checks)
9. **templates-data-validation.yaml** - Schema validation, formats, sanitization (8 validations)

**Run All Templates Tests:**
```bash
maestro test .maestro/templates-*.yaml
```

**Run Specific Category:**
```bash
maestro test .maestro/templates-green-path.yaml
maestro test .maestro/templates-rbac.yaml
maestro test .maestro/templates-performance.yaml
```

**Coverage:**
- ✅ Browse and filter templates by category
- ✅ Search templates by keyword
- ✅ Sort templates (Popular, Newest)
- ✅ Preview template in modal
- ✅ Use template (create project from template)
- ✅ Featured templates filter
- ✅ Infinite scroll pagination
- ✅ Like template functionality
- ✅ Tier-based access control (Free vs Professional templates)
- ✅ Authentication and session management
- ✅ API integration and error handling
- ✅ Performance and Core Web Vitals
- ✅ Security (XSS, CSRF, SQL injection prevention)
- ✅ Accessibility (WCAG 2.2 Level AA)

---

## Maintenance

### When to Update Tests

1. **Authentication flow changes** → Update all `auth-*.yaml` files
2. **New API routes added** → Update `api-database-column-fixes.yaml` and `templates-backend-integration.yaml`
3. **New protected routes** → Update `session-management.yaml`
4. **UI/UX changes** → Update element selectors (tapOn, assertVisible)
5. **Credential changes** → Update demo user credentials
6. **Templates page changes** → Update relevant `templates-*.yaml` files

### Version History

- **v1.1.0** (2025-10-17) - Added Templates page test suite
  - 9 test files covering all test categories
  - 70+ test scenarios for /templates page
  - Green path, edge cases, navigation, RBAC, UI, backend, performance, security, data validation

- **v1.0.0** (2025-10-17) - Initial test suite for @supabase/ssr migration
  - 5 test files covering 71+ test cases
  - Cookie-based authentication
  - Database column fixes
  - Session management
  - Edge cases and security
  - End-to-end journey
