# Bloomly Test Documentation

**Project:** Bloomly.io - AI-Powered Instagram Content Creator for Fashion Boutiques  
**Framework:** Next.js 14 (App Router) + Supabase + Fabric.js  
**Testing Tools:** Playwright (E2E) + Jest (Unit) + React Testing Library  

---

## 📚 Documentation Overview

This directory contains comprehensive test documentation for all 14 pages of the Bloomly application. Each page has 10 standardized test documentation files covering all aspects of functionality, security, performance, and accessibility.

**Total Test Documentation:**
- **14 Pages** × 10 Files = **140 Test Files**
- **Test Categories:** 9 per page (Green Path, Edge Cases, Navigation, RBAC, UI Validation, Backend Integration, Performance, Security, Data Validation)
- **Total Tests:** ~2,000+ individual test cases
- **Coverage:** 100% feature coverage across all pages

---

## 🎯 Quick Start

### Running Tests

```bash
# All tests
npm run test:all                    # Unit + E2E

# Unit tests (Jest)
npm test                            # Run all unit tests
npm run test:watch                  # Watch mode
npm run test:coverage               # Coverage report

# E2E tests (Playwright)
npm run test:e2e                    # All browsers (Chromium, Firefox, WebKit)
npm run test:e2e:headed             # Visible browser
npm run test:e2e:debug              # Debug mode with Playwright Inspector

# By tag
npm run test:e2e -- --grep "@smoke"      # Critical functionality
npm run test:e2e -- --grep "@critical"   # High-priority features
npm run test:e2e -- --grep "@a11y"       # Accessibility (WCAG 2.2 AA)
npm run test:e2e -- --grep "@mobile"     # Mobile touch interactions
npm run test:e2e -- --grep "@performance" # Performance benchmarks

# Specific page
npm run test:e2e tests/e2e/landing.spec.ts
npm run test:e2e tests/e2e/editor.spec.ts
```

### Test Reports

```bash
# Generate HTML reports
npm run test:report                 # Generate Playwright HTML report
npx playwright show-report          # Open HTML report in browser

# Coverage reports
npm run test:coverage               # Jest coverage report
open coverage/lcov-report/index.html
```

---

## 📁 Directory Structure

```
docs/test_cases/
├── README.md                           # This file - overview and quick start
├── TEST_STRATEGY.md                    # Overall testing strategy and approach
├── TEST_EXECUTION_GUIDE.md             # Detailed test execution instructions
├── COVERAGE_REPORTS.md                 # Coverage tracking and reporting
├── ROLE_MATRIX.md                      # User roles and permission testing
├── DEPENDENCY_MATRIX.md                # Integration points and dependencies
│
├── _templates/                         # Test case templates (9 files)
│   ├── README.md
│   ├── green-path.md
│   ├── edge-cases.md
│   ├── navigation-map.md
│   ├── role-based.md
│   ├── ui-validation.md
│   ├── backend-integration.md
│   ├── performance.md
│   └── security.md
│
├── landing/                            # Landing page (10 files) ✅
├── signin/                             # Sign In page (10 files) ✅
├── signup/                             # Sign Up page (10 files) ✅
├── forgot-password/                    # Forgot Password page (10 files) ✅
├── reset-password/                     # Reset Password page (10 files) ✅
├── dashboard/                          # Dashboard page (10 files) ✅
├── projects/                           # Projects page (10 files) ✅
├── templates/                          # Templates page (10 files) ✅
├── editor/                             # Canvas Editor page (10 files) ✅
├── instagram-connect/                  # Instagram Connect page (10 files) ✅
├── settings/                           # Settings page (10 files) ✅
├── analytics/                          # Analytics page (10 files) ✅
├── terms/                              # Terms of Service page (10 files) ✅
└── privacy/                            # Privacy Policy page (10 files) ✅
```

**Each Page Directory Contains:**
1. `README.md` - Feature overview, technical requirements, test summary
2. `green-path.md` - Happy path scenarios (10-15 tests)
3. `edge-cases.md` - Error handling, boundary conditions (15-25 tests)
4. `navigation-map.md` - Entry/exit points, deep links (15-20 tests)
5. `role-based.md` - Authentication, authorization, RBAC (10-15 tests)
6. `ui-validation.md` - Responsive design, accessibility (15-20 tests)
7. `backend-integration.md` - API endpoints, data flow (10-15 tests)
8. `performance.md` - Core Web Vitals, load times (15-20 tests)
9. `security.md` - OWASP Top 10, authentication (15-20 tests)
10. `data-validation.md` - Schema validation, sanitization (20-25 tests)

---

## 🧪 Test Categories

