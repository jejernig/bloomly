# Test Implementation & Verification Plan

**Project:** Bloomly - AI-Powered Instagram Content Creator
**Purpose:** Comprehensive plan to implement and verify all 14 pages against test documentation
**Total Test Files:** 140 (10 per page)
**Status:** 📋 Planning Phase

---

## Quick Reference

| # | Page | Status | Files | Priority | Complexity |
|---|------|--------|-------|----------|------------|
| 1 | [Landing](#1-landing-page) | ⏸️ Not Started | 10/10 | 🔴 Critical | Medium |
| 2 | [Sign In](#2-sign-in-page) | ⏸️ Not Started | 10/10 | 🔴 Critical | Low |
| 3 | [Sign Up](#3-sign-up-page) | ⏸️ Not Started | 10/10 | 🔴 Critical | Medium |
| 4 | [Dashboard](#4-dashboard-page) | ⏸️ Not Started | 10/10 | 🔴 Critical | High |
| 5 | [Canvas Editor](#5-canvas-editor-page) | ⏸️ Not Started | 10/10 | 🔴 Critical | Very High |
| 6 | [Projects](#6-projects-page) | ⏸️ Not Started | 10/10 | 🟡 High | Medium |
| 7 | [Templates](#7-templates-page) | ⏸️ Not Started | 10/10 | 🟡 High | Medium |
| 8 | [Settings](#8-settings-page) | ⏸️ Not Started | 10/10 | 🟡 High | High |
| 9 | [Analytics](#9-analytics-page) | ⏸️ Not Started | 10/10 | 🟢 Medium | High |
| 10 | [Forgot Password](#10-forgot-password-page) | ⏸️ Not Started | 10/10 | 🟡 High | Low |
| 11 | [Reset Password](#11-reset-password-page) | ⏸️ Not Started | 10/10 | 🟡 High | Low |
| 12 | [Instagram Connect](#12-instagram-connect-page) | ⏸️ Not Started | 10/10 | 🔴 Critical | High |
| 13 | [Terms of Service](#13-terms-of-service-page) | ⏸️ Not Started | 10/10 | 🔴 Critical | Low |
| 14 | [Privacy Policy](#14-privacy-policy-page) | ⏸️ Not Started | 10/10 | 🔴 Critical | Low |

---

## Implementation Order (Recommended)

### Phase 1: Foundation (Week 1-2)
1. **Terms of Service** - Static legal page, no auth required
2. **Privacy Policy** - Static legal page, no auth required
3. **Landing Page** - Marketing page with CTA flows
4. **Sign In** - Core authentication entry point
5. **Sign Up** - User onboarding with email verification

### Phase 2: Core Features (Week 3-5)
6. **Forgot Password** - Password recovery flow
7. **Reset Password** - Password reset completion
8. **Dashboard** - Main application hub (protected)
9. **Projects** - Project management (protected)
10. **Templates** - Template library (protected)

### Phase 3: Advanced Features (Week 6-8)
11. **Canvas Editor** - Complex design tool (protected)
12. **Instagram Connect** - OAuth integration (protected)
13. **Settings** - User preferences and account management (protected)
14. **Analytics** - Performance metrics (protected)

---

## 1. Landing Page

**URL:** `/`
**Auth:** Public (redirect to dashboard if authenticated)
**Test Files:** `docs/test_cases/landing/`

### What Needs to Be Implemented

#### Core Features
- **Hero Section** - Headline, subheadline, CTA buttons (Sign Up, Get Started)
- **Value Propositions** - 3 key benefits with icons (AI-Powered, Instagram Integration, Time Saving)
- **Social Proof** - Customer testimonials (3 testimonials with ratings)
- **Feature Showcase** - 6 key features with descriptions and icons
- **Pricing Tiers** - Free, Professional ($29/mo), Enterprise ($99/mo) with feature comparison
- **FAQ Section** - 8 common questions with collapsible answers
- **Footer** - Links to Terms, Privacy, social media, contact

#### Technical Requirements
- **Responsive Design:** 320px (mobile) → 2560px (desktop)
- **Performance:** LCP <2.5s, FID <100ms, CLS <0.1
- **SEO:** Meta tags, Open Graph, JSON-LD structured data, sitemap
- **Accessibility:** WCAG 2.2 AA, keyboard navigation, screen reader support
- **CTAs:** Sign Up redirects to `/auth/signup`, Sign In to `/auth/signin`

#### Implementation Steps
1. Create `src/app/page.tsx` with Next.js 14 App Router
2. Build responsive hero section with Tailwind CSS
3. Add value proposition cards with Lucide icons
4. Implement testimonial carousel with autoplay
5. Create feature grid with hover animations
6. Build pricing comparison table with tier highlights
7. Add FAQ accordion with smooth expand/collapse
8. Create footer with social links and legal pages
9. Add meta tags, Open Graph, JSON-LD for SEO
10. Test on mobile (375px), tablet (768px), desktop (1920px)

#### Verification Checklist
- [ ] All 15 green path tests pass (hero loads, CTAs work, testimonials visible)
- [ ] 20 edge cases handled (image failures, slow load, broken links)
- [ ] 19 navigation tests pass (all entry/exit points work)
- [ ] 5 role-based tests pass (auth redirect, guest CTA visibility)
- [ ] 19 UI validation tests pass (responsive, contrast, touch targets ≥44px)
- [ ] 12 backend integration tests pass (API endpoints, email capture)
- [ ] 18 performance tests pass (Core Web Vitals, bundle <200KB)
- [ ] 18 security tests pass (XSS prevention, CSRF, security headers)
- [ ] 23 data validation tests pass (email format, schema validation)

---

## 2. Sign In Page

**URL:** `/auth/signin`
**Auth:** Public (redirect to dashboard if already authenticated)
**Test Files:** `docs/test_cases/signin/`

### What Needs to Be Implemented

#### Core Features
- **Email/Password Form** - Input validation, error messages, loading states
- **Remember Me Checkbox** - 30-day session vs 24-hour session
- **Sign In Button** - Disabled during submission, loading spinner
- **Forgot Password Link** - Navigate to `/auth/forgot-password`
- **Sign Up Link** - Navigate to `/auth/signup`
- **Social OAuth** - Google OAuth (optional future feature)
- **Error Handling** - Invalid credentials, rate limiting, network errors

#### Technical Requirements
- **Authentication:** Supabase Auth with email/password
- **Session Management:** httpOnly, secure, SameSite=Lax cookies
- **Rate Limiting:** 5 failed attempts per hour, then CAPTCHA
- **Security Headers:** CSP, HSTS, X-Frame-Options
- **Accessibility:** WCAG 2.2 AA, ARIA labels, keyboard navigation
- **Performance:** LCP <2.5s, form submission <1s

#### Implementation Steps
1. Create `src/app/auth/signin/page.tsx`
2. Build email/password form with validation (email format, password min 8 chars)
3. Integrate Supabase `signInWithPassword()` API
4. Implement "Remember Me" checkbox (7 vs 30 days)
5. Add forgot password link to `/auth/forgot-password`
6. Add sign up link to `/auth/signup`
7. Implement error toast notifications (invalid credentials, network error)
8. Add rate limiting (5 attempts/hour) with CAPTCHA fallback
9. Set up session cookies (httpOnly, secure, SameSite)
10. Add loading states and disabled button during submission

#### Verification Checklist
- [ ] 15 green path tests pass (successful sign in, redirect to dashboard)
- [ ] 20 edge cases handled (invalid email, wrong password, network error)
- [ ] 19 navigation tests pass (forgot password, sign up, back button)
- [ ] 14 role-based tests pass (already authenticated redirect)
- [ ] 18 UI validation tests pass (form validation, touch targets)
- [ ] 10 backend integration tests pass (Supabase Auth API)
- [ ] 18 performance tests pass (form submission <1s)
- [ ] 18 security tests pass (session cookies, rate limiting, XSS prevention)
- [ ] 24 data validation tests pass (email format, password validation)

---

## 3. Sign Up Page

**URL:** `/auth/signup`
**Auth:** Public (redirect to dashboard if already authenticated)
**Test Files:** `docs/test_cases/signup/`

### What Needs to Be Implemented

#### Core Features
- **Registration Form** - Name, email, password, confirm password
- **Password Strength Meter** - Weak/Medium/Strong indicator
- **Terms Acceptance Checkbox** - Link to `/terms`, required before signup
- **Privacy Policy Checkbox** - Link to `/privacy`, required before signup
- **Sign Up Button** - Disabled until valid, loading spinner during submission
- **Email Verification** - Send verification email, show "Check your email" message
- **Sign In Link** - Navigate to `/auth/signin`
- **Error Handling** - Email already exists, weak password, network errors

#### Technical Requirements
- **Authentication:** Supabase Auth `signUp()` with email verification
- **Password Requirements:** Min 8 chars, 1 uppercase, 1 lowercase, 1 number
- **Email Verification:** Send email with magic link to `/auth/callback`
- **Session Management:** Auto sign-in after email verification
- **Rate Limiting:** 3 signup attempts per hour per IP
- **Security:** Password hashing (bcrypt cost 12), CSRF tokens
- **Accessibility:** WCAG 2.2 AA, form validation, error announcements

#### Implementation Steps
1. Create `src/app/auth/signup/page.tsx`
2. Build registration form (name, email, password, confirm password)
3. Add password strength meter (zxcvbn library)
4. Implement real-time validation (email format, password match)
5. Add terms/privacy checkboxes with links
6. Integrate Supabase `signUp()` with email verification
7. Create email verification template (Supabase email templates)
8. Implement `/auth/callback` route for email confirmation
9. Add error handling (email exists, weak password)
10. Set up rate limiting (3 attempts/hour)

#### Verification Checklist
- [ ] 15 green path tests pass (successful signup, email verification sent)
- [ ] 22 edge cases handled (email exists, password mismatch, weak password)
- [ ] 19 navigation tests pass (sign in link, terms/privacy links)
- [ ] 14 role-based tests pass (already authenticated redirect)
- [ ] 20 UI validation tests pass (password strength, form validation)
- [ ] 12 backend integration tests pass (Supabase Auth, email service)
- [ ] 18 performance tests pass (form submission <2s)
- [ ] 20 security tests pass (password hashing, email verification, rate limiting)
- [ ] 25 data validation tests pass (email format, password strength, terms acceptance)

---

## 4. Dashboard Page

**URL:** `/dashboard`
**Auth:** Required (protected route)
**Test Files:** `docs/test_cases/dashboard/`

### What Needs to Be Implemented

#### Core Features
- **Dashboard Overview Stats** - Posts Created (24, +12%), Engagement Rate (4.2%, +8%), Followers (2.4K, +15%), AI Generations Used (18/100)
- **Recent Projects** - 3 most recent projects with thumbnails, titles, last updated
- **Quick Actions** - Create New Post, Browse Templates, Connect Instagram, View Analytics
- **Usage Stats** - AI Generations (18/100), Projects (2/3), Instagram Accounts (1/1) with progress bars
- **Activity Feed** - Recent activities (post published, template used, Instagram connected)
- **Popular Templates** - 4 featured templates with preview images

#### Technical Requirements
- **Data Fetching:** Server-side rendering (SSR) with Supabase RLS
- **Caching:** SWR (stale-while-revalidate) 30-second cache
- **Real-time Updates:** Supabase realtime subscriptions for activity feed
- **Performance:** LCP <2.5s, API response <1s
- **Responsive:** Mobile (single column), Tablet (2 column), Desktop (3 column grid)
- **Accessibility:** WCAG 2.2 AA, screen reader announcements for stats

#### Implementation Steps
1. Create `src/app/dashboard/page.tsx` with server component
2. Build dashboard stats API (`/api/dashboard-stats`)
3. Fetch user stats from Supabase (posts, engagement, followers, AI usage)
4. Create stat cards with change indicators (+12%, +8%)
5. Fetch recent projects (top 3 by `updatedAt DESC`)
6. Build project cards with thumbnails and metadata
7. Add quick action buttons (Create Post, Browse Templates, etc.)
8. Create usage stats with progress bars (AI 18/100, Projects 2/3)
9. Implement activity feed with real-time Supabase subscription
10. Fetch popular templates (4 featured templates)

#### Verification Checklist
- [ ] 15 green path tests pass (dashboard loads, stats display, projects visible)
- [ ] 20 edge cases handled (no projects, API errors, loading states)
- [ ] 19 navigation tests pass (quick actions, project links)
- [ ] 15 role-based tests pass (tier-based limits, free/pro/enterprise features)
- [ ] 19 UI validation tests pass (responsive grid, progress bars)
- [ ] 14 backend integration tests pass (dashboard stats API, projects API)
- [ ] 18 performance tests pass (LCP <2.5s, SWR caching)
- [ ] 18 security tests pass (RLS, session validation, XSS prevention)
- [ ] 25 data validation tests pass (stat ranges, date formatting)

---

## 5. Canvas Editor Page

**URL:** `/editor?project={id}` or `/editor?template={id}`
**Auth:** Required (protected route)
**Test Files:** `docs/test_cases/editor/`

### What Needs to Be Implemented

#### Core Features
- **Canvas Area** - Fabric.js 6.0.2 canvas (1080x1080px Instagram square)
- **Toolbar** - Add Text, Add Image, Add Shape, Undo/Redo, Zoom, Export
- **Properties Panel** - Font, size, color, alignment, opacity, rotation
- **Layers Panel** - Object list with drag-to-reorder, visibility toggles
- **AI Panel** - GPT-4 caption generation, DALL-E 3 image generation
- **Auto-Save** - 30-second intervals to Supabase
- **History Management** - 20-step undo/redo with command pattern
- **Mobile Touch** - Pinch-to-zoom, pan gestures, touch-optimized controls
- **Export** - PNG/JPEG with Instagram dimensions (1080x1080, 1080x1350)

#### Technical Requirements
- **Canvas Library:** Fabric.js 6.0.2 with tiered performance optimization
- **State Management:** Zustand `useCanvasStore` (1100+ lines)
- **Performance Tiers:** <10 objects (full features) → 100+ objects (aggressive optimizations)
- **Device Profiling:** Auto-detect high/medium/low-end devices
- **AI Integration:** OpenAI GPT-4 API for captions, DALL-E 3 for images
- **Auto-Save:** 30-second intervals with optimistic UI
- **Mobile Support:** Touch gestures, responsive toolbar
- **Export Quality:** PNG 100%, JPEG 90%

#### Implementation Steps
1. Create `src/app/editor/page.tsx` with dynamic imports (Fabric.js client-side)
2. Initialize Fabric.js canvas (1080x1080px)
3. Build Zustand `useCanvasStore` with 20-step history
4. Implement tiered performance optimization system
5. Add toolbar with text/image/shape tools
6. Create properties panel with font controls
7. Build layers panel with drag-to-reorder
8. Integrate OpenAI GPT-4 caption generation
9. Integrate DALL-E 3 image generation
10. Implement auto-save (30s intervals to Supabase)
11. Add mobile touch gestures (pinch-to-zoom, pan)
12. Create export functionality (PNG/JPEG, Instagram dimensions)

#### Verification Checklist
- [ ] 15 green path tests pass (canvas loads, add objects, undo/redo)
- [ ] 22 edge cases handled (100+ objects, mobile gestures, export errors)
- [ ] 19 navigation tests pass (project/template loading via URL params)
- [ ] 15 role-based tests pass (AI generations tier limits)
- [ ] 20 UI validation tests pass (responsive toolbar, touch targets)
- [ ] 14 backend integration tests pass (auto-save API, AI APIs)
- [ ] 20 performance tests pass (60fps rendering, <2s load, tiered optimizations)
- [ ] 18 security tests pass (canvas data sanitization, XSS prevention)
- [ ] 25 data validation tests pass (canvas state schema, AI response validation)

---

## 6. Projects Page

**URL:** `/projects`
**Auth:** Required (protected route)
**Test Files:** `docs/test_cases/projects/`

### What Needs to Be Implemented

#### Core Features
- **Project Grid** - All user projects with thumbnails, titles, last updated
- **Search Bar** - Filter projects by title (debounced 300ms)
- **Sort Dropdown** - Last Updated, Created Date, Title (A-Z)
- **Filter Dropdown** - All, Published, Draft, Scheduled
- **Create New Button** - Navigate to `/editor` (blank canvas)
- **Project Cards** - Thumbnail, title, status badge, last updated, actions menu
- **Actions Menu** - Edit, Duplicate, Delete, Publish to Instagram
- **Pagination** - 12 projects per page with load more button
- **Empty State** - "No projects yet" with CTA to create first project

#### Technical Requirements
- **Data Fetching:** Server-side rendering with pagination
- **Real-time Updates:** Supabase realtime for new projects
- **Search:** Client-side filtering with debounce
- **Tier Limits:** Free (3 projects), Professional (50), Enterprise (unlimited)
- **Performance:** Load 12 projects in <1s
- **Responsive:** Mobile (1 column), Tablet (2 columns), Desktop (3 columns)
- **Accessibility:** WCAG 2.2 AA, keyboard navigation for actions menu

#### Implementation Steps
1. Create `src/app/projects/page.tsx` with server component
2. Build projects API (`/api/projects?sort=updatedAt:desc&limit=12`)
3. Fetch user projects from Supabase with pagination
4. Create project card component with thumbnail and metadata
5. Add search bar with 300ms debounce
6. Implement sort dropdown (updatedAt, createdAt, title)
7. Add filter dropdown (all, published, draft, scheduled)
8. Build actions menu (edit, duplicate, delete, publish)
9. Create "Create New" button → `/editor`
10. Add empty state for new users
11. Implement pagination with "Load More" button
12. Set up real-time Supabase subscription for new projects

#### Verification Checklist
- [ ] 15 green path tests pass (projects load, search works, actions menu functional)
- [ ] 20 edge cases handled (no projects, delete confirmation, duplicate errors)
- [ ] 19 navigation tests pass (create new, edit project, pagination)
- [ ] 15 role-based tests pass (tier limits: Free 3, Pro 50, Enterprise unlimited)
- [ ] 19 UI validation tests pass (responsive grid, card layout)
- [ ] 12 backend integration tests pass (projects API, delete/duplicate)
- [ ] 18 performance tests pass (12 projects load <1s)
- [ ] 18 security tests pass (RLS, user can only see own projects)
- [ ] 24 data validation tests pass (project schema, thumbnail URLs)

---

## 7. Templates Page

**URL:** `/templates`
**Auth:** Required (protected route)
**Test Files:** `docs/test_cases/templates/`

### What Needs to Be Implemented

#### Core Features
- **Template Grid** - All available templates with preview images
- **Category Filter** - All, Fashion, Promotions, Events, Announcements
- **Search Bar** - Filter templates by title/category (debounced 300ms)
- **Template Cards** - Preview image, title, category badge, "Use Template" button
- **Use Template Button** - Navigate to `/editor?template={id}`
- **Featured Section** - 4 featured templates at top
- **Pagination** - 12 templates per page with load more
- **Preview Modal** - Click card to see larger preview with details

#### Technical Requirements
- **Data Fetching:** Static Site Generation (SSG) with ISR (revalidate 1 hour)
- **Image Optimization:** Next.js Image component with Cloudinary CDN
- **Search:** Client-side filtering with fuzzy search
- **Performance:** LCP <2.5s, lazy load images below fold
- **Responsive:** Mobile (1 column), Tablet (2 columns), Desktop (3 columns)
- **Accessibility:** WCAG 2.2 AA, keyboard navigation for modal

#### Implementation Steps
1. Create `src/app/templates/page.tsx` with SSG
2. Build templates API (`/api/templates?featured=true`)
3. Fetch templates from Supabase (public templates table)
4. Create template card component with preview image
5. Add category filter dropdown (fashion, promotions, events, etc.)
6. Implement search bar with 300ms debounce
7. Build featured section (top 4 templates)
8. Add "Use Template" button → `/editor?template={id}`
9. Create preview modal with larger image and details
10. Implement pagination with "Load More" button
11. Optimize images with Next.js Image and Cloudinary

#### Verification Checklist
- [ ] 15 green path tests pass (templates load, search works, use template)
- [ ] 20 edge cases handled (no templates, image load errors, modal close)
- [ ] 19 navigation tests pass (use template, category filter, preview modal)
- [ ] 14 role-based tests pass (all tiers have access to templates)
- [ ] 19 UI validation tests pass (responsive grid, image aspect ratio)
- [ ] 10 backend integration tests pass (templates API, template load)
- [ ] 18 performance tests pass (LCP <2.5s, lazy load images)
- [ ] 18 security tests pass (public templates accessible, no user data exposure)
- [ ] 22 data validation tests pass (template schema, image URLs)

---

## 8. Settings Page

**URL:** `/settings`
**Auth:** Required (protected route)
**Test Files:** `docs/test_cases/settings/`

### What Needs to Be Implemented

#### Core Features
- **Profile Section** - Name, email, profile picture upload
- **Account Security** - Change password, 2FA (future feature)
- **Subscription Management** - Current tier, upgrade/downgrade, billing history
- **Instagram Accounts** - Connected accounts list, connect new, disconnect
- **Notification Preferences** - Email, push, in-app notification toggles
- **Data & Privacy** - Export data (JSON), delete account (30-day grace period)
- **Appearance** - Theme (light/dark/auto), language (future feature)
- **Danger Zone** - Delete account button with confirmation modal

#### Technical Requirements
- **Data Fetching:** Server-side rendering with Supabase RLS
- **Profile Update:** PATCH `/api/user/profile` with optimistic UI
- **Image Upload:** Cloudinary direct upload with signed URLs
- **Stripe Integration:** Subscription management via Stripe Customer Portal
- **Data Export:** Generate JSON export of all user data (GDPR compliance)
- **Account Deletion:** 30-day soft delete, then permanent
- **Performance:** Form submission <1s, image upload <3s
- **Accessibility:** WCAG 2.2 AA, form validation, ARIA live regions

#### Implementation Steps
1. Create `src/app/settings/page.tsx` with tabs layout
2. Build profile section (name, email, profile picture)
3. Integrate Cloudinary image upload for profile picture
4. Add change password form (current password, new password, confirm)
5. Create subscription management section with Stripe integration
6. Build Instagram accounts section (list, connect, disconnect)
7. Add notification preferences toggles (email, push, in-app)
8. Implement data export (generate JSON of all user data)
9. Add delete account button with 2-step confirmation
10. Create theme toggle (light/dark/auto)

#### Verification Checklist
- [ ] 15 green path tests pass (profile update, password change, tier upgrade)
- [ ] 22 edge cases handled (weak password, image too large, Stripe errors)
- [ ] 19 navigation tests pass (tabs navigation, Stripe portal)
- [ ] 16 role-based tests pass (tier-based features, free/pro/enterprise limits)
- [ ] 20 UI validation tests pass (form validation, toggle switches)
- [ ] 14 backend integration tests pass (profile API, Stripe API, data export)
- [ ] 18 performance tests pass (form submission <1s, image upload <3s)
- [ ] 20 security tests pass (password validation, 2FA, account deletion confirmation)
- [ ] 26 data validation tests pass (email format, password strength, image file types)

---

## 9. Analytics Page

**URL:** `/analytics`
**Auth:** Required (protected route, Professional+ tier)
**Test Files:** `docs/test_cases/analytics/`

### What Needs to Be Implemented

#### Core Features
- **Overview Stats** - Total Posts (24), Total Likes (1.2K), Total Comments (342), Engagement Rate (4.2%)
- **Performance Chart** - Line chart with likes/comments/engagement over time (last 30 days)
- **Top Posts** - 5 best-performing posts with thumbnails and metrics
- **Engagement Breakdown** - Pie chart (likes 65%, comments 20%, shares 10%, saves 5%)
- **Date Range Selector** - Last 7 days, 30 days, 90 days, All time
- **Export CSV** - Download analytics data as CSV
- **Instagram Insights** - Follower growth, reach, impressions (from Instagram API)
- **Tier Upgrade CTA** - Show for Free tier users (Analytics requires Professional)

#### Technical Requirements
- **Data Fetching:** Server-side rendering with caching (1 hour)
- **Chart Library:** Recharts for React (line chart, pie chart)
- **Instagram API:** Fetch insights from Instagram Graph API
- **Date Filtering:** Filter metrics by date range
- **CSV Export:** Generate CSV from analytics data
- **Tier Gate:** Redirect Free users to upgrade page
- **Performance:** Chart renders in <2s, API response <1s
- **Accessibility:** WCAG 2.2 AA, chart descriptions, keyboard navigation

#### Implementation Steps
1. Create `src/app/analytics/page.tsx` with tier gate (Professional+)
2. Build analytics API (`/api/analytics?range=30d`)
3. Fetch post metrics from Supabase (likes, comments, engagement)
4. Create overview stats cards (total posts, likes, comments, engagement)
5. Integrate Recharts for performance line chart (last 30 days)
6. Build top posts section (5 best by engagement)
7. Add engagement breakdown pie chart
8. Implement date range selector (7d, 30d, 90d, all)
9. Create CSV export functionality
10. Fetch Instagram insights (follower growth, reach, impressions)
11. Add tier upgrade CTA for Free users

#### Verification Checklist
- [ ] 15 green path tests pass (analytics load, chart displays, CSV export)
- [ ] 20 edge cases handled (no data, chart errors, Instagram API failures)
- [ ] 19 navigation tests pass (date range, tier upgrade CTA)
- [ ] 15 role-based tests pass (Free tier blocked, Pro/Enterprise access)
- [ ] 19 UI validation tests pass (chart responsiveness, legend visibility)
- [ ] 12 backend integration tests pass (analytics API, Instagram Graph API)
- [ ] 18 performance tests pass (chart render <2s, API response <1s)
- [ ] 18 security tests pass (tier gate, RLS, Instagram token security)
- [ ] 24 data validation tests pass (metric ranges, date formatting)

---

## 10. Forgot Password Page

**URL:** `/auth/forgot-password`
**Auth:** Public
**Test Files:** `docs/test_cases/forgot-password/`

### What Needs to Be Implemented

#### Core Features
- **Email Input** - Single email field with validation
- **Send Reset Link Button** - Disabled until valid email, loading state
- **Success Message** - "Check your email" with instructions
- **Resend Link** - 60-second cooldown before resend
- **Back to Sign In Link** - Navigate to `/auth/signin`
- **Error Handling** - Email not found, network errors, rate limiting

#### Technical Requirements
- **Authentication:** Supabase Auth `resetPasswordForEmail()`
- **Email Service:** Send password reset email with magic link
- **Rate Limiting:** 3 reset attempts per hour per email
- **Reset Link Expiry:** 1 hour expiration
- **Security:** CSRF tokens, secure email links
- **Performance:** Email sent in <2s
- **Accessibility:** WCAG 2.2 AA, form validation, error announcements

#### Implementation Steps
1. Create `src/app/auth/forgot-password/page.tsx`
2. Build email input form with validation
3. Integrate Supabase `resetPasswordForEmail()`
4. Create email template with reset link (Supabase email templates)
5. Add "Send Reset Link" button with loading state
6. Show success message "Check your email"
7. Implement 60-second cooldown before resend
8. Add "Back to Sign In" link to `/auth/signin`
9. Handle errors (email not found, network error)
10. Set up rate limiting (3 attempts/hour)

#### Verification Checklist
- [ ] 15 green path tests pass (email sent, success message, resend works)
- [ ] 20 edge cases handled (invalid email, email not found, resend cooldown)
- [ ] 19 navigation tests pass (back to sign in, reset link click)
- [ ] 14 role-based tests pass (authenticated user redirect)
- [ ] 18 UI validation tests pass (form validation, button states)
- [ ] 10 backend integration tests pass (Supabase Auth API, email service)
- [ ] 18 performance tests pass (email sent <2s)
- [ ] 18 security tests pass (rate limiting, CSRF, link expiry)
- [ ] 22 data validation tests pass (email format, reset token validation)

---

## 11. Reset Password Page

**URL:** `/auth/reset-password?token={token}`
**Auth:** Public (requires valid reset token)
**Test Files:** `docs/test_cases/reset-password/`

### What Needs to Be Implemented

#### Core Features
- **New Password Input** - Password field with validation
- **Confirm Password Input** - Must match new password
- **Password Strength Meter** - Weak/Medium/Strong indicator
- **Reset Password Button** - Disabled until valid, loading state
- **Success Message** - "Password reset successful" → redirect to sign in
- **Token Validation** - Invalid/expired token shows error
- **Error Handling** - Token expired, network errors, validation errors

#### Technical Requirements
- **Authentication:** Supabase Auth `updateUser()` with reset token
- **Password Requirements:** Min 8 chars, 1 uppercase, 1 lowercase, 1 number
- **Token Validation:** Verify token from URL query parameter
- **Token Expiry:** 1 hour expiration (enforced by Supabase)
- **Security:** Password hashing (bcrypt cost 12), CSRF tokens
- **Performance:** Password reset in <1s
- **Accessibility:** WCAG 2.2 AA, password visibility toggle

#### Implementation Steps
1. Create `src/app/auth/reset-password/page.tsx`
2. Extract reset token from URL query parameter (`?token=...`)
3. Validate token with Supabase (check expiry)
4. Build password reset form (new password, confirm password)
5. Add password strength meter (zxcvbn library)
6. Implement real-time validation (password match, strength)
7. Integrate Supabase `updateUser()` with reset token
8. Add "Reset Password" button with loading state
9. Show success message and redirect to `/auth/signin`
10. Handle errors (token expired, invalid token, weak password)

#### Verification Checklist
- [ ] 15 green path tests pass (password reset, redirect to sign in)
- [ ] 20 edge cases handled (token expired, password mismatch, weak password)
- [ ] 19 navigation tests pass (token validation, redirect after success)
- [ ] 14 role-based tests pass (authenticated user redirect)
- [ ] 18 UI validation tests pass (password strength, form validation)
- [ ] 10 backend integration tests pass (Supabase Auth API, token validation)
- [ ] 18 performance tests pass (password reset <1s)
- [ ] 18 security tests pass (token expiry, password hashing, CSRF)
- [ ] 23 data validation tests pass (password strength, token format)

---

## 12. Instagram Connect Page

**URL:** `/instagram/connect`
**Auth:** Required (protected route)
**Test Files:** `docs/test_cases/instagram-connect/`

### What Needs to Be Implemented

#### Core Features
- **Instructions Section** - Steps to connect Instagram Business account
- **Connect Instagram Button** - Initiate OAuth flow (Instagram Graph API)
- **Connected Accounts List** - Account username, profile picture, follower count, token status
- **Disconnect Button** - Remove Instagram connection with confirmation
- **Account Status** - Token valid (green), expired (yellow), error (red)
- **Requirements Notice** - Must have Instagram Business account, not Personal
- **Tier Limit Notice** - Free (1 account), Professional (3), Enterprise (unlimited)
- **OAuth Callback Handler** - `/instagram/callback` to exchange code for token

#### Technical Requirements
- **OAuth Flow:** Instagram Graph API OAuth 2.0
- **Scopes:** `instagram_basic`, `instagram_content_publish`, `pages_read_engagement`
- **Token Storage:** Encrypted in Supabase (60-day expiry)
- **Token Refresh:** Auto-refresh tokens before expiry
- **API Integration:** Facebook Graph API for Instagram Business
- **Tier Limits:** Free (1), Professional (3), Enterprise (unlimited)
- **Performance:** OAuth redirect <2s, callback processing <3s
- **Accessibility:** WCAG 2.2 AA, clear instructions, error messages

#### Implementation Steps
1. Create `src/app/instagram/connect/page.tsx` with tier gate
2. Build instructions section (connect Instagram Business account)
3. Add "Connect Instagram" button → initiate OAuth flow
4. Set up Instagram OAuth redirect URL (Facebook App Dashboard)
5. Create `/instagram/callback` route to exchange code for token
6. Store encrypted token in Supabase with expiry timestamp
7. Build connected accounts list (username, profile pic, followers)
8. Add disconnect button with 2-step confirmation
9. Display account status (valid, expired, error)
10. Implement token refresh (auto-refresh before 60-day expiry)
11. Show tier limit notice (Free 1, Pro 3, Enterprise unlimited)

#### Verification Checklist
- [ ] 15 green path tests pass (OAuth flow, account connected, token stored)
- [ ] 20 edge cases handled (OAuth cancel, token expired, API errors)
- [ ] 19 navigation tests pass (OAuth redirect, callback, disconnect)
- [ ] 14 role-based tests pass (tier limits: Free 1, Pro 3, Enterprise unlimited)
- [ ] 18 UI validation tests pass (instructions clear, button states)
- [ ] 12 backend integration tests pass (Instagram Graph API, token storage)
- [ ] 18 performance tests pass (OAuth redirect <2s, callback <3s)
- [ ] 18 security tests pass (OAuth state parameter, token encryption, CSRF)
- [ ] 24 data validation tests pass (token expiry, follower count, account data)

---

## 13. Terms of Service Page

**URL:** `/terms`
**Auth:** Public (no authentication required - legal requirement)
**Test Files:** `docs/test_cases/terms/`

### What Needs to Be Implemented

#### Core Features
- **Header Section** - Title, version number (v2.1), last updated, effective date
- **Table of Contents (TOC)** - 11 section links with smooth scroll and active highlighting
- **11 Legal Sections** - Introduction, Account Terms, Service Description, User Responsibilities, Subscription & Billing, Intellectual Property, Limitation of Liability, Privacy & Data, Modifications, Dispute Resolution, Contact
- **Print Button** - Trigger browser print dialog
- **Download PDF Button** - Generate PDF via `/api/terms/pdf`
- **Version History Link** - View previous versions (v2.0, v1.5, v1.0)
- **Return Home Link** - Navigate to landing page
- **Contact Email Links** - legal@bloomly.io, support@bloomly.io

#### Technical Requirements
- **Static Site Generation (SSG):** Next.js with ISR (revalidate 1 hour)
- **Database:** Supabase `terms` table (public access via RLS)
- **Version Tracking:** Current v2.1, history accessible via `?version=v2.0`
- **Print CSS:** Hide navigation, optimize for print layout
- **PDF Generation:** Puppeteer or Playwright server-side (< 3s, <500KB)
- **Performance:** LCP <2.0s, bundle <100KB
- **Accessibility:** WCAG 2.2 AA, TOC keyboard navigation, screen reader support
- **SEO:** Meta tags, Open Graph, JSON-LD structured data

#### Implementation Steps
1. Create `src/app/terms/page.tsx` with SSG
2. Build terms API (`/api/terms` for current, `/api/terms/versions/{version}` for history)
3. Fetch terms from Supabase `terms` table (version, content, effectiveDate)
4. Create header section (title, version, last updated, effective date)
5. Build interactive TOC with smooth scroll and active section highlighting
6. Render 11 legal sections with proper heading hierarchy (H2)
7. Add print button to trigger `window.print()`
8. Create PDF generation API (`/api/terms/pdf`) with Puppeteer
9. Add version history link and load specific version via URL parameter
10. Create print CSS (`@media print`) to hide nav and optimize layout
11. Add contact email links (legal@bloomly.io, support@bloomly.io)

#### Verification Checklist
- [ ] 15 green path tests pass (terms load, TOC navigation, print/PDF work)
- [ ] 19 edge cases handled (network error, PDF generation failure, invalid version)
- [ ] 19 navigation tests pass (TOC links, version history, contact emails)
- [ ] 14 role-based tests pass (public access, no authentication required)
- [ ] 19 UI validation tests pass (TOC sticky, responsive, contrast)
- [ ] 10 backend integration tests pass (terms API, PDF generation)
- [ ] 19 performance tests pass (LCP <2.0s, bundle <100KB, PDF <3s)
- [ ] 18 security tests pass (XSS prevention, CSP, HTTPS enforcement)
- [ ] 25 data validation tests pass (version format, section structure, date formatting)

---

## 14. Privacy Policy Page

**URL:** `/privacy`
**Auth:** Public (no authentication required - legal requirement)
**Test Files:** `docs/test_cases/privacy/`

### What Needs to Be Implemented

#### Core Features
- **Header Section** - Title, version number (v2.1), last updated, effective date
- **Table of Contents (TOC)** - 11 section links with smooth scroll and active highlighting
- **11 Privacy Sections** - Information We Collect, How We Use Your Information, Data Sharing & Third Parties, Cookies & Tracking, Data Security, Your Rights (GDPR/CCPA), Data Retention, Children's Privacy, International Data Transfers, Policy Changes, Contact Information
- **Print Button** - Trigger browser print dialog
- **Download PDF Button** - Generate PDF via `/api/privacy/pdf`
- **Version History Link** - View previous versions (v2.0, v1.5, v1.0)
- **Data Export Link** - Link to Settings page (authenticated users only)
- **Contact Email Links** - privacy@bloomly.io, dpo@bloomly.io

#### Technical Requirements
- **Static Site Generation (SSG):** Next.js with ISR (revalidate 1 hour)
- **Database:** Supabase `privacy_policy` table (public access via RLS)
- **Version Tracking:** Current v2.1, history accessible via `?version=v2.0`
- **Print CSS:** Hide navigation, optimize for print layout
- **PDF Generation:** Puppeteer or Playwright server-side (<3s, <500KB)
- **GDPR/CCPA Compliance:** Data export, account deletion, opt-out mechanisms
- **Performance:** LCP <2.0s, bundle <100KB
- **Accessibility:** WCAG 2.2 AA, TOC keyboard navigation, screen reader support

#### Implementation Steps
1. Create `src/app/privacy/page.tsx` with SSG
2. Build privacy API (`/api/privacy` for current, `/api/privacy/versions/{version}` for history)
3. Fetch privacy policy from Supabase `privacy_policy` table
4. Create header section (title, version, last updated, effective date)
5. Build interactive TOC with smooth scroll and active section highlighting
6. Render 11 privacy sections with proper heading hierarchy (H2)
7. Add print button to trigger `window.print()`
8. Create PDF generation API (`/api/privacy/pdf`) with Puppeteer
9. Add version history link and load specific version via URL parameter
10. Add data export link to Settings (show only for authenticated users)
11. Create print CSS (`@media print`) to hide nav and optimize layout
12. Add contact email links (privacy@bloomly.io, dpo@bloomly.io)

#### Verification Checklist
- [ ] 14 green path tests pass (privacy loads, TOC navigation, print/PDF work)
- [ ] 20 edge cases handled (network error, PDF generation failure, invalid version)
- [ ] 19 navigation tests pass (TOC links, version history, data export)
- [ ] 13 role-based tests pass (public access, authenticated data export link)
- [ ] 18 UI validation tests pass (TOC sticky, responsive, contrast)
- [ ] 10 backend integration tests pass (privacy API, PDF generation)
- [ ] 18 performance tests pass (LCP <2.0s, bundle <100KB, PDF <3s)
- [ ] 18 security tests pass (XSS prevention, CSP, HTTPS enforcement)
- [ ] 23 data validation tests pass (version format, section structure, email validation)

---

## Running Tests

### Unit Tests (Jest)
```bash
npm test                    # Run all unit tests
npm run test:watch          # Watch mode
npm run test:coverage       # Coverage report
```

### E2E Tests (Playwright)
```bash
npm run test:e2e            # All browsers
npm run test:e2e:headed     # Visible browser
npm run test:e2e:debug      # Debug mode

# Specific test suites
npm run test:e2e tests/e2e/landing.spec.ts
npm run test:e2e tests/e2e/signin.spec.ts
npm run test:e2e tests/e2e/dashboard.spec.ts

# By tag
npm run test:e2e -- --grep "@smoke"      # Critical functionality
npm run test:e2e -- --grep "@critical"   # High-priority features
npm run test:e2e -- --grep "@a11y"       # Accessibility tests
npm run test:e2e -- --grep "@mobile"     # Mobile tests
```

### Test Reports
```bash
npm run test:report         # Generate HTML report
open playwright-report/index.html  # View report
```

---

## Implementation Checklist

### Phase 1: Foundation ✅
- [ ] Terms of Service (10 test files)
- [ ] Privacy Policy (10 test files)
- [ ] Landing Page (10 test files)
- [ ] Sign In (10 test files)
- [ ] Sign Up (10 test files)

### Phase 2: Core Features ✅
- [ ] Forgot Password (10 test files)
- [ ] Reset Password (10 test files)
- [ ] Dashboard (10 test files)
- [ ] Projects (10 test files)
- [ ] Templates (10 test files)

### Phase 3: Advanced Features ✅
- [ ] Canvas Editor (10 test files)
- [ ] Instagram Connect (10 test files)
- [ ] Settings (10 test files)
- [ ] Analytics (10 test files)

---

## Progress Tracking

**Overall Status:** 0/140 test files passing (0%)

| Phase | Pages | Files | Passing | Completion |
|-------|-------|-------|---------|------------|
| Phase 1 | 5 | 50 | 0 | 0% |
| Phase 2 | 5 | 50 | 0 | 0% |
| Phase 3 | 4 | 40 | 0 | 0% |
| **Total** | **14** | **140** | **0** | **0%** |

---

## Next Steps

1. **Start with Phase 1:** Terms, Privacy, Landing, Sign In, Sign Up
2. **Set up test infrastructure:** Playwright config, test helpers, fixtures
3. **Implement pages sequentially:** Follow implementation steps for each page
4. **Run tests continuously:** Use `npm run test:e2e:watch` during development
5. **Track progress:** Update this file with checkmarks as tests pass
6. **Document blockers:** Add notes for any failing tests or implementation issues

---

## Test Documentation Reference

All test documentation is located in `docs/test_cases/`:
- `landing/` - Landing page tests (10 files)
- `signin/` - Sign in page tests (10 files)
- `signup/` - Sign up page tests (10 files)
- `dashboard/` - Dashboard page tests (10 files)
- `editor/` - Canvas editor tests (10 files)
- `projects/` - Projects page tests (10 files)
- `templates/` - Templates page tests (10 files)
- `settings/` - Settings page tests (10 files)
- `analytics/` - Analytics page tests (10 files)
- `forgot-password/` - Forgot password tests (10 files)
- `reset-password/` - Reset password tests (10 files)
- `instagram-connect/` - Instagram connect tests (10 files)
- `terms/` - Terms of service tests (10 files)
- `privacy/` - Privacy policy tests (10 files)

Each page has 10 test files:
1. `README.md` - Feature overview and technical specifications
2. `green-path.md` - Happy path scenarios
3. `edge-cases.md` - Error handling and unusual scenarios
4. `navigation-map.md` - All navigation flows
5. `role-based.md` - Access control and RBAC
6. `ui-validation.md` - Responsive design, typography, WCAG 2.2 AA
7. `backend-integration.md` - API endpoints and data flow
8. `performance.md` - Core Web Vitals, load times, optimization
9. `security.md` - OWASP Top 10, authentication, XSS/CSRF prevention
10. `data-validation.md` - Schema validation, formatting, sanitization

---

**Last Updated:** 2025-01-15
**Document Version:** 1.0
**Maintained By:** Development Team
