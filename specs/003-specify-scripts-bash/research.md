# Research: Comprehensive Testing & QA System

**Branch**: `003-specify-scripts-bash` | **Date**: January 2025

## Overview

This document consolidates research findings for implementing comprehensive testing across the Bloomly.io platform. All technical unknowns from the Technical Context have been resolved, and this research documents best practices, architectural decisions, and integration patterns for the testing infrastructure.

## Technical Decisions

### 1. Testing Framework Selection

**Decision**: Jest + React Testing Library (unit/integration), Playwright (E2E)

**Rationale**:
- Jest is the de facto standard for Next.js/React projects with excellent TypeScript support
- React Testing Library enforces testing user behavior rather than implementation details
- Playwright provides cross-browser, cross-platform E2E testing with mobile device emulation
- All frameworks already integrated in the codebase (73 passing tests baseline)

**Alternatives Considered**:
- **Vitest + Testing Library**: Faster than Jest but requires migration of existing test suite
- **Cypress**: Popular E2E framework but Playwright offers better mobile testing and multi-browser support
- **TestCafe**: Less ecosystem support than Playwright, no native Fabric.js canvas testing

**References**:
- Next.js Testing Docs: https://nextjs.org/docs/testing
- Playwright Best Practices: https://playwright.dev/docs/best-practices
- React Testing Library Principles: https://testing-library.com/docs/guiding-principles/

### 2. Test Organization Strategy

**Decision**: Test categories with tag-based execution (@smoke, @critical, @a11y, @performance, @mobile)

**Rationale**:
- Enables selective test execution for CI/CD pipelines (run @smoke on every commit, @critical on PRs, all on deployment)
- Aligns with existing test structure in `docs/test_cases/` which defines 9 categories per page
- Supports parallel test execution and independent test runs
- Playwright natively supports tag-based filtering with `--grep` flag

**Alternatives Considered**:
- **Directory-based organization only**: Less flexible for CI/CD pipelines, harder to run cross-cutting concerns like accessibility
- **Custom test runner**: Unnecessary complexity, Playwright tagging is sufficient
- **Separate test suites per category**: Would require managing multiple test configurations

**Implementation Pattern**:
```typescript
// tests/e2e/auth.spec.ts
test('user can sign in @smoke @critical', async ({ page }) => {
  // Critical authentication flow
})

test('rate limiting prevents brute force @security', async ({ page }) => {
  // Security-specific test
})
```

**References**:
- Playwright Test Annotations: https://playwright.dev/docs/test-annotations
- Test Organization Patterns: https://martinfowler.com/articles/practical-test-pyramid.html

### 3. Canvas Testing Approach

**Decision**: Fabric.js canvas testing via Playwright's visual comparison + programmatic validation

**Rationale**:
- Fabric.js operates on HTML5 Canvas element requiring browser rendering for accurate testing
- Playwright's screenshot comparison validates visual output (regression testing)
- Direct Fabric.js object inspection via `page.evaluate()` validates programmatic state
- Combination approach ensures both visual correctness and data integrity

**Alternatives Considered**:
- **Unit testing Fabric.js only**: Misses rendering issues, doesn't validate mobile gestures
- **Visual testing only**: Can't validate internal state (undo/redo history, object pooling)
- **Headless canvas emulation**: Unreliable for touch gesture testing

**Implementation Pattern**:
```typescript
// Validate canvas state programmatically
const objectCount = await page.evaluate(() => {
  const canvas = window.fabricCanvas
  return canvas.getObjects().length
})

// Validate visual output
await expect(page.locator('canvas')).toHaveScreenshot('canvas-state.png')

// Validate mobile gestures
await page.touchscreen.tap(100, 100)
await page.locator('canvas').pinch({ scale: 1.5 })
```

**References**:
- Fabric.js Testing Guide: http://fabricjs.com/test-svg-export
- Playwright Visual Comparisons: https://playwright.dev/docs/test-snapshots
- Canvas Testing Strategies: https://github.com/fabricjs/fabric.js/wiki/Testing-strategy

### 4. Performance Testing Strategy

**Decision**: Core Web Vitals monitoring via Playwright Performance API + Lighthouse CI

**Rationale**:
- Core Web Vitals (LCP, FID, CLS) are Google ranking factors and user experience indicators
- Playwright exposes browser performance metrics via `page.metrics()` and PerformanceObserver
- Lighthouse CI provides automated performance auditing in CI/CD pipelines
- Aligns with existing performance targets in spec (LCP <2.5s, FID <100ms, CLS <0.1)