### 1. Green Path Tests
**Purpose:** Verify core functionality works as expected  
**Scope:** Happy path scenarios, primary user flows  
**Example:** User successfully signs in with valid credentials  

### 2. Edge Case Tests
**Purpose:** Handle errors, boundaries, and unexpected inputs  
**Scope:** Network failures, invalid data, timeouts, fallbacks  
**Example:** API timeout shows user-friendly error message  

### 3. Navigation Tests
**Purpose:** Verify all entry/exit points and routing  
**Scope:** Deep links, URL parameters, back/forward navigation  
**Example:** Dashboard accessible via `/dashboard` and post-login redirect  

### 4. Role-Based Access Control (RBAC) Tests
**Purpose:** Verify authentication and authorization  
**Scope:** Public/protected routes, tier permissions, admin features  
**Example:** Free tier users cannot access analytics (Professional+ only)  

### 5. UI Validation Tests
**Purpose:** Verify visual design and accessibility  
**Scope:** WCAG 2.2 AA compliance, responsive design, touch targets  
**Example:** All interactive elements meet 44x44px minimum touch target  

### 6. Backend Integration Tests
**Purpose:** Verify API endpoints and data flow  
**Scope:** CRUD operations, real-time subscriptions, error responses  
**Example:** Creating a project returns 201 with project ID  

### 7. Performance Tests
**Purpose:** Verify performance targets and optimization  
**Scope:** Core Web Vitals, bundle sizes, load times  
**Example:** Canvas editor loads in <2s on mobile  

### 8. Security Tests
**Purpose:** Verify security standards and compliance  
**Scope:** OWASP Top 10, XSS prevention, CSRF protection, session management  
**Example:** Login form prevents SQL injection attacks  

### 9. Data Validation Tests
**Purpose:** Verify data integrity and transformation  
**Scope:** Schema validation, formatting, sanitization  
**Example:** Email addresses validated against RFC 5322 format  

---

## 🎭 User Roles & Permissions

### Public (Unauthenticated)
- **Access:** Landing, Sign In, Sign Up, Forgot Password, Reset Password, Terms, Privacy
- **Restrictions:** No access to protected routes (redirects to `/auth/signin`)

### Free Tier (Authenticated)
- **Access:** All public + Dashboard, Projects (3 max), Templates, Editor, Settings
- **AI Limits:** 5 generations/month
- **Instagram:** 1 account
- **Restrictions:** No analytics, no brand kits, no team features

### Professional Tier ($29/mo)
- **Access:** All Free + Analytics, Brand Kits
- **AI Limits:** 100 generations/month
- **Instagram:** 3 accounts
- **Restrictions:** No team collaboration, no API access

### Enterprise Tier ($99/mo)
- **Access:** All Professional + Team Collaboration, API Access, Priority Support
- **AI Limits:** Unlimited generations
- **Instagram:** Unlimited accounts
- **Restrictions:** None

### Admin (Internal)
- **Access:** All features + Admin Dashboard, User Management, Content Moderation
- **Special:** Can edit Terms/Privacy versions, manage all user accounts

---

## 🔒 Security Standards

All pages must comply with:

### OWASP Top 10 (2021)
1. **A01:2021 - Broken Access Control** → RLS, authentication middleware
2. **A02:2021 - Cryptographic Failures** → HTTPS, bcrypt, AES-256, TLS 1.3
3. **A03:2021 - Injection** → Parameterized queries, input validation, HTML escaping
4. **A04:2021 - Insecure Design** → Rate limiting, session management
5. **A05:2021 - Security Misconfiguration** → Security headers, CSP, HSTS
6. **A06:2021 - Vulnerable Components** → Dependency scanning, updates
7. **A07:2021 - Authentication Failures** → Multi-factor auth, secure cookies
8. **A08:2021 - Data Integrity Failures** → CSRF tokens, signature verification
9. **A09:2021 - Logging Failures** → Audit logs, sensitive data not logged
10. **A10:2021 - SSRF** → Input validation, allowlist domains

### WCAG 2.2 Level AA
- **Perceivable:** 4.5:1 color contrast, alt text, captions
- **Operable:** Keyboard navigation, 44x44px touch targets, no time limits
- **Understandable:** Clear labels, error messages, consistent navigation
- **Robust:** Semantic HTML, ARIA labels, cross-browser compatibility

### Security Headers
```
Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: geolocation=(), microphone=(), camera=()
```

---

## ⚡ Performance Targets

### Core Web Vitals
- **LCP (Largest Contentful Paint):** <2.0s-2.5s
- **FID (First Input Delay):** <100ms
- **CLS (Cumulative Layout Shift):** <0.05-0.1
- **TTFB (Time to First Byte):** <400ms-500ms
- **INP (Interaction to Next Paint):** <200ms

