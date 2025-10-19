# Quickstart: Testing & QA System

**Branch**: `003-specify-scripts-bash` | **Date**: January 2025

## Prerequisites

- Node.js 20+
- npm 10+
- Git
- Supabase CLI (for local database)
- Code editor (VS Code recommended)

## Environment Setup

### 1. Install Dependencies

```bash
# From repo root
npm install

# Install Playwright browsers (required for E2E tests)
npx playwright install --with-deps
```

### 2. Environment Variables

Create `.env.local` file in repo root:

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Test Database (optional - for isolated test environment)
TEST_SUPABASE_URL=your_test_supabase_url
TEST_SUPABASE_ANON_KEY=your_test_anon_key

# OpenAI (required for AI generation tests)
OPENAI_API_KEY=your_openai_key

# Instagram (required for publishing tests)
INSTAGRAM_APP_ID=your_instagram_app_id
INSTAGRAM_APP_SECRET=your_instagram_app_secret

# Cloudinary (required for image upload tests)
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name

# Application URL
NEXT_PUBLIC_APP_URL=http://localhost:3060
```

**Note**: Development server runs on port **3060** (not 3000).

### 3. Database Setup

```bash
# Start local Supabase (optional - for isolated testing)
npx supabase start

# Run migrations (if using local Supabase)
npx supabase db push

# Seed test data (optional)
npm run seed:test-data
```

## Running Tests

### Unit Tests (Jest + React Testing Library)

```bash
# Run all unit tests
npm test

# Run in watch mode (recommended for development)
npm run test:watch

# Run with coverage report
npm run test:coverage

# Run specific test file
npm test -- tests/unit/stores/useCanvasStore.test.ts

# Run tests matching pattern
npm test -- --testNamePattern="undo/redo"
```

**Current Baseline**: 73 passing tests across 4 suites

### E2E Tests (Playwright)

```bash
# Run all E2E tests (all browsers)
npm run test:e2e

# Run with visible browser (headed mode)
npm run test:e2e:headed

# Run in debug mode with Playwright Inspector
npm run test:e2e:debug

# Run specific browser
npm run test:e2e -- --project=chromium
npm run test:e2e -- --project=firefox
npm run test:e2e -- --project=webkit

# Run specific test file
npm run test:e2e tests/e2e/auth.spec.ts

# Run tests with specific tag
npm run test:e2e -- --grep "@smoke"
npm run test:e2e -- --grep "@critical"
npm run test:e2e -- --grep "@a11y"
npm run test:e2e -- --grep "@performance"
npm run test:e2e -- --grep "@mobile"

# Run mobile tests
npm run test:mobile

# Run accessibility tests
npm run test:accessibility

# Run performance tests
npm run test:performance
```

### Smoke Tests (Quick Verification)

```bash
# Run critical smoke tests (< 2 minutes)
npm run test:smoke

# Alias for smoke tests
npm run test:e2e -- --grep "@smoke"
```

**Smoke Tests Include**:
- User sign in
- Project creation
- Canvas editor load
- Template browsing
- Basic navigation

### Full Test Suite

```bash
# Run all tests (unit + E2E)
npm run test:all

# Generate comprehensive test report
npm run test:report
```

## Test Organization

### Test Categories (Tags)

Tests are organized by tags for flexible execution:

- `@smoke` - Critical functionality smoke tests (5-10 minutes)
- `@critical` - High-priority feature tests (10-20 minutes)
- `@a11y` - Accessibility compliance tests (WCAG 2.2 AA)
- `@performance` - Performance and Core Web Vitals tests
- `@mobile` - Mobile touch interaction tests
- `@security` - OWASP Top 10 security tests

**Examples**:
```typescript
// tests/e2e/auth.spec.ts
test('user can sign in @smoke @critical', async ({ page }) => {
  // Test implementation
})