**Alternatives Considered**:
- **WebPageTest**: Excellent tool but requires external service, harder to integrate in CI/CD
- **Manual performance testing only**: Not scalable, prone to regression
- **Custom performance framework**: Unnecessary, Playwright + Lighthouse cover all needs

**Implementation Pattern**:
```typescript
// Core Web Vitals measurement
test('landing page meets Core Web Vitals @performance', async ({ page }) => {
  await page.goto('http://localhost:3060')

  const metrics = await page.evaluate(() => {
    return new Promise(resolve => {
      new PerformanceObserver(list => {
        const entries = list.getEntries()
        resolve({
          lcp: entries.find(e => e.entryType === 'largest-contentful-paint'),
          fid: entries.find(e => e.entryType === 'first-input'),
          cls: entries.reduce((sum, e) => sum + (e.value || 0), 0)
        })
      }).observe({ entryTypes: ['largest-contentful-paint', 'first-input', 'layout-shift'] })
    })
  })

  expect(metrics.lcp.renderTime).toBeLessThan(2500)
})
```

**References**:
- Web Vitals Documentation: https://web.dev/vitals/
- Playwright Performance API: https://playwright.dev/docs/api/class-page#page-metrics
- Lighthouse CI: https://github.com/GoogleChrome/lighthouse-ci

### 5. Accessibility Testing Approach

**Decision**: Automated WCAG 2.2 AA testing via axe-core + manual keyboard navigation tests

**Rationale**:
- axe-core is the industry standard for automated accessibility testing (used by Deque, Microsoft, Google)
- Playwright integrates with axe-core via `@axe-core/playwright` package
- Automated tests catch 30-40% of accessibility issues; manual keyboard/screen reader tests catch the rest
- WCAG 2.2 Level AA is mandatory per spec requirements

**Alternatives Considered**:
- **Manual testing only**: Not scalable, misses common issues, prone to human error
- **Pa11y or Lighthouse accessibility**: Less comprehensive than axe-core
- **WAVE**: Excellent tool but requires visual inspection, harder to automate

**Implementation Pattern**:
```typescript
import { injectAxe, checkA11y } from 'axe-playwright'

test('sign-up form meets WCAG 2.2 AA @a11y', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup')
  await injectAxe(page)
  await checkA11y(page, null, {
    axeOptions: { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag22aa'] } }
  })
})

test('keyboard navigation works @a11y', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signup')

  // Tab through form
  await page.keyboard.press('Tab')
  await expect(page.locator('#email-input')).toBeFocused()

  await page.keyboard.press('Tab')
  await expect(page.locator('#password-input')).toBeFocused()
})
```

**References**:
- axe-core Documentation: https://github.com/dequelabs/axe-core
- WCAG 2.2 Guidelines: https://www.w3.org/WAI/WCAG22/quickref/
- axe-playwright Integration: https://github.com/abhinaba-ghosh/axe-playwright

### 6. Security Testing Integration

**Decision**: OWASP Top 10 automated tests + manual penetration testing scenarios

**Rationale**:
- Spec requires OWASP Top 10 2021 compliance
- Automated tests validate XSS prevention, CSRF tokens, SQL injection protection, security headers
- Playwright can intercept network requests to validate security headers and test API endpoints
- Manual scenarios test complex attack vectors (session hijacking, privilege escalation)

**Alternatives Considered**:
- **OWASP ZAP**: Excellent tool but requires separate infrastructure, harder to integrate in test suite
- **Burp Suite**: Professional tool but expensive, overkill for CI/CD integration
- **Security-focused test framework**: Unnecessary, Playwright network interception sufficient

**Implementation Pattern**:
```typescript
test('XSS prevention - HTML escaped @security', async ({ page }) => {
  await page.route('**/api/privacy', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        content: { sections: [{ title: '<script>alert("xss")</script>' }] }
      })
    })
  })

  await page.goto('http://localhost:3060/privacy')
  const content = await page.locator('[data-testid="privacy-content"]').innerHTML()

  expect(content).not.toContain('<script>')
  expect(content).toContain('&lt;script&gt;')
})

test('security headers present @security', async ({ page }) => {
  const response = await page.goto('http://localhost:3060')
  const headers = response.headers()

  expect(headers['content-security-policy']).toContain("default-src 'self'")
  expect(headers['x-frame-options']).toBe('DENY')
  expect(headers['strict-transport-security']).toContain('max-age=31536000')
})
```