### Page Load Times
- **Desktop:** <1.5s-2s
- **Mobile (3G):** <2s-3s
- **Slow 3G:** <8s-10s

### Bundle Sizes
- **Landing Page:** <200KB initial
- **Dashboard:** <300KB initial
- **Canvas Editor:** Optimized chunks, lazy loading
- **Legal Pages:** <100KB (static)

### API Response Times
- **Authentication:** <500ms
- **CRUD Operations:** <1s
- **AI Generation:** <30s (caption), <60s (image)
- **Instagram Publish:** <10s

### Lighthouse Scores
- **Performance:** ≥95
- **Accessibility:** 100
- **Best Practices:** 100
- **SEO:** ≥90

---

## 🧩 Integration Points

### External Services
1. **Supabase** - Database, authentication, storage, real-time
2. **OpenAI** - GPT-4 (captions), DALL-E 3 (images)
3. **Instagram Graph API** - OAuth, profile data, publishing
4. **Stripe** - Subscription management, payment processing
5. **Cloudinary** - Image hosting, CDN, transformations

### Internal Services
1. **Next.js API Routes** - Backend API layer
2. **Supabase Edge Functions** - Serverless functions
3. **Zustand Stores** - Client-side state management
4. **Fabric.js** - Canvas manipulation

---

## 📊 Test Coverage Goals

### Unit Tests (Jest)
- **Target:** ≥80% code coverage
- **Focus:** Utility functions, React components, stores, hooks

### Integration Tests (React Testing Library)
- **Target:** ≥70% feature coverage
- **Focus:** Component interactions, form submissions, API mocking

### E2E Tests (Playwright)
- **Target:** 100% critical path coverage
- **Focus:** User journeys, cross-browser, mobile, accessibility

### Manual Testing
- **Focus:** UX polish, design consistency, edge device testing

---

## 🏷️ Test Tags

Use Playwright test tags to organize test runs:

```typescript
test('user can sign in @smoke @critical', async ({ page }) => {
  // Critical functionality for smoke tests
})

test('responsive design on mobile @mobile @ui', async ({ page }) => {
  // Mobile-specific UI tests
})

test('WCAG 2.2 AA compliance @a11y @critical', async ({ page }) => {
  // Accessibility tests
})

test('canvas renders 100 objects @performance', async ({ page }) => {
  // Performance benchmarks
})
```

**Available Tags:**
- `@smoke` - Critical functionality (run before every deploy)
- `@critical` - High-priority features (run daily)
- `@a11y` - Accessibility tests (WCAG 2.2 AA)
- `@mobile` - Mobile-specific tests
- `@performance` - Performance benchmarks
- `@security` - Security vulnerability tests
- `@regression` - Regression test suite
- `@integration` - Integration tests

---

## 🚀 CI/CD Integration

### GitHub Actions Workflow

```yaml
name: Test Suite
on: [push, pull_request]

jobs:
  unit-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm install
      - run: npm test -- --coverage

  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm install
      - run: npx playwright install --with-deps
      - run: npm run test:e2e -- --grep "@smoke"

  accessibility-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm install
      - run: npx playwright install --with-deps
      - run: npm run test:e2e -- --grep "@a11y"
```

---

## 📖 Further Reading

- **[TEST_STRATEGY.md](./TEST_STRATEGY.md)** - Overall testing strategy and philosophy
- **[TEST_EXECUTION_GUIDE.md](./TEST_EXECUTION_GUIDE.md)** - Detailed test execution instructions
- **[COVERAGE_REPORTS.md](./COVERAGE_REPORTS.md)** - Coverage tracking and reporting
- **[ROLE_MATRIX.md](./ROLE_MATRIX.md)** - Complete role and permission matrix
- **[DEPENDENCY_MATRIX.md](./DEPENDENCY_MATRIX.md)** - Integration dependencies
- **[IMPLEMENTATION_PLAN.md](../../IMPLEMENTATION_PLAN.md)** - Implementation guide for all pages

---

## 🤝 Contributing

When adding new pages or features:

1. Create a new directory under `docs/test_cases/{page-name}/`
2. Copy the 10 files from `_templates/` directory
3. Follow the naming convention: `{page-name}/README.md`, `{page-name}/green-path.md`, etc.
4. Update this README with the new page
5. Add corresponding Playwright test files in `tests/e2e/{page-name}.spec.ts`
6. Update IMPLEMENTATION_PLAN.md with implementation steps

---

## 📞 Contact

- **Email:** support@bloomly.io
- **Legal:** legal@bloomly.io
- **Privacy:** privacy@bloomly.io
- **Website:** https://bloomly.io

---

**Last Updated:** January 2025  
**Version:** 2.1  
**Test Documentation Status:** 140/140 files complete (100%)