test('account lockout after failed attempts @security', async ({ page }) => {
  // Test implementation
})
```

### Test Documentation

Comprehensive test documentation is located in `docs/test_cases/` with 140 test files covering 14 pages:

```
docs/test_cases/
├── landing/
├── auth/
├── dashboard/
├── editor/
├── projects/
├── templates/
├── settings/
├── analytics/
├── instagram-connect/
├── terms/
└── privacy/
    ├── README.md              # Test overview
    ├── green-path.md          # Happy path scenarios
    ├── edge-cases.md          # Error handling
    ├── navigation-map.md      # Entry/exit points
    ├── role-based.md          # RBAC tests
    ├── ui-validation.md       # Responsive + accessibility
    ├── backend-integration.md # API tests
    ├── performance.md         # Core Web Vitals
    ├── security.md            # OWASP Top 10
    └── data-validation.md     # Schema validation
```

**Implementation Requirement**: Code must align with behaviors documented in test files. Test documentation defines behavioral contracts.

## Development Workflow

### 1. Pre-Commit (Fast Feedback)

```bash
# Run before every commit
npm run type-check    # TypeScript validation
npm run lint          # ESLint checking
npm test              # Unit tests
```

### 2. Pull Request (Comprehensive Validation)

```bash
# Run before creating PR
npm run test:smoke    # Smoke tests
npm run test:critical # Critical E2E tests
npm run test:a11y     # Accessibility tests
```

### 3. Main Branch / Deployment (Full Validation)

```bash
# CI/CD runs full suite
npm run test:all      # All tests
npm run lighthouse    # Lighthouse CI audit
```

## Debugging Tests

### Playwright Debugging

```bash
# Run with Playwright Inspector
npm run test:e2e:debug

# Run specific test in debug mode
npm run test:e2e:debug -- tests/e2e/canvas.spec.ts:42

# View test traces after failure
npx playwright show-trace playwright-report/trace.zip
```

**Playwright Inspector Features**:
- Step through test execution
- Inspect page state at any point
- View network requests
- Edit selectors interactively
- Time travel debugging

### Jest Debugging

```bash
# Run Jest in debug mode
node --inspect-brk node_modules/.bin/jest --runInBand

# Then attach VS Code debugger or Chrome DevTools
```

**VS Code Launch Configuration**:
```json
{
  "type": "node",
  "request": "launch",
  "name": "Jest Debug",
  "program": "${workspaceFolder}/node_modules/.bin/jest",
  "args": ["--runInBand", "--no-cache"],
  "console": "integratedTerminal",
  "internalConsoleOptions": "neverOpen"
}
```

### Common Debugging Tips

1. **Use `page.pause()` in Playwright** - Opens inspector mid-test
2. **Add `--headed` flag** - Watch browser execute tests
3. **Use `test.only()`** - Run single test in isolation
4. **Check screenshots** - Automatically captured on failure in `test-results/`
5. **View traces** - Full timeline of test execution in `playwright-report/`

## Test Data Management

### Creating Test Users

```typescript
// tests/helpers/factories.ts
import { createTestUser, signInAs, cleanupTestData } from './factories'

test.beforeEach(async ({ page }) => {
  // Create test user with specific tier
  const user = await createTestUser('professional')

  // Sign in as test user
  await signInAs(page, user.email, 'TestPassword123!')
})

test.afterEach(async () => {
  // Clean up test data
  await cleanupTestData()
})
```

### Test Database Isolation

For truly isolated testing, use a separate Supabase project:

```bash
# Set test-specific environment variables
export TEST_SUPABASE_URL=your_test_instance_url
export TEST_SUPABASE_ANON_KEY=your_test_anon_key

# Run tests against test database
npm run test:e2e
```

## CI/CD Integration

### GitHub Actions Example

```yaml
# .github/workflows/test.yml
name: Tests
on: [push, pull_request]

jobs:
  unit-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run type-check
      - run: npm run lint
      - run: npm test -- --maxWorkers=4

  smoke-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npm run test:smoke
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report-smoke
          path: playwright-report/

  e2e-tests:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        shard: [1, 2, 3, 4]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npm run test:e2e -- --shard=${{ matrix.shard }}/4
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report-${{ matrix.shard }}
          path: playwright-report/