**References**:
- OWASP Top 10 2021: https://owasp.org/Top10/
- Playwright Network Interception: https://playwright.dev/docs/network
- Security Testing Guide: https://owasp.org/www-project-web-security-testing-guide/

### 7. Test Data Management

**Decision**: Supabase seed data + test user factory pattern + cleanup hooks

**Rationale**:
- Supabase provides migration and seed scripts for consistent test database state
- Factory pattern generates test data on-demand with realistic variations
- Playwright's `beforeEach` and `afterEach` hooks ensure test isolation
- Row Level Security (RLS) policies require authenticated test users

**Alternatives Considered**:
- **Shared test database**: Causes test interdependencies, flaky tests
- **Mock all API calls**: Doesn't validate real database behavior
- **Manual test data setup**: Not scalable, inconsistent across tests

**Implementation Pattern**:
```typescript
// tests/helpers/factories.ts
export async function createTestUser(tier: 'free' | 'professional' | 'enterprise') {
  const { data, error } = await supabase.auth.signUp({
    email: `test-${Date.now()}@example.com`,
    password: 'TestPassword123!'
  })

  // Set subscription tier
  await supabase.from('users').update({ subscription_tier: tier })

  return data.user
}

// tests/e2e/projects.spec.ts
test.beforeEach(async ({ page }) => {
  const user = await createTestUser('professional')
  await signInAs(page, user.email, 'TestPassword123!')
})

test.afterEach(async () => {
  await cleanupTestData()
})
```

**References**:
- Supabase Testing Guide: https://supabase.com/docs/guides/testing
- Test Data Builders: https://www.arhohuttunen.com/test-data-builders/
- Playwright Test Isolation: https://playwright.dev/docs/test-isolation

### 8. CI/CD Integration Strategy

**Decision**: GitHub Actions with parallel test execution + caching

**Rationale**:
- GitHub Actions natively supports matrix builds for parallel test execution
- Playwright provides sharding support for distributing E2E tests across workers
- Jest supports `--maxWorkers` for parallel unit test execution
- Test results can be published as GitHub artifacts and PR comments

**Alternatives Considered**:
- **Jenkins**: More powerful but requires self-hosting, overkill for Next.js project
- **CircleCI**: Good but GitHub Actions offers tighter integration with GitHub repos
- **GitLab CI**: Would require platform migration

**Implementation Pattern**:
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
      - run: npm ci
      - run: npm run test:unit -- --maxWorkers=4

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

**References**:
- GitHub Actions Documentation: https://docs.github.com/en/actions
- Playwright Sharding: https://playwright.dev/docs/test-sharding
- Jest Parallel Execution: https://jestjs.io/docs/cli#--maxworkersnumstring

## Best Practices Summary

### Testing Pyramid
- **70% Unit Tests**: Fast, isolated tests for components, stores, utilities
- **20% Integration Tests**: API endpoints, database interactions, component integration
- **10% E2E Tests**: Critical user journeys, cross-page workflows

### Test Execution Strategy
- **Pre-commit**: Unit tests + lint
- **PR**: Unit + @smoke + @critical E2E tests
- **Main branch**: Full test suite including @a11y, @performance, @security
- **Pre-deployment**: Full test suite + Lighthouse CI audit

### Flaky Test Prevention
- Use `data-testid` attributes instead of brittle CSS selectors
- Avoid hard-coded waits (`page.waitForTimeout`), use `waitForSelector`
- Ensure test isolation with proper setup/teardown
- Use Playwright's auto-waiting mechanisms
- Retry flaky tests automatically (Playwright default: 2 retries on failure)

### Performance Optimization
- Run unit tests in parallel with Jest's `--maxWorkers`
- Shard E2E tests across CI workers
- Cache node_modules and Playwright browsers
- Use Playwright's trace viewer for debugging failures
- Run @smoke tests on every commit, full suite on main/deployment

## Open Questions

None - all technical decisions resolved.

## Next Steps

1. **Phase 1**: Generate data-model.md for test entities
2. **Phase 1**: Generate API contracts for test endpoints
3. **Phase 1**: Generate quickstart.md for running tests
4. **Phase 1**: Update agent context with testing technologies
5. **Phase 2**: Generate tasks.md with implementation breakdown (via `/speckit.tasks`)
