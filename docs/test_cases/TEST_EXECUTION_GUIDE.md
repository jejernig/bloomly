# Test Execution Guide

**Project:** Bloomly.io  
**Document Version:** 2.1  
**Last Updated:** January 2025  

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Running Unit Tests](#running-unit-tests)
4. [Running E2E Tests](#running-e2e-tests)
5. [Running Tests by Tag](#running-tests-by-tag)
6. [Running Tests by Page](#running-tests-by-page)
7. [Debugging Tests](#debugging-tests)
8. [CI/CD Integration](#cicd-integration)
9. [Test Reports](#test-reports)
10. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

```bash
# Node.js 18+ (LTS recommended)
node --version  # v18.x.x or higher

# npm 9+
npm --version   # 9.x.x or higher

# Git
git --version   # 2.x.x or higher
```

### Install Dependencies

```bash
# Clone repository
git clone https://github.com/bloomly/bloomly-io.git
cd bloomly-io

# Install dependencies
npm install

# Install Playwright browsers
npx playwright install --with-deps
```

---

## Environment Setup

### 1. Create Environment Files

```bash
# Development environment
cp .env.example .env.local
```

### 2. Configure Environment Variables

Edit `.env.local`:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# OpenAI
OPENAI_API_KEY=sk-your-openai-api-key

# Instagram
INSTAGRAM_APP_ID=your-instagram-app-id
INSTAGRAM_APP_SECRET=your-instagram-app-secret

# Stripe
STRIPE_SECRET_KEY=sk_test_your-stripe-secret-key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your-stripe-publishable-key

# Cloudinary
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3060
NODE_ENV=development
```

### 3. Start Development Server

```bash
npm run dev
```

**Verify:** Open http://localhost:3060 in browser

---

## Running Unit Tests

### Run All Unit Tests

```bash
npm test
```

**Output Example:**
```
PASS  src/components/Button.test.tsx
PASS  src/lib/utils.test.ts
PASS  src/stores/useAuthStore.test.ts

Test Suites: 25 passed, 25 total
Tests:       73 passed, 73 total
Snapshots:   0 total
Time:        12.345 s
```

---

### Run in Watch Mode

```bash
npm run test:watch
```

**Use Cases:**
- Active development
- Test-driven development (TDD)
- Debugging specific tests

**Interactive Commands:**
- Press `a` to run all tests
- Press `f` to run only failed tests
- Press `p` to filter by filename
- Press `t` to filter by test name
- Press `q` to quit watch mode

---

### Run with Coverage

```bash
npm run test:coverage
```

**Output Example:**
```
-----------------|---------|----------|---------|---------|-------------------
File             | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-----------------|---------|----------|---------|---------|-------------------
All files        |   82.45 |    78.92 |   85.33 |   82.15 |                   
 components      |   88.12 |    82.45 |   90.23 |   87.89 |                   
  Button.tsx     |   95.00 |    90.00 |  100.00 |   94.74 | 42-45             
  Input.tsx      |   87.50 |    75.00 |   85.71 |   87.23 | 28-30,55          
 lib             |   75.67 |    71.34 |   78.92 |   75.45 |                   
  api.ts         |   82.00 |    76.00 |   85.00 |   81.95 | 45-52,78-82       
  utils.ts       |   90.00 |    85.00 |   92.00 |   89.89 | 12-15             
 stores          |   78.34 |    74.12 |   80.56 |   78.12 |                   
  useAuthStore.ts|   85.00 |    80.00 |   88.00 |   84.78 | 112-118,145       
-----------------|---------|----------|---------|---------|-------------------
```

**View HTML Report:**
```bash
open coverage/lcov-report/index.html
```

---

### Run Specific Test File

```bash
npm test -- src/components/Button.test.tsx
```

---

### Run Specific Test Suite

```bash
npm test -- --testNamePattern="Button component"
```

---

### Run Tests in CI Mode (No Watch)

```bash
npm test -- --ci --coverage --maxWorkers=2
```

---

## Running E2E Tests

### Run All E2E Tests

```bash
npm run test:e2e
```

**Browsers Tested:**
- Chromium (Chrome, Edge)
- Firefox
- WebKit (Safari)

**Duration:** ~30 minutes for full suite

---

### Run E2E Tests with Visible Browser

```bash
npm run test:e2e:headed
```

**Use Cases:**
- Visual debugging
- Verifying UI changes
- Recording test execution

---

### Run E2E Tests in Debug Mode

```bash
npm run test:e2e:debug
```

**Features:**
- Playwright Inspector opens
- Step through tests line-by-line
- Inspect elements
- View console logs
- Network activity

**Playwright Inspector Commands:**
- **Step Over (F10):** Execute next line
- **Step Into (F11):** Step into function
- **Step Out (Shift+F11):** Step out of function
- **Continue (F8):** Run until next breakpoint
- **Pick Locator:** Select element on page

---

### Run E2E Tests on Specific Browser

```bash
# Chromium only
npx playwright test --project=chromium

# Firefox only
npx playwright test --project=firefox

# WebKit only
npx playwright test --project=webkit

# Mobile devices
npx playwright test --project="Mobile Chrome"
npx playwright test --project="Mobile Safari"
```

---

### Run E2E Tests in Parallel

```bash
# Use all CPU cores (default)
npx playwright test

# Limit to 4 workers
npx playwright test --workers=4

# Serial execution (no parallelization)
npx playwright test --workers=1
```

---

## Running Tests by Tag

### Smoke Tests (@smoke)

```bash
npm run test:e2e -- --grep "@smoke"
```

**Duration:** ~5 minutes  
**Use Case:** Quick validation before deployment  

**Covered:**
- Sign in/sign up
- Create project
- Edit canvas
- Publish to Instagram

---

### Critical Tests (@critical)

```bash
npm run test:e2e -- --grep "@critical"
```

**Duration:** ~15 minutes  
**Use Case:** High-priority features before deployment  

**Covered:**
- Payment processing
- AI generation
- Instagram publishing
- Subscription management

---

### Accessibility Tests (@a11y)

```bash
npm run test:e2e -- --grep "@a11y"
```

**Duration:** ~20 minutes  
**Use Case:** WCAG 2.2 AA compliance validation  

**Covered:**
- Color contrast
- Keyboard navigation
- Screen reader support
- Touch target sizes
- Focus indicators

---

### Mobile Tests (@mobile)

```bash
npm run test:e2e -- --grep "@mobile"
```

**Duration:** ~25 minutes  
**Use Case:** Mobile-specific interactions and responsive design  

**Covered:**
- Touch gestures (pinch, swipe, long press)
- Responsive layout
- Mobile navigation
- Touch target precision

---

### Performance Tests (@performance)

```bash
npm run test:e2e -- --grep "@performance"
```

**Duration:** ~20 minutes  
**Use Case:** Core Web Vitals and optimization validation  

**Covered:**
- LCP, FID, CLS metrics
- Bundle sizes
- Canvas rendering performance
- API response times

---

### Security Tests (@security)

```bash
npm run test:e2e -- --grep "@security"
```

**Duration:** ~30 minutes  
**Use Case:** OWASP Top 10 vulnerability prevention  

**Covered:**
- XSS prevention
- CSRF protection
- SQL injection prevention
- Authentication bypasses
- Authorization violations

---

### Regression Tests (@regression)

```bash
npm run test:e2e -- --grep "@regression"
```

**Duration:** ~30 minutes  
**Use Case:** Prevent reintroduction of fixed bugs  

**Covered:**
- Past bug scenarios
- Edge cases from production incidents
- Breaking changes from dependency updates

---

### Combined Tags

```bash
# Smoke tests + critical tests
npm run test:e2e -- --grep "@smoke|@critical"

# Mobile + accessibility
npm run test:e2e -- --grep "@mobile|@a11y"

# Performance + security
npm run test:e2e -- --grep "@performance|@security"
```

---

### Exclude Tags

```bash
# Run all tests except performance tests
npm run test:e2e -- --grep-invert "@performance"

# Run all tests except mobile tests
npm run test:e2e -- --grep-invert "@mobile"
```

---

## Running Tests by Page

### Landing Page

```bash
npm run test:e2e tests/e2e/landing.spec.ts
```

---

### Authentication Pages

```bash
# Sign In
npm run test:e2e tests/e2e/signin.spec.ts

# Sign Up
npm run test:e2e tests/e2e/signup.spec.ts

# Forgot Password
npm run test:e2e tests/e2e/forgot-password.spec.ts

# Reset Password
npm run test:e2e tests/e2e/reset-password.spec.ts
```

---

### Core Pages

```bash
# Dashboard
npm run test:e2e tests/e2e/dashboard.spec.ts

# Projects
npm run test:e2e tests/e2e/projects.spec.ts

# Templates
npm run test:e2e tests/e2e/templates.spec.ts

# Editor
npm run test:e2e tests/e2e/editor.spec.ts
```

---

### Advanced Pages

```bash
# Instagram Connect
npm run test:e2e tests/e2e/instagram-connect.spec.ts

# Settings
npm run test:e2e tests/e2e/settings.spec.ts

# Analytics
npm run test:e2e tests/e2e/analytics.spec.ts
```

---

### Legal Pages

```bash
# Terms of Service
npm run test:e2e tests/e2e/terms.spec.ts

# Privacy Policy
npm run test:e2e tests/e2e/privacy.spec.ts
```

---

## Debugging Tests

### Debug Unit Tests

```bash
# Node.js debugger
node --inspect-brk node_modules/.bin/jest --runInBand src/components/Button.test.tsx

# Chrome DevTools
# 1. Open chrome://inspect
# 2. Click "inspect" under Remote Target
# 3. Set breakpoints in DevTools
```

---

### Debug E2E Tests with Playwright Inspector

```bash
# Debug all tests
npm run test:e2e:debug

# Debug specific test
npx playwright test tests/e2e/editor.spec.ts --debug

# Debug specific line
npx playwright test tests/e2e/editor.spec.ts:42 --debug
```

**Playwright Inspector Features:**
- **Pick Locator:** Click element on page to see selector
- **Step Over/Into/Out:** Navigate through test steps
- **Console:** Execute JavaScript in page context
- **Source:** View test source code
- **Network:** Monitor network requests
- **Snapshots:** View DOM snapshots at each step

---

### Debug with VS Code

**`.vscode/launch.json`:**
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Jest Tests",
      "type": "node",
      "request": "launch",
      "runtimeExecutable": "${workspaceFolder}/node_modules/.bin/jest",
      "args": [
        "--runInBand",
        "--no-cache",
        "${file}"
      ],
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen"
    },
    {
      "name": "Debug Playwright Tests",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/node_modules/.bin/playwright",
      "args": [
        "test",
        "--debug",
        "${file}"
      ],
      "console": "integratedTerminal"
    }
  ]
}
```

---

### Add Breakpoints in Tests

**Unit Tests (Jest):**
```typescript
test('user can sign in', () => {
  debugger // Breakpoint
  const result = signIn('test@bloomly.io', 'password')
  expect(result).toBe(true)
})
```

**E2E Tests (Playwright):**
```typescript
test('user can sign in', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin')
  await page.pause() // Breakpoint - opens Playwright Inspector
  await page.fill('#email-input', 'test@bloomly.io')
  await page.fill('#password-input', 'password')
  await page.click('text=Sign In')
})
```

---

### View Test Artifacts

Playwright automatically saves screenshots and videos on failure:

```bash
# View test artifacts directory
ls test-results/

# Example structure:
test-results/
├── landing-page-loads-correctly-chromium/
│   ├── test-failed-1.png
│   └── video.webm
├── signin-form-validates-input-firefox/
│   ├── test-failed-1.png
│   └── video.webm
```

---

### Trace Viewer (Detailed Test Timeline)

```bash
# Enable trace recording
npx playwright test --trace on

# View trace
npx playwright show-trace test-results/trace.zip
```

**Trace Viewer Features:**
- Timeline of all test steps
- DOM snapshots at each step
- Network activity
- Console logs
- Screenshots
- Source code

---

## CI/CD Integration

### GitHub Actions

**`.github/workflows/test.yml`:**
```yaml
name: Test Suite

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  unit-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Type checking
        run: npm run type-check
      
      - name: Linting
        run: npm run lint
      
      - name: Unit tests
        run: npm test -- --coverage --ci --maxWorkers=2
      
      - name: Upload coverage
        uses: codecov/codecov-action@v3
        with:
          files: ./coverage/lcov.info

  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Install Playwright
        run: npx playwright install --with-deps
      
      - name: Start dev server
        run: npm run dev &
        env:
          NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          NEXT_PUBLIC_SUPABASE_ANON_KEY: ${{ secrets.SUPABASE_ANON_KEY }}
      
      - name: Wait for dev server
        run: npx wait-on http://localhost:3060
      
      - name: Smoke tests
        run: npm run test:e2e -- --grep "@smoke"
      
      - name: Accessibility tests
        run: npm run test:e2e -- --grep "@a11y"
      
      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 30

  performance-tests:
    runs-on: ubuntu-latest
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Install Playwright
        run: npx playwright install --with-deps chromium
      
      - name: Start dev server
        run: npm run dev &
      
      - name: Wait for dev server
        run: npx wait-on http://localhost:3060
      
      - name: Run Lighthouse CI
        run: npm run lighthouse
      
      - name: Performance tests
        run: npm run test:e2e -- --grep "@performance" --project=chromium
```

---

### Pre-Commit Hooks (Husky)

**`.husky/pre-commit`:**
```bash
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

# Type checking
npm run type-check || exit 1

# Linting
npm run lint || exit 1

# Unit tests (only changed files)
npm test -- --onlyChanged --passWithNoTests || exit 1

echo "✅ Pre-commit checks passed"
```

**Install Husky:**
```bash
npm install --save-dev husky
npx husky install
npx husky add .husky/pre-commit "npm run type-check && npm run lint && npm test -- --onlyChanged --passWithNoTests"
```

---

## Test Reports

### Playwright HTML Report

```bash
# Generate report (automatic after test run)
npm run test:e2e

# View report
npx playwright show-report
```

**Report Contents:**
- Test results summary (pass/fail/skip)
- Execution time per test
- Screenshots and videos
- Trace files
- Error messages and stack traces

---

### Jest Coverage Report

```bash
# Generate coverage report
npm run test:coverage

# View HTML report
open coverage/lcov-report/index.html
```

**Report Contents:**
- Line coverage %
- Branch coverage %
- Function coverage %
- Statement coverage %
- Uncovered lines highlighted

---

### Custom Test Report (JSON)

```bash
# Generate JSON report
npm run test:e2e -- --reporter=json --reporter-options output=test-results.json

# Parse and analyze
node scripts/analyze-test-results.js
```

---

## Troubleshooting

### Issue: Playwright browsers not installed

**Error:**
```
Error: browserType.launch: Executable doesn't exist at /Users/...
```

**Solution:**
```bash
npx playwright install --with-deps
```

---

### Issue: Port 3060 already in use

**Error:**
```
Error: listen EADDRINUSE: address already in use :::3060
```

**Solution:**
```bash
# Find process using port 3060
lsof -i :3060

# Kill process
kill -9 <PID>

# Or use different port
PORT=3061 npm run dev
```

---

### Issue: Timeout errors in E2E tests

**Error:**
```
TimeoutError: page.waitForSelector: Timeout 30000ms exceeded.
```

**Solution:**
```typescript
// Increase timeout for specific test
test('slow operation', async ({ page }) => {
  test.setTimeout(60000) // 60 seconds
  await page.goto('http://localhost:3060/editor')
})

// Increase global timeout in playwright.config.ts
export default defineConfig({
  timeout: 60000 // 60 seconds
})
```

---

### Issue: Flaky tests

**Symptoms:**
- Tests pass sometimes, fail sometimes
- Tests fail in CI but pass locally

**Solutions:**

1. **Add explicit waits:**
```typescript
// ❌ Bad - race condition
await page.click('button')
expect(await page.locator('.result').textContent()).toBe('Success')

// ✅ Good - wait for element
await page.click('button')
await page.waitForSelector('.result')
expect(await page.locator('.result').textContent()).toBe('Success')
```

2. **Use Playwright auto-waiting:**
```typescript
// Playwright automatically waits for element to be visible and enabled
await page.click('button')
await expect(page.locator('.result')).toContainText('Success')
```

3. **Increase retries:**
```typescript
// playwright.config.ts
export default defineConfig({
  retries: process.env.CI ? 2 : 0 // Retry twice in CI
})
```

---

### Issue: Mock API not working

**Error:**
```
Error: Cannot find module 'msw' or its corresponding type declarations
```

**Solution:**
```bash
# Install MSW
npm install --save-dev msw

# Setup MSW
npx msw init public/ --save
```

**Configure MSW:**
```typescript
// src/mocks/handlers.ts
import { rest } from 'msw'

export const handlers = [
  rest.get('/api/projects', (req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json([
        { id: '1', name: 'Test Project' }
      ])
    )
  })
]

// src/mocks/server.ts
import { setupServer } from 'msw/node'
import { handlers } from './handlers'

export const server = setupServer(...handlers)

// src/setupTests.ts
import { server } from './mocks/server'

beforeAll(() => server.listen())
afterEach(() => server.resetHandlers())
afterAll(() => server.close())
```

---

### Issue: Environment variables not loaded

**Symptoms:**
- `process.env.NEXT_PUBLIC_SUPABASE_URL` is undefined
- API requests fail with "URL is undefined"

**Solution:**
```bash
# Verify .env.local exists
ls -la .env.local

# Restart dev server (required after env changes)
npm run dev

# Check environment variables are loaded
npm run dev -- --debug
```

---

### Issue: Canvas tests fail due to Fabric.js

**Error:**
```
ReferenceError: HTMLCanvasElement is not defined
```

**Solution:**
```typescript
// jest.config.js
module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  moduleNameMapper: {
    '^fabric$': '<rootDir>/src/__mocks__/fabric.ts'
  }
}

// src/__mocks__/fabric.ts
export const fabric = {
  Canvas: jest.fn(),
  Object: jest.fn(),
  Text: jest.fn(),
  Image: jest.fn()
}
```

---

### Issue: Supabase connection fails in tests

**Error:**
```
FetchError: request to https://xxx.supabase.co failed
```

**Solution:**
```typescript
// Mock Supabase client
jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn().mockResolvedValue({ data: [], error: null }),
      insert: jest.fn().mockResolvedValue({ data: {}, error: null }),
      update: jest.fn().mockResolvedValue({ data: {}, error: null }),
      delete: jest.fn().mockResolvedValue({ data: {}, error: null })
    })),
    auth: {
      signIn: jest.fn().mockResolvedValue({ data: {}, error: null }),
      signUp: jest.fn().mockResolvedValue({ data: {}, error: null }),
      signOut: jest.fn().mockResolvedValue({ error: null })
    }
  }
}))
```

---

## Summary

This guide covers all aspects of test execution for the Bloomly application:
- ✅ Unit tests with Jest
- ✅ E2E tests with Playwright
- ✅ Tag-based test execution
- ✅ Page-specific test execution
- ✅ Debugging strategies
- ✅ CI/CD integration
- ✅ Test reporting
- ✅ Troubleshooting common issues

For further assistance, contact the QA team or open an issue in the repository.

---

**Document Owner:** QA Lead  
**Last Updated:** January 2025  
**Next Review:** April 2025