```

## Performance Benchmarks

### Expected Test Duration

| Test Suite | Duration | Coverage |
|------------|----------|----------|
| Unit Tests | 10-30s | Component logic, stores, utilities |
| Smoke Tests (@smoke) | 1-2 min | Critical user flows |
| Critical Tests (@critical) | 5-10 min | High-priority features |
| Accessibility (@a11y) | 3-5 min | WCAG 2.2 AA compliance |
| Performance (@performance) | 2-4 min | Core Web Vitals |
| Mobile (@mobile) | 3-5 min | Touch interactions |
| Security (@security) | 5-8 min | OWASP Top 10 |
| Full E2E Suite | 15-25 min | All E2E tests |
| Full Test Suite | 20-30 min | Unit + E2E |

**Note**: Times are approximate and depend on hardware. CI/CD uses parallel execution to reduce wall-clock time.

## Troubleshooting

### Common Issues

#### Port Already in Use

```bash
# Kill process on port 3060
lsof -ti:3060 | xargs kill -9

# Or use a different port
PORT=3061 npm run dev
```

#### Playwright Browser Install Fails

```bash
# Install system dependencies
npx playwright install-deps

# Install specific browser
npx playwright install chromium
```

#### Test Database Connection Issues

```bash
# Check Supabase connection
curl $NEXT_PUBLIC_SUPABASE_URL/rest/v1/

# Reset local Supabase
npx supabase db reset
```

#### Flaky Tests

1. Check for hard-coded waits (`page.waitForTimeout`) - use `waitForSelector` instead
2. Ensure test isolation with proper setup/teardown
3. Use `data-testid` attributes instead of brittle CSS selectors
4. Check for race conditions with network requests

#### Canvas Tests Failing

1. Ensure Fabric.js is loaded: `await page.waitForFunction(() => typeof fabric !== 'undefined')`
2. Check canvas is initialized: `await page.waitForSelector('canvas')`
3. Verify touch events work on mobile: Use Playwright's `touchscreen` API

## Performance Monitoring

### Core Web Vitals Targets

| Metric | Target | Measurement |
|--------|--------|-------------|
| LCP (Largest Contentful Paint) | < 2.5s | Time to render largest content |
| FID (First Input Delay) | < 100ms | Time to process first interaction |
| CLS (Cumulative Layout Shift) | < 0.1 | Visual stability score |
| TTFB (Time to First Byte) | < 400ms | Server response time |
| INP (Interaction to Next Paint) | < 200ms | Input responsiveness |

**Running Performance Tests**:
```bash
# Run performance tests
npm run test:performance

# Run Lighthouse CI audit
npm run lighthouse
```

## Test Coverage Targets

| Category | Target | Current Baseline |
|----------|--------|------------------|
| Overall Coverage | >80% | TBD |
| Critical Paths | >95% | TBD |
| Unit Test Coverage | >90% | TBD |
| E2E Test Coverage | 100% user stories | 73 tests |

**Generate Coverage Report**:
```bash
npm run test:coverage

# View coverage report
open coverage/lcov-report/index.html
```

## Next Steps

1. **Implement Test Infrastructure** - Set up test database, CI/CD pipelines, reporting
2. **Write Test Cases** - Implement tests based on `docs/test_cases/` documentation
3. **Integrate with Monitoring** - Set up test result tracking via API contracts
4. **Automate Test Runs** - Configure GitHub Actions for automated testing

## Resources

- **Playwright Docs**: https://playwright.dev/docs/intro
- **Jest Docs**: https://jestjs.io/docs/getting-started
- **React Testing Library**: https://testing-library.com/docs/react-testing-library/intro
- **Accessibility Testing**: https://www.deque.com/axe/
- **Performance Testing**: https://web.dev/vitals/
- **Security Testing**: https://owasp.org/www-project-web-security-testing-guide/

## Support

For questions or issues with testing infrastructure:
- **Slack**: #engineering-testing
- **Email**: engineering@bloomly.io
- **Documentation**: `docs/test_cases/`
