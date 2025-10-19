# Test Strategy

**Project:** Bloomly.io  
**Document Version:** 2.1  
**Last Updated:** January 2025  

---

## Table of Contents

1. [Testing Philosophy](#testing-philosophy)
2. [Testing Pyramid](#testing-pyramid)
3. [Test Types and Scope](#test-types-and-scope)
4. [Coverage Goals](#coverage-goals)
5. [Test Environment Strategy](#test-environment-strategy)
6. [Continuous Testing](#continuous-testing)
7. [Risk-Based Testing](#risk-based-testing)
8. [Mobile Testing Strategy](#mobile-testing-strategy)
9. [Accessibility Testing Strategy](#accessibility-testing-strategy)
10. [Performance Testing Strategy](#performance-testing-strategy)
11. [Security Testing Strategy](#security-testing-strategy)
12. [Test Data Management](#test-data-management)
13. [Defect Management](#defect-management)
14. [Test Metrics and Reporting](#test-metrics-and-reporting)

---

## Testing Philosophy

### Core Principles

1. **Shift-Left Testing** - Test early and often in the development cycle
2. **Risk-Based Prioritization** - Focus on high-impact, high-risk areas first
3. **Automation-First** - Automate repetitive tests to free QA for exploratory testing
4. **User-Centric** - Test from the user's perspective and real-world scenarios
5. **Continuous Improvement** - Regularly review and optimize test suite
6. **Fail Fast** - Catch bugs early with smoke tests before full regression

### Quality Gates

**Every Pull Request Must:**
- Pass all unit tests (≥80% coverage)
- Pass smoke tests (@smoke tag)
- Pass TypeScript type checking
- Pass ESLint without errors
- Have no accessibility violations (critical/serious)

**Every Deployment Must:**
- Pass full E2E test suite
- Pass accessibility tests (@a11y)
- Pass security tests (@security)
- Meet performance benchmarks (@performance)
- Have manual QA sign-off for critical features

---

## Testing Pyramid

### Level 1: Unit Tests (70% of test suite)
**Framework:** Jest + React Testing Library  
**Scope:** Individual functions, components, hooks, utilities  
**Execution Time:** <5 minutes  
**Run Frequency:** On every save (watch mode during development)  

**What to Test:**
- Pure functions and utility modules
- React component rendering and props
- Hooks behavior (useState, useEffect, custom hooks)
- Store logic (Zustand actions and selectors)
- Form validation functions
- Data transformations

**Example:**
```typescript
describe('formatFollowerCount', () => {
  it('formats thousands with K suffix', () => {
    expect(formatFollowerCount(5420)).toBe('5.4K')
  })

  it('formats millions with M suffix', () => {
    expect(formatFollowerCount(1250000)).toBe('1.2M')
  })

  it('handles numbers under 1000', () => {
    expect(formatFollowerCount(247)).toBe('247')
  })
})
```

---

### Level 2: Integration Tests (20% of test suite)
**Framework:** React Testing Library + MSW (Mock Service Worker)  
**Scope:** Component interactions, API integration, store integration  
**Execution Time:** <10 minutes  
**Run Frequency:** On every commit  

**What to Test:**
- Form submission flows
- Multi-component interactions
- API request/response handling
- Store state updates from user actions
- Error boundary behavior
- Real-time subscription updates

**Example:**
```typescript
describe('Project Creation Flow', () => {
  it('creates project and updates store', async () => {
    server.use(
      rest.post('/api/projects', (req, res, ctx) => {
        return res(ctx.status(201), ctx.json({ id: '123', name: 'Test Project' }))
      })
    )

    render(<CreateProjectForm />)
    
    await userEvent.type(screen.getByLabelText('Project Name'), 'Test Project')
    await userEvent.click(screen.getByRole('button', { name: 'Create' }))

    expect(await screen.findByText('Project created successfully')).toBeInTheDocument()
    expect(useProjectStore.getState().projects).toHaveLength(1)
  })
})
```

---

### Level 3: End-to-End Tests (10% of test suite)
**Framework:** Playwright  
**Scope:** Complete user journeys, cross-browser, multi-device  
**Execution Time:** <30 minutes full suite, <5 minutes smoke tests  
**Run Frequency:** Smoke tests on every PR, full suite on deploy  

**What to Test:**
- Critical user flows (sign up → create project → publish to Instagram)
- Cross-browser compatibility (Chromium, Firefox, WebKit)
- Mobile device interactions (touch, gestures, responsive)
- Real backend integration (staging environment)
- Performance benchmarks (Core Web Vitals)
- Accessibility compliance (WCAG 2.2 AA)

**Example:**
```typescript
test('user can create and publish content @smoke @critical', async ({ page }) => {
  // Sign in
  await page.goto('http://localhost:3060/auth/signin')
  await page.fill('#email-input', 'test@bloomly.io')
  await page.fill('#password-input', 'SecurePassword123!')
  await page.click('text=Sign In')

  // Create project
  await page.waitForURL('**/dashboard')
  await page.click('text=New Project')
  await page.fill('#project-name', 'Spring Collection')
  await page.click('text=Create')

  // Open editor
  await page.waitForURL('**/editor?*')
  await page.click('[data-testid="add-text-button"]')
  await page.fill('[data-testid="text-input"]', 'New Arrivals!')

  // Publish to Instagram
  await page.click('text=Publish')
  await page.click('#instagram-account-1')
  await page.fill('#caption-input', 'Check out our spring collection!')
  await page.click('text=Publish Now')

  await expect(page.locator('text=Published successfully')).toBeVisible()
})
```

---

## Test Types and Scope

### 1. Smoke Tests (@smoke)
**Purpose:** Validate critical functionality after deployment  
**Scope:** ~20 tests covering essential flows  
**Execution Time:** <5 minutes  
**Run:** Before every deployment, after every PR merge  

**Covered Flows:**
- Sign in/sign up
- Create project
- Edit canvas
- Publish to Instagram
- Subscription upgrade
- Settings update

---

### 2. Critical Tests (@critical)
**Purpose:** High-priority features that impact business goals  
**Scope:** ~50 tests covering revenue-generating features  
**Execution Time:** <15 minutes  
**Run:** Daily scheduled run, every deployment  

**Covered Features:**
- Payment processing (Stripe)
- AI generation (OpenAI)
- Instagram publishing (Graph API)
- Subscription management
- User authentication
- Project CRUD operations

---

### 3. Regression Tests (@regression)
**Purpose:** Prevent reintroduction of fixed bugs  
**Scope:** ~100 tests covering past bug scenarios  
**Execution Time:** <30 minutes  
**Run:** Weekly scheduled run, every release candidate  

**Covered Scenarios:**
- Fixed bugs from past sprints
- Edge cases that caused production incidents
- Breaking changes from dependency updates

---

### 4. Accessibility Tests (@a11y)
**Purpose:** WCAG 2.2 Level AA compliance  
**Scope:** ~150 tests covering all interactive elements  
**Execution Time:** <20 minutes  
**Run:** Every PR with UI changes, every deployment  

**Covered Criteria:**
- Color contrast (4.5:1 minimum)
- Keyboard navigation
- Screen reader support
- Touch target sizes (44x44px minimum)
- Focus indicators
- ARIA labels and roles

---

### 5. Mobile Tests (@mobile)
**Purpose:** Mobile-specific interactions and responsive design  
**Scope:** ~80 tests covering touch gestures and viewport sizes  
**Execution Time:** <25 minutes  
**Run:** Every PR with UI changes, weekly scheduled  

**Covered Devices:**
- iPhone 12 (390x844)
- Pixel 5 (393x851)
- iPad Pro (1024x1366)
- Samsung Galaxy S21 (360x800)

**Covered Interactions:**
- Pinch-to-zoom (canvas editor)
- Swipe gestures (carousel, sidebars)
- Touch targets and tap precision
- Responsive layout breakpoints

---

### 6. Performance Tests (@performance)
**Purpose:** Validate performance targets and optimization  
**Scope:** ~50 tests covering Core Web Vitals and load times  
**Execution Time:** <20 minutes  
**Run:** Weekly scheduled, before major releases  

**Covered Metrics:**
- LCP <2.0s-2.5s
- FID <100ms
- CLS <0.05-0.1
- TTFB <400ms-500ms
- Bundle sizes
- Canvas rendering performance (60fps)

---

### 7. Security Tests (@security)
**Purpose:** OWASP Top 10 vulnerability prevention  
**Scope:** ~100 tests covering auth, XSS, CSRF, injection  
**Execution Time:** <30 minutes  
**Run:** Weekly scheduled, every deployment  

**Covered Vulnerabilities:**
- XSS (Cross-Site Scripting)
- CSRF (Cross-Site Request Forgery)
- SQL Injection
- Authentication bypasses
- Authorization violations
- Session hijacking

---

## Coverage Goals

### Unit Test Coverage
**Target:** ≥80% code coverage  
**Critical Paths:** ≥95% coverage  

**Measured By:**
- Line coverage
- Branch coverage
- Function coverage
- Statement coverage

**Exclusions:**
- Generated files (Supabase types)
- Third-party libraries
- Configuration files

---

### E2E Test Coverage
**Target:** 100% critical user flows  
**Target:** ≥70% all user flows  

**Critical Flows (Must be 100%):**
1. User registration and email verification
2. Sign in and authentication
3. Password reset
4. Create project
5. Edit canvas and add objects
6. AI caption/image generation
7. Publish to Instagram
8. Subscription upgrade/downgrade
9. Settings update
10. Instagram account connection

**Non-Critical Flows (70% target):**
- Template browsing
- Project cloning
- Analytics viewing
- Team collaboration (Enterprise)
- API access (Enterprise)

---

### Accessibility Coverage
**Target:** 100% interactive elements WCAG 2.2 AA compliant  

**Automated Checks:**
- Axe DevTools integration in Playwright tests
- Color contrast validation
- ARIA label verification
- Semantic HTML structure

**Manual Checks:**
- Screen reader testing (VoiceOver, NVDA)
- Keyboard-only navigation
- Zoom testing (up to 200%)

---

## Test Environment Strategy

### Local Development (Localhost)
**URL:** http://localhost:3060  
**Database:** Supabase staging project  
**Purpose:** Developer testing, unit tests, integration tests  

**Configuration:**
- `.env.local` with staging credentials
- Hot reload enabled
- Verbose logging
- Mock external services (OpenAI, Instagram)

---

### Staging Environment (Vercel Preview)
**URL:** https://bloomly-staging.vercel.app  
**Database:** Supabase staging project  
**Purpose:** E2E tests, pre-production validation, stakeholder review  

**Configuration:**
- `.env.staging` with staging credentials
- Production build
- Real external services
- Daily database snapshot restore

---

### Production Environment
**URL:** https://bloomly.io  
**Database:** Supabase production project  
**Purpose:** Smoke tests post-deployment, monitoring  

**Configuration:**
- `.env.production` with production credentials
- Read-only test accounts
- Synthetic monitoring (Datadog)
- No destructive tests

---

## Continuous Testing

### Pre-Commit Hooks (Husky)
```bash
# .husky/pre-commit
npm run type-check
npm run lint
npm test -- --onlyChanged
```

---

### Pull Request CI Pipeline
```yaml
1. Install dependencies (npm ci)
2. Type checking (npm run type-check)
3. Linting (npm run lint)
4. Unit tests (npm test -- --coverage)
5. Smoke tests (npm run test:e2e -- --grep "@smoke")
6. Accessibility tests (npm run test:e2e -- --grep "@a11y")
```

**Pass Criteria:**
- All checks pass
- Coverage ≥80%
- No critical accessibility violations

---

### Daily Scheduled Tests
```yaml
Schedule: 2:00 AM UTC (after low-traffic period)

Tests:
  - Full E2E suite (all browsers)
  - Critical tests (@critical)
  - Regression tests (@regression)
  - Performance tests (@performance)
  - Security tests (@security)

Notifications:
  - Slack #qa-alerts on failure
  - Email to QA team
```

---

### Pre-Deployment Tests
```yaml
1. Full unit test suite
2. Full E2E test suite (all browsers + mobile)
3. Load testing (Artillery)
4. Security scan (OWASP ZAP)
5. Performance audit (Lighthouse CI)
6. Manual QA sign-off
```

**Deployment Blocked If:**
- Any critical test fails
- Accessibility violations (critical/serious)
- Performance regression (>10% slower)
- Security vulnerabilities (high/critical)

---

## Risk-Based Testing

### High-Risk Areas (Priority 1)
**Test Frequency:** Every PR, every deployment  
**Coverage:** 100% automated + manual exploratory  

1. **Payment Processing (Stripe)** - Revenue impact
2. **Instagram Publishing** - Core product feature
3. **AI Generation (OpenAI)** - Costly, user-facing
4. **Authentication** - Security critical
5. **Canvas Editor** - Complex, performance-sensitive

---

### Medium-Risk Areas (Priority 2)
**Test Frequency:** Weekly scheduled, every deployment  
**Coverage:** ≥80% automated + spot-check manual  

1. **Project Management** - Frequent usage
2. **Template Library** - User experience
3. **Analytics Dashboard** - Business insights
4. **Settings** - User control

---

### Low-Risk Areas (Priority 3)
**Test Frequency:** Monthly scheduled, major releases  
**Coverage:** ≥50% automated + exploratory on new features  

1. **Legal Pages (Terms/Privacy)** - Static content, rarely change
2. **Landing Page** - Marketing content
3. **Password Reset** - Low-frequency flow

---

## Mobile Testing Strategy

### Device Coverage
**Primary Devices (Must Test):**
- iPhone 12/13/14 (iOS Safari)
- Pixel 5/6/7 (Chrome Android)
- iPad Pro (Safari)

**Secondary Devices (Smoke Test):**
- Samsung Galaxy S21 (Chrome Android)
- iPhone SE (small screen)
- iPad Air (tablet)

---

### Mobile-Specific Tests
1. **Touch Gestures:**
   - Tap precision (44x44px minimum)
   - Pinch-to-zoom (canvas editor)
   - Swipe to dismiss (modals, drawers)
   - Long press (context menus)

2. **Responsive Design:**
   - Breakpoints: 320px, 375px, 390px, 768px, 1024px, 1440px
   - Orientation changes (portrait ↔ landscape)
   - Safe area insets (iPhone notch)

3. **Performance:**
   - Canvas rendering on mobile (30fps minimum)
   - Image loading and optimization
   - Network throttling (slow 3G, fast 3G)

---

## Accessibility Testing Strategy

### WCAG 2.2 Level AA Compliance

#### 1. Perceivable
- **Color Contrast:** 4.5:1 for normal text, 3:1 for large text
- **Alternative Text:** All images have descriptive alt text
- **Captions:** Video content has captions (if applicable)

#### 2. Operable
- **Keyboard Navigation:** All interactive elements reachable via Tab/Shift+Tab
- **Focus Indicators:** Visible focus outlines (2px solid blue)
- **Touch Targets:** Minimum 44x44px for all interactive elements
- **No Time Limits:** Or user can extend/disable time limits

#### 3. Understandable
- **Clear Labels:** Form inputs have associated labels
- **Error Messages:** Descriptive, actionable error messages
- **Consistent Navigation:** Navigation order consistent across pages

#### 4. Robust
- **Semantic HTML:** Use <button>, <nav>, <main>, <article>, etc.
- **ARIA Labels:** When semantic HTML insufficient
- **Cross-Browser:** Test in Chrome, Firefox, Safari, Edge

---

### Automated Accessibility Testing
```typescript
import { injectAxe, checkA11y } from 'axe-playwright'

test('landing page has no accessibility violations', async ({ page }) => {
  await page.goto('http://localhost:3060/')
  await injectAxe(page)
  await checkA11y(page, null, {
    detailedReport: true,
    detailedReportOptions: { html: true }
  })
})
```

---

### Manual Accessibility Testing
**Screen Readers:**
- VoiceOver (macOS/iOS) - Test once per sprint
- NVDA (Windows) - Test once per sprint
- JAWS (Windows) - Test before major releases

**Keyboard Navigation:**
- Tab through all interactive elements
- Shift+Tab to navigate backwards
- Enter/Space to activate buttons
- Escape to close modals
- Arrow keys for lists/menus

**Zoom Testing:**
- Test at 200% zoom (WCAG requirement)
- Verify no horizontal scroll
- Verify touch targets remain accessible

---

## Performance Testing Strategy

### Core Web Vitals
**Tool:** Lighthouse CI + Playwright Performance API  

**Targets:**
- **LCP (Largest Contentful Paint):** <2.0s-2.5s
- **FID (First Input Delay):** <100ms
- **CLS (Cumulative Layout Shift):** <0.05-0.1

**Test Example:**
```typescript
test('dashboard meets Core Web Vitals targets', async ({ page }) => {
  await page.goto('http://localhost:3060/dashboard')

  const metrics = await page.evaluate(() => {
    return new Promise(resolve => {
      new PerformanceObserver(list => {
        const entries = list.getEntries()
        resolve(entries)
      }).observe({ entryTypes: ['largest-contentful-paint', 'first-input'] })
    })
  })

  const lcp = metrics.find(m => m.entryType === 'largest-contentful-paint')
  expect(lcp.renderTime).toBeLessThan(2000) // <2s
})
```

---

### Load Testing
**Tool:** Artillery  
**Scenarios:**
- 50 concurrent users on landing page
- 20 concurrent users creating projects
- 10 concurrent users generating AI content

**Target Metrics:**
- Response time P95 <2s
- Error rate <1%
- Throughput >100 requests/second

---

### Canvas Performance Testing
**Optimization Tiers:**
- <10 objects: Full features
- 10-19 objects: Early optimizations
- 20-49 objects: Moderate optimizations
- 50-99 objects: Aggressive optimizations
- 100+ objects: Maximum optimizations

**Test Scenarios:**
```typescript
test('canvas maintains 60fps with 50 objects', async ({ page }) => {
  await page.goto('http://localhost:3060/editor')

  // Add 50 objects
  for (let i = 0; i < 50; i++) {
    await page.click('[data-testid="add-text-button"]')
  }

  const fps = await page.evaluate(() => {
    return new Promise<number>(resolve => {
      let frames = 0
      const startTime = performance.now()

      function countFrame() {
        frames++
        if (performance.now() - startTime < 1000) {
          requestAnimationFrame(countFrame)
        } else {
          resolve(frames)
        }
      }

      requestAnimationFrame(countFrame)
    })
  })

  expect(fps).toBeGreaterThanOrEqual(55) // Allow for 10% variance
})
```

---

## Security Testing Strategy

### OWASP Top 10 Coverage

#### 1. Broken Access Control
**Tests:**
- Unauthorized route access (protected routes redirect to sign in)
- Tier permission violations (Free users cannot access analytics)
- Admin-only features inaccessible to non-admins

---

#### 2. Cryptographic Failures
**Tests:**
- HTTPS enforced in production
- Passwords hashed with bcrypt (12 rounds)
- Sensitive data encrypted at rest (AES-256)
- Secure cookie flags (httpOnly, secure, SameSite=Lax)

---

#### 3. Injection
**Tests:**
- SQL injection prevention (parameterized queries)
- XSS prevention (HTML escaping, CSP)
- Command injection prevention (input validation)

**Example:**
```typescript
test('login form prevents SQL injection', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/signin')
  
  await page.fill('#email-input', "admin'--")
  await page.fill('#password-input', "password")
  await page.click('text=Sign In')

  await expect(page.locator('text=Invalid credentials')).toBeVisible()
  // Should not bypass authentication
})
```

---

#### 4. Insecure Design
**Tests:**
- Rate limiting on sensitive endpoints (5 login attempts/hour)
- Account lockout after failed attempts
- CAPTCHA on registration (optional)

---

#### 5. Security Misconfiguration
**Tests:**
- Security headers present (CSP, HSTS, X-Frame-Options)
- Error messages don't leak sensitive info
- Default accounts disabled/removed
- Directory listing disabled

---

#### 6. Vulnerable Components
**Tests:**
- Dependency scanning (npm audit, Snyk)
- No known vulnerabilities in dependencies
- Regular updates to dependencies

---

#### 7. Authentication Failures
**Tests:**
- Strong password requirements (8+ chars, mixed case, number)
- Session timeout after inactivity (30 minutes)
- Secure password reset flow (token expiration)
- Multi-factor authentication (optional)

---

#### 8. Data Integrity Failures
**Tests:**
- CSRF tokens on state-changing operations
- Signature verification for webhooks (Stripe, Instagram)
- File upload validation (type, size, content)

---

#### 9. Logging Failures
**Tests:**
- Sensitive data not logged (passwords, tokens, credit cards)
- Audit logs for critical actions (account deletion, subscription changes)
- Log retention policy (90 days)

---

#### 10. SSRF (Server-Side Request Forgery)
**Tests:**
- URL parameter validation
- Allowlist for external requests
- No arbitrary URL fetching

---

## Test Data Management

### Test Data Strategy

#### 1. Seeded Test Data (Staging Database)
**Purpose:** Consistent baseline for E2E tests  
**Content:**
- 10 test user accounts (Free, Professional, Enterprise)
- 50 sample projects
- 20 template designs
- 5 Instagram test accounts (connected)

**Reset:** Daily snapshot restore at 2:00 AM UTC

---

#### 2. Generated Test Data (Faker.js)
**Purpose:** Dynamic data for unit/integration tests  
**Content:**
- Random user profiles
- Mock projects
- Fake Instagram data

**Example:**
```typescript
import { faker } from '@faker-js/faker'

const testUser = {
  email: faker.internet.email(),
  password: faker.internet.password({ length: 12, memorable: false }),
  name: faker.person.fullName(),
  tier: 'free'
}
```

---

#### 3. Production-Like Data (Anonymized)
**Purpose:** Performance and load testing  
**Content:**
- Anonymized production data (GDPR-compliant)
- Real-world project sizes (number of objects, layers)
- Actual Instagram engagement metrics

---

## Defect Management

### Defect Lifecycle
1. **Reported** - Tester creates ticket in Jira
2. **Triaged** - QA Lead assigns severity/priority
3. **In Progress** - Developer fixes bug
4. **Code Review** - PR reviewed and merged
5. **Verified** - QA verifies fix in staging
6. **Closed** - Fix deployed to production

---

### Severity Levels

**Critical (P0):**
- Blocks critical user flows (sign in, payment)
- Data loss or corruption
- Security vulnerability (high/critical)
- Production outage

**High (P1):**
- Blocks major features
- No workaround available
- Performance regression >20%

**Medium (P2):**
- Impacts user experience
- Workaround available
- Non-critical feature broken

**Low (P3):**
- Cosmetic issues
- Nice-to-have improvements
- Documentation errors

---

## Test Metrics and Reporting

### Key Metrics

1. **Test Pass Rate:** (Passed Tests / Total Tests) × 100
   - Target: ≥95% for smoke tests
   - Target: ≥90% for full suite

2. **Code Coverage:** (Lines Covered / Total Lines) × 100
   - Target: ≥80% overall
   - Target: ≥95% for critical paths

3. **Defect Detection Rate:** Defects Found / Total Test Cases
   - Track over time to identify high-bug areas

4. **Mean Time to Detect (MTTD):** Time from bug introduction to detection
   - Target: <1 day for critical bugs

5. **Mean Time to Resolve (MTTR):** Time from bug detection to fix deployed
   - Target: <1 day for critical bugs
   - Target: <3 days for high-priority bugs

6. **Automation Rate:** (Automated Tests / Total Tests) × 100
   - Target: ≥80% for regression tests

---

### Weekly Test Report

**Delivered:** Every Monday 9:00 AM  
**Audience:** Engineering team, Product managers, Stakeholders  

**Sections:**
1. **Test Execution Summary:**
   - Total tests run
   - Pass/fail/skip counts
   - Flaky tests identified

2. **Coverage Report:**
   - Unit test coverage (line, branch, function)
   - E2E test coverage (user flows)
   - Accessibility coverage

3. **Defects Summary:**
   - New defects opened
   - Defects fixed
   - Open defects by severity

4. **Performance Metrics:**
   - Core Web Vitals trends
   - Load test results
   - Canvas performance benchmarks

5. **Action Items:**
   - Flaky tests to fix
   - Coverage gaps to address
   - High-priority bugs

---

### Monthly QA Review

**Delivered:** First Monday of each month  
**Audience:** Engineering leadership, Executive team  

**Topics:**
1. Test strategy effectiveness
2. Quality trends over time
3. Automation ROI
4. Test infrastructure improvements
5. Training needs
6. Tool recommendations

---

## Conclusion

This test strategy provides comprehensive coverage for the Bloomly application across functionality, performance, accessibility, and security. By following this strategy, we ensure:

- **High-quality releases** with minimal production defects
- **User confidence** through rigorous testing
- **Compliance** with accessibility and security standards
- **Scalability** as the application grows
- **Efficiency** through test automation and CI/CD integration

**Next Steps:**
1. Review and approve this strategy with stakeholders
2. Implement missing test infrastructure (Lighthouse CI, load testing)
3. Train team on accessibility testing practices
4. Establish baseline metrics for ongoing tracking

---

**Document Owner:** QA Lead  
**Review Frequency:** Quarterly  
**Next Review Date:** April 2025
