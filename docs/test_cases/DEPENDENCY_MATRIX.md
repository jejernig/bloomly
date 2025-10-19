# Dependency Matrix

**Project:** Bloomly.io  
**Document Version:** 2.1  
**Last Updated:** January 2025  

---

## Table of Contents

1. [External Dependencies](#external-dependencies)
2. [Internal Dependencies](#internal-dependencies)
3. [Service Integration Map](#service-integration-map)
4. [Database Dependencies](#database-dependencies)
5. [API Dependencies](#api-dependencies)
6. [Frontend Dependencies](#frontend-dependencies)
7. [Build & Deployment Dependencies](#build--deployment-dependencies)
8. [Testing Dependencies](#testing-dependencies)

---

## External Dependencies

### Critical External Services (Blocking)

These services are **required** for core functionality. Service outages block critical user flows.

#### 1. Supabase (PostgreSQL + Auth + Storage)
**Provider:** Supabase  
**Purpose:** Database, authentication, file storage, real-time subscriptions  
**SLA:** 99.9% uptime  
**Impact:** **CRITICAL** - Total application failure  
**Fallback:** None (single point of failure)  

**Dependencies:**
- User authentication (sign in/sign up)
- Project CRUD operations
- User profile management
- File storage (images, exports)
- Real-time collaboration (Enterprise)

**Test Coverage:**
- Unit tests mock Supabase client
- E2E tests use staging Supabase instance
- Integration tests verify auth flows
- Performance tests validate query speed

**Monitoring:**
- Uptime monitoring via Datadog
- Query performance tracking
- Connection pool monitoring
- Alert on 5xx errors or slow queries (>1s)

---

#### 2. OpenAI (GPT-4 + DALL-E 3)
**Provider:** OpenAI  
**Purpose:** AI caption generation (GPT-4), AI image generation (DALL-E 3)  
**SLA:** 99% uptime  
**Impact:** **HIGH** - AI features unavailable  
**Fallback:** Error message with retry option  

**Dependencies:**
- AI caption generation
- AI image generation
- Prompt refinement
- Usage tracking for billing

**Rate Limits:**
- GPT-4: 10,000 requests/minute
- DALL-E 3: 50 images/minute

**Test Coverage:**
- Unit tests mock OpenAI API
- E2E tests use test API key
- Rate limit tests validate quota enforcement
- Error handling tests verify timeout/retry logic

**Monitoring:**
- API latency tracking (<30s target)
- Error rate monitoring
- Token usage tracking
- Alert on 429 (rate limit) or 500 errors

---

#### 3. Instagram Graph API
**Provider:** Meta/Facebook  
**Purpose:** Instagram account connection, post publishing, insights  
**SLA:** 99% uptime  
**Impact:** **HIGH** - Instagram integration unavailable  
**Fallback:** Queue posts for retry  

**Dependencies:**
- Instagram account OAuth connection
- Post/story publishing
- Engagement metrics
- Follower data

**Rate Limits:**
- 200 calls per hour per user
- 4800 calls per day per app

**Test Coverage:**
- Unit tests mock Instagram API
- E2E tests use Instagram test accounts
- OAuth flow tests verify token exchange
- Rate limit tests validate throttling

**Monitoring:**
- API success rate monitoring (>98% target)
- OAuth token refresh tracking
- Rate limit monitoring
- Alert on auth failures or 5xx errors

---

#### 4. Stripe (Payment Processing)
**Provider:** Stripe  
**Purpose:** Subscription management, payment processing  
**SLA:** 99.99% uptime  
**Impact:** **HIGH** - Cannot upgrade/downgrade subscriptions  
**Fallback:** Display error, email support notification  

**Dependencies:**
- Subscription creation
- Payment processing
- Webhook handling (subscription updates)
- Refund processing

**Rate Limits:**
- 100 requests/second (default)

**Test Coverage:**
- Unit tests mock Stripe SDK
- E2E tests use Stripe test mode
- Webhook tests verify signature validation
- Error handling tests verify declined cards

**Monitoring:**
- Payment success rate (>99% target)
- Webhook delivery monitoring
- Refund processing tracking
- Alert on payment failures or webhook errors

---

### Non-Critical External Services (Degraded)

These services enhance functionality but don't block core features. Outages degrade experience but don't break critical flows.

#### 5. Cloudinary (CDN + Image Hosting)
**Provider:** Cloudinary  
**Purpose:** Image hosting, CDN, image transformations  
**SLA:** 99.9% uptime  
**Impact:** **MEDIUM** - Image loading slower, no CDN optimization  
**Fallback:** Direct Supabase storage URLs  

**Dependencies:**
- Image hosting
- Image optimization
- CDN delivery

**Test Coverage:**
- Unit tests mock Cloudinary SDK
- E2E tests validate image uploads
- Fallback tests verify direct storage URLs

**Monitoring:**
- CDN response time (<200ms target)
- Image upload success rate
- Alert on 5xx errors

---

#### 6. SendGrid (Email)
**Provider:** SendGrid  
**Purpose:** Transactional emails (verification, password reset, notifications)  
**SLA:** 99.95% uptime  
**Impact:** **MEDIUM** - Emails delayed, manual verification required  
**Fallback:** Queue emails for retry  

**Dependencies:**
- Email verification
- Password reset emails
- Subscription notifications
- Team invitations (Enterprise)

**Test Coverage:**
- Unit tests mock SendGrid API
- E2E tests verify email delivery
- Queue tests validate retry logic

**Monitoring:**
- Email delivery rate (>99% target)
- Bounce rate monitoring
- Alert on delivery failures

---

## Internal Dependencies

### Application Layers

```
┌─────────────────────────────────────────────┐
│          Frontend (Next.js 14)               │
│  ┌─────────────────────────────────────┐   │
│  │   Pages (React Server Components)    │   │
│  └────────────────┬────────────────────┘   │
│                   │                          │
│  ┌────────────────▼────────────────────┐   │
│  │   Stores (Zustand)                   │   │
│  │   - useAuthStore                     │   │
│  │   - useCanvasStore                   │   │
│  │   - useProjectStore                  │   │
│  └────────────────┬────────────────────┘   │
│                   │                          │
│  ┌────────────────▼────────────────────┐   │
│  │   API Client (lib/api.ts)            │   │
│  └────────────────┬────────────────────┘   │
└───────────────────┼──────────────────────────┘
                    │
          ┌─────────▼──────────┐
          │ Next.js API Routes  │
          └─────────┬──────────┘
                    │
    ┌───────────────┼───────────────┐
    │               │               │
┌───▼────┐     ┌───▼────┐    ┌───▼─────┐
│Supabase│     │ OpenAI │    │Instagram│
│   DB   │     │   API  │    │   API   │
└────────┘     └────────┘    └─────────┘
```

---

### Component Dependencies

#### Landing Page
**Dependencies:**
- ✅ No auth required
- ✅ No external API calls
- ✅ Static content
- ⚠️ Optional: Stripe pricing API

**Test Strategy:**
- Unit tests: Component rendering
- E2E tests: Navigation, CTAs
- Performance tests: Lighthouse score

---

#### Sign In Page
**Dependencies:**
- ✅ Supabase Auth API
- ✅ `useAuthStore`
- ❌ No other dependencies

**Test Strategy:**
- Unit tests: Form validation
- E2E tests: Sign in flow, error states
- Security tests: Rate limiting, CSRF

---

#### Dashboard
**Dependencies:**
- ✅ Supabase (projects query)
- ✅ `useAuthStore` (authentication)
- ✅ `useProjectStore` (project management)
- ⚠️ Optional: Instagram API (account status)

**Test Strategy:**
- Unit tests: Project list rendering
- E2E tests: Dashboard load, project navigation
- Role-based tests: Tier-specific features

---

#### Canvas Editor
**Dependencies:**
- ✅ Fabric.js (canvas manipulation)
- ✅ `useCanvasStore` (state management)
- ✅ Supabase (auto-save, project load)
- ⚠️ Optional: OpenAI (AI generation)
- ⚠️ Optional: Cloudinary (image uploads)

**Test Strategy:**
- Unit tests: Store actions, canvas operations
- E2E tests: Add objects, undo/redo, export
- Performance tests: 60fps rendering, object count limits
- Mobile tests: Touch gestures

---

#### Instagram Connect
**Dependencies:**
- ✅ Instagram Graph API (OAuth flow)
- ✅ Supabase (store access tokens)
- ✅ `useAuthStore` (user tier validation)

**Test Strategy:**
- Unit tests: OAuth state generation
- E2E tests: Complete OAuth flow
- Security tests: CSRF protection, token encryption
- Role-based tests: Tier account limits

---

#### Analytics
**Dependencies:**
- ✅ Instagram Graph API (insights data)
- ✅ Supabase (published posts, engagement)
- ✅ `useAuthStore` (tier validation - Professional+)

**Test Strategy:**
- Unit tests: Chart data formatting
- E2E tests: Date range filtering, export
- Role-based tests: Free tier blocked

---

## Service Integration Map

### Authentication Flow (Sign In)

```
┌──────────┐    1. signIn()    ┌──────────────┐
│          │──────────────────>│              │
│  Client  │                   │ useAuthStore │
│          │<──────────────────│              │
└──────────┘    8. Redirect    └───────┬──────┘
                                        │
                               2. supabase.auth
                               .signInWithPassword()
                                        │
                                  ┌─────▼──────┐
                                  │  Supabase  │
                                  │   Auth     │
                                  └─────┬──────┘
                                        │
                          3. Validate email/password
                          4. Generate JWT
                          5. Create session
                                        │
                               ┌────────▼───────┐
                               │ Session created│
                               │ JWT returned   │
                               └────────┬───────┘
                                        │
                        6. Store in httpOnly cookie
                        7. Update auth state
```

---

### Project Creation Flow

```
┌──────────┐   1. createProject()  ┌────────────────┐
│  Client  │──────────────────────>│useProjectStore │
│          │                        └────────┬───────┘
│          │                                 │
│          │                        2. validateTierLimits()
│          │                                 │
│          │                        ┌────────▼───────────┐
│          │                        │  useAuthStore      │
│          │                        │  (check tier)      │
│          │                        └────────┬───────────┘
│          │                                 │
│          │                        3. POST /api/projects
│          │                                 │
│          │                        ┌────────▼───────────┐
│          │                        │  Next.js API Route │
│          │                        └────────┬───────────┘
│          │                                 │
│          │                        4. supabase.from('projects')
│          │                           .insert()
│          │                                 │
│          │                        ┌────────▼───────────┐
│          │                        │  Supabase          │
│          │                        │  (RLS enforces     │
│          │                        │   user owns row)   │
│          │                        └────────┬───────────┘
│          │                                 │
│          │                        5. Return project ID
│          │<────────────────────────────────┘
│          │   6. Update local state
└──────────┘   7. Navigate to editor
```

---

### AI Caption Generation Flow

```
┌──────────┐  1. generateCaption() ┌────────────────┐
│  Client  │──────────────────────>│ useCanvasStore │
│          │                        └────────┬───────┘
│          │                                 │
│          │                        2. Check AI quota
│          │                                 │
│          │                        ┌────────▼───────────┐
│          │                        │  useAuthStore      │
│          │                        │  (tier limits)     │
│          │                        └────────┬───────────┘
│          │                                 │
│          │                        3. POST /api/ai/generate-caption
│          │                                 │
│          │                        ┌────────▼───────────┐
│          │                        │  Next.js API Route │
│          │                        └────────┬───────────┘
│          │                                 │
│          │                        4. openai.chat.completions.create()
│          │                                 │
│          │                        ┌────────▼───────────┐
│          │                        │  OpenAI GPT-4      │
│          │                        │  (<30s timeout)    │
│          │                        └────────┬───────────┘
│          │                                 │
│          │                        5. Return caption
│          │                                 │
│          │                        6. Increment usage count
│          │                                 │
│          │                        ┌────────▼───────────┐
│          │                        │  Supabase          │
│          │                        │  (ai_generations)  │
│          │                        └────────┬───────────┘
│          │                                 │
│          │<────────────────────────────────┘
│          │   7. Display caption
└──────────┘   8. Update state
```

---

### Instagram Publishing Flow

```
┌──────────┐  1. publishToInstagram() ┌──────────────┐
│  Client  │────────────────────────>│ useCanvasStore│
│          │                          └──────┬────────┘
│          │                                 │
│          │                        2. Export canvas (PNG/JPEG)
│          │                                 │
│          │                        3. POST /api/instagram/publish
│          │                                 │
│          │                        ┌────────▼───────────┐
│          │                        │  Next.js API Route │
│          │                        └────────┬───────────┘
│          │                                 │
│          │                        4. Upload to Instagram
│          │                           via Graph API
│          │                                 │
│          │                        ┌────────▼───────────┐
│          │                        │ Instagram Graph API│
│          │                        │ POST /media         │
│          │                        └────────┬───────────┘
│          │                                 │
│          │                        5. Get media container ID
│          │                                 │
│          │                        6. POST /media_publish
│          │                                 │
│          │                        ┌────────▼───────────┐
│          │                        │ Instagram publishes│
│          │                        │ content to feed    │
│          │                        └────────┬───────────┘
│          │                                 │
│          │                        7. Store post metadata
│          │                                 │
│          │                        ┌────────▼───────────┐
│          │                        │  Supabase          │
│          │                        │  (published_posts) │
│          │                        └────────┬───────────┘
│          │                                 │
│          │<────────────────────────────────┘
│          │   8. Show success message
└──────────┘   9. Navigate to analytics
```

---

## Database Dependencies

### Supabase Tables

#### 1. `users` table
**Dependencies:**
- `auth.users` (Supabase Auth)
- `subscriptions` table (tier)

**Used By:**
- Authentication flow
- Profile management
- Subscription management

**RLS Policies:**
- Users can SELECT/UPDATE own row
- Admins can SELECT/UPDATE/DELETE all rows

---

#### 2. `projects` table
**Dependencies:**
- `users` table (owner_id foreign key)
- `templates` table (optional template_id)

**Used By:**
- Project CRUD operations
- Dashboard project list
- Canvas editor load/save

**RLS Policies:**
- Users can SELECT/INSERT/UPDATE/DELETE own projects
- Enterprise users can SELECT/UPDATE team projects
- Admins can SELECT/UPDATE/DELETE all projects

---

#### 3. `instagram_accounts` table
**Dependencies:**
- `users` table (owner_id foreign key)

**Used By:**
- Instagram OAuth connection
- Publishing flow
- Analytics insights

**RLS Policies:**
- Users can SELECT/INSERT/UPDATE/DELETE own accounts
- Admins can SELECT all accounts

---

#### 4. `ai_generations` table
**Dependencies:**
- `users` table (user_id foreign key)
- `projects` table (optional project_id)

**Used By:**
- AI generation tracking
- Billing/usage reports
- Tier limit enforcement

**RLS Policies:**
- Users can SELECT own generations
- Admins can SELECT all generations

---

#### 5. `published_posts` table
**Dependencies:**
- `users` table (user_id foreign key)
- `projects` table (project_id foreign key)
- `instagram_accounts` table (account_id foreign key)

**Used By:**
- Publishing history
- Analytics dashboard
- Engagement tracking

**RLS Policies:**
- Users can SELECT/INSERT/UPDATE own posts
- Admins can SELECT all posts

---

## API Dependencies

### Internal API Routes

#### Authentication APIs
- `POST /api/auth/signin` - Depends on Supabase Auth
- `POST /api/auth/signup` - Depends on Supabase Auth, SendGrid
- `POST /api/auth/signout` - Depends on Supabase Auth
- `POST /api/auth/reset-password` - Depends on Supabase Auth, SendGrid

---

#### Project APIs
- `GET /api/projects` - Depends on Supabase (SELECT)
- `POST /api/projects` - Depends on Supabase (INSERT)
- `PUT /api/projects/:id` - Depends on Supabase (UPDATE)
- `DELETE /api/projects/:id` - Depends on Supabase (DELETE)

---

#### AI APIs
- `POST /api/ai/generate-caption` - Depends on OpenAI GPT-4, Supabase (usage tracking)
- `POST /api/ai/generate-image` - Depends on OpenAI DALL-E 3, Supabase (usage tracking)

---

#### Instagram APIs
- `POST /api/instagram/connect` - Depends on Instagram OAuth, Supabase
- `POST /api/instagram/publish` - Depends on Instagram Graph API, Supabase
- `GET /api/instagram/insights` - Depends on Instagram Graph API

---

#### Subscription APIs
- `POST /api/subscriptions/create` - Depends on Stripe Checkout
- `POST /api/subscriptions/cancel` - Depends on Stripe API
- `POST /api/webhooks/stripe` - Depends on Stripe webhooks

---

## Frontend Dependencies

### NPM Dependencies (Key Packages)

```json
{
  "dependencies": {
    "next": "14.2.0",
    "react": "18.3.0",
    "react-dom": "18.3.0",
    "fabric": "6.0.2",
    "zustand": "4.5.0",
    "@supabase/supabase-js": "2.39.0",
    "openai": "4.28.0",
    "stripe": "14.15.0"
  },
  "devDependencies": {
    "@playwright/test": "1.42.0",
    "jest": "29.7.0",
    "@testing-library/react": "14.2.0",
    "typescript": "5.3.0"
  }
}
```

---

### Critical Dependencies

#### 1. Next.js 14
**Purpose:** React framework, App Router, SSR/SSG  
**Impact:** **CRITICAL** - Application framework  
**Version:** 14.2.0  
**Update Frequency:** Quarterly  
**Breaking Changes:** Major versions only  

---

#### 2. Fabric.js
**Purpose:** Canvas manipulation library  
**Impact:** **CRITICAL** - Canvas editor core  
**Version:** 6.0.2  
**Update Frequency:** As needed (stable)  
**Breaking Changes:** Major versions only  

---

#### 3. Zustand
**Purpose:** State management  
**Impact:** **HIGH** - Application state  
**Version:** 4.5.0  
**Update Frequency:** Quarterly  
**Breaking Changes:** Rare  

---

#### 4. Supabase JS SDK
**Purpose:** Database, auth, storage client  
**Impact:** **CRITICAL** - Backend integration  
**Version:** 2.39.0  
**Update Frequency:** Monthly  
**Breaking Changes:** Minor versions may have breaking changes  

---

### Dependency Security Scanning

**Tools:**
- `npm audit` - Run weekly
- Snyk - Continuous monitoring
- Dependabot - Automated PRs

**Policy:**
- Critical vulnerabilities: Patch within 24 hours
- High vulnerabilities: Patch within 7 days
- Medium vulnerabilities: Patch within 30 days
- Low vulnerabilities: Patch on next release

---

## Build & Deployment Dependencies

### Build Tools

#### 1. Next.js Build
**Command:** `npm run build`  
**Dependencies:**
- TypeScript compiler
- Webpack (bundled with Next.js)
- PostCSS (Tailwind CSS)
- SWC (JavaScript compiler)

**Outputs:**
- `.next/` directory (production build)
- Static pages (SSG)
- Server components
- API routes

---

#### 2. Vercel Deployment
**Platform:** Vercel  
**Trigger:** Git push to `main` branch  
**Dependencies:**
- GitHub integration
- Environment variables
- Build cache
- Edge network

**Deployment Steps:**
1. Git push triggers webhook
2. Vercel clones repository
3. Installs dependencies (`npm ci`)
4. Runs build (`npm run build`)
5. Deploys to edge network
6. Invalidates CDN cache
7. Runs post-deployment tests

---

### CI/CD Pipeline

**GitHub Actions Workflow:**
```yaml
name: CI/CD Pipeline
on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    - Install dependencies
    - Type check
    - Lint
    - Unit tests
    - E2E smoke tests

  deploy:
    - Build production
    - Deploy to Vercel
    - Run post-deployment tests
    - Notify Slack
```

---

## Testing Dependencies

### Unit Testing Stack

**Framework:** Jest  
**Dependencies:**
- `jest` (test runner)
- `@testing-library/react` (React testing)
- `@testing-library/jest-dom` (DOM matchers)
- `jest-environment-jsdom` (browser environment)

**Mocking:**
- Supabase client
- OpenAI API
- Instagram API
- Stripe SDK

---

### E2E Testing Stack

**Framework:** Playwright  
**Dependencies:**
- `@playwright/test` (test runner)
- Chromium, Firefox, WebKit browsers
- `axe-playwright` (accessibility testing)
- `playwright-lighthouse` (performance testing)

**Test Environments:**
- Local: http://localhost:3060
- Staging: https://bloomly-staging.vercel.app
- Production: https://bloomly.io (smoke tests only)

---

### Performance Testing Stack

**Framework:** Artillery  
**Dependencies:**
- `artillery` (load testing)
- `artillery-plugin-metrics-by-endpoint` (metrics)

**Scenarios:**
- 50 concurrent users on landing page
- 20 concurrent users creating projects
- 10 concurrent users generating AI content

---

## Summary

**External Dependencies:**
- ✅ 6 external services (4 critical, 2 non-critical)
- ✅ 100% test coverage for critical integrations
- ✅ Monitoring and alerting for all services
- ✅ Fallback strategies for non-critical services

**Internal Dependencies:**
- ✅ 5 Supabase tables with RLS policies
- ✅ 15+ API routes with authentication
- ✅ 3 Zustand stores for state management
- ✅ 10+ reusable React components

**Test Coverage:**
- ✅ Unit tests mock all external dependencies
- ✅ E2E tests use staging external services
- ✅ Integration tests verify service interactions
- ✅ Performance tests validate service latency

**Security:**
- ✅ Weekly npm audit for vulnerabilities
- ✅ Continuous Snyk monitoring
- ✅ Dependabot automated PRs
- ✅ Critical vulnerability SLA: 24 hours

---

**Document Owner:** Engineering Lead  
**Last Updated:** January 2025  
**Next Review:** April 2025
