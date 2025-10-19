# Landing Page - Navigation Map Test Cases

## Overview

This document maps all navigation paths, routes, and user journey flows for the Bloomly.io Landing Page. It covers entry points, internal navigation, external links, and browser navigation behaviors.

**Test Environment:** http://localhost:3060/
**Authentication Required:** No
**Test Priority:** High

---

## Feature Entry Points

### How Users Arrive at Landing Page

| Entry Point | URL | Common Sources | Expected Behavior |
|------------|-----|----------------|-------------------|
| **Direct URL** | `http://localhost:3060/` | Address bar, bookmarks | Loads landing page, no redirects |
| **Root Path** | `http://localhost:3060` | Typed without trailing slash | Next.js adds trailing slash, loads landing page |
| **Marketing Campaign** | `/?utm_source=google&utm_medium=cpc` | Google Ads, paid campaigns | Loads landing page, tracks UTM parameters |
| **Referral Link** | `/?ref=partner123` | Partner websites, influencers | Loads landing page, tracks referral source |
| **Social Media** | `/?utm_source=instagram` | Instagram, Facebook, Twitter | Loads landing page, tracks social source |
| **Email Link** | `/?utm_source=email&utm_campaign=launch` | Email newsletters, campaigns | Loads landing page, tracks email campaign |
| **Search Engine** | Organic search result | Google, Bing | Loads landing page, no special parameters |
| **404 Redirect** | From `/nonexistent-page` | Broken links | 404 page with "Go Home" link → Landing page |

---

## Route Hierarchy

### Primary Route

```
/ (Landing Page - Public)
├── Components
│   ├── Hero Section
│   ├── Features Section
│   ├── Pricing Section
│   ├── Social Proof Section
│   └── Footer
├── Navigation Links
│   ├── Logo → / (self-link)
│   ├── Features → #features (anchor scroll)
│   ├── Pricing → #pricing (anchor scroll)
│   ├── Sign In → /auth/signin
│   └── Get Started → /auth/signup
└── Footer Links
    ├── Terms → /terms
    ├── Privacy → /privacy
    ├── Support Email → mailto:support@bloomly.io
    └── Legal Email → mailto:legal@bloomly.io
```

---

## Route Table

| Route | Purpose | Auth Required | Access Control | HTTP Method | Expected Status |
|-------|---------|---------------|----------------|-------------|-----------------|
| `/` | Landing page | No | Public | GET | 200 |
| `/?utm_source=X` | Landing with tracking | No | Public | GET | 200 |
| `/?tier=professional` | Landing with tier preselection | No | Public | GET | 200 |
| `/#features` | Anchor to features section | No | Public | GET | 200 |
| `/#pricing` | Anchor to pricing section | No | Public | GET | 200 |

---

## Internal Navigation Flows

### Navigation Flow 1: Hero CTA → Signup

**Start:** Landing page, hero section
**Trigger:** Click "Get Started Free" button
**End:** Sign up page

```
/ → /auth/signup
```

**Steps:**
1. User lands on `/`
2. User clicks "Get Started Free" (hero CTA)
3. Next.js router navigates to `/auth/signup`
4. Signup page loads

**Expected Behavior:**
- Clean page transition (no full page reload)
- URL changes to `/auth/signup`
- Signup form visible
- Mobile: Menu closes automatically (if open)

**Rollback:** Browser back button returns to `/`

---

### Navigation Flow 2: Hero Secondary CTA → Sign In

**Start:** Landing page, hero section
**Trigger:** Click "Sign In" button
**End:** Sign in page

```
/ → /auth/signin
```

**Steps:**
1. User lands on `/`
2. User clicks "Sign In" button
3. Next.js router navigates to `/auth/signin`
4. Sign in form loads

**Expected Behavior:**
- Clean page transition
- URL changes to `/auth/signin`
- Sign in form visible

---

### Navigation Flow 3: Pricing Card CTA → Signup (With Tier)

**Start:** Landing page, pricing section
**Trigger:** Click "Get Started" on Professional tier card
**End:** Sign up page (tier may be preselected)

```
/ → /auth/signup?tier=professional
```

**Steps:**
1. User scrolls to pricing section
2. User clicks "Get Started" on Professional tier card
3. Router navigates to `/auth/signup` (optionally with `?tier=professional` parameter)
4. Signup form loads (tier may be pre-selected)

**Expected Behavior:**
- Navigation to signup page
- Optional: Professional tier pre-selected in form
- URL includes tier parameter (if implemented)

**Variants:**
- Free tier: `/auth/signup` or `/auth/signup?tier=free`
- Enterprise tier: `/auth/signup?tier=enterprise`

---

### Navigation Flow 4: Footer Legal Links

**Start:** Landing page, footer section
**Trigger:** Click "Terms of Service" or "Privacy Policy"
**End:** Legal document pages

```
/ → /terms
/ → /privacy
```

**Steps:**
1. User scrolls to footer
2. User clicks "Terms of Service"
3. Router navigates to `/terms`
4. Terms page loads with legal content

**Expected Behavior:**
- Clean navigation
- Terms/Privacy page has consistent header/footer
- Browser back button returns to landing page
- Scroll position resets to top

---

### Navigation Flow 5: Anchor Scrolling (Features)

**Start:** Landing page, top of page
**Trigger:** Click "Features" in navigation
**End:** Features section (smooth scroll)

```
/ → /#features
```

**Steps:**
1. User clicks "Features" link in navigation bar
2. Page smooth scrolls to features section
3. URL updates to `/#features`
4. Features section visible

**Expected Behavior:**
- Smooth scroll animation (CSS `scroll-behavior: smooth`)
- No page reload
- URL hash updates
- Browser back button scrolls back to previous position

**Desktop vs Mobile:**
- Desktop: Horizontal nav bar with features link
- Mobile: Hamburger menu with features link

---

### Navigation Flow 6: Anchor Scrolling (Pricing)

**Start:** Landing page, top of page
**Trigger:** Click "Pricing" in navigation
**End:** Pricing section (smooth scroll)

```
/ → /#pricing
```

**Steps:**
1. User clicks "Pricing" link in navigation bar
2. Page smooth scrolls to pricing section
3. URL updates to `/#pricing`
4. Pricing cards visible

**Expected Behavior:**
- Smooth scroll animation
- URL hash updates to `#pricing`
- Browser back button returns to previous scroll position

---

### Navigation Flow 7: Mobile Menu Navigation

**Start:** Landing page (mobile viewport)
**Trigger:** Open hamburger menu, click menu item
**End:** Target page or section

```
/ → [mobile menu open] → /auth/signin
/ → [mobile menu open] → /#features
```

**Steps:**
1. User taps hamburger menu icon
2. Mobile menu drawer opens
3. User taps "Sign In" or other menu item
4. Menu closes automatically
5. Navigation occurs (page or scroll)

**Expected Behavior:**
- Menu opens with smooth animation
- Menu items tappable (44x44px touch targets)
- Menu closes on navigation
- Overlay/backdrop dismisses menu on tap

---

## External Navigation Flows

### External Flow 1: Email Links (mailto:)

**Start:** Landing page, footer
**Trigger:** Click email link (support@bloomly.io)
**End:** User's email client opens

```
/ → mailto:support@bloomly.io
```

**Expected Behavior:**
- Default email client opens (if configured)
- Email compose window with "To: support@bloomly.io" pre-filled
- Browser tab/window remains open
- No page navigation

**Fallback:** User can manually copy email if no client configured

---

### External Flow 2: Social Media Links (Optional)

**Start:** Landing page, footer
**Trigger:** Click social media icon (e.g., Instagram, Facebook)
**End:** Social media profile opens in new tab

```
/ → https://instagram.com/bloomly.io (new tab)
```

**Expected Behavior:**
- Link opens in new browser tab (`target="_blank"`)
- Security attributes: `rel="noopener noreferrer"`
- Landing page remains open in original tab
- No security warnings

---

## Browser Navigation Behaviors

### Test Case 1: Browser Back Button

**Scenario:** User navigates from landing to signup, then clicks back

**Given** user is on landing page `/`
**When** user clicks "Get Started" → navigates to `/auth/signup`
**And** user clicks browser back button
**Then**
- Returns to landing page `/`
- Scroll position may be preserved or reset to top
- Page state is consistent
- No errors or broken navigation

**Expected Behavior:**
- Next.js client-side navigation handles back gracefully
- Page may load from cache (instant)
- No full page reload

---

### Test Case 2: Browser Forward Button

**Scenario:** User navigates back, then clicks forward

**Given** user clicked back from signup to landing
**When** user clicks browser forward button
**Then**
- Returns to signup page `/auth/signup`
- Page loads from cache or re-renders
- Form state may be preserved (browser-dependent)

---

### Test Case 3: Browser Refresh (F5)

**Scenario:** User refreshes landing page

**Given** user is on landing page `/`
**When** user presses F5 or Cmd+R (refresh)
**Then**
- Page reloads from server (or CDN cache)
- Scroll position resets to top
- All content re-renders
- No errors
- Load time <2.5s (LCP)

---

### Test Case 4: Hard Refresh (Ctrl+Shift+R)

**Scenario:** User performs hard refresh (clears cache)

**Given** user is on landing page with cached assets
**When** user presses Ctrl+Shift+R (hard refresh)
**Then**
- Browser clears cache
- All assets reload from server
- Images, CSS, JS re-downloaded
- Page loads correctly (may be slower)

---

### Test Case 5: Deep Link with Anchor

**Scenario:** User directly accesses `http://localhost:3060/#pricing`

**Given** user enters URL with `#pricing` anchor in address bar
**When** page loads
**Then**
- Page loads fully
- Automatically scrolls to pricing section
- URL shows `/#pricing` in address bar
- Pricing section visible

**Expected Behavior:**
- Next.js handles hash routing
- Smooth scroll to target section
- Or instant jump to section (if scroll-behavior: auto)

---

### Test Case 6: Multiple Back/Forward Cycles

**Scenario:** User navigates back and forward multiple times

**Given** user navigates: `/` → `/auth/signin` → `/auth/signup` → back → back → forward
**When** user performs back/forward sequence
**Then**
- Each navigation works correctly
- No history corruption
- Pages load in correct order
- No errors or stuck states

---

## URL Parameters and State

### Test Case 1: UTM Parameters Preserved

**Scenario:** User lands with UTM parameters, then navigates

**Given** user accesses `/?utm_source=google&utm_medium=cpc`
**When** user clicks "Get Started"
**Then**
- Navigates to `/auth/signup`
- UTM parameters may or may not be preserved (implementation-dependent)
- Analytics tracks initial UTM parameters (stored in session/local storage)

**Best Practice:** Store UTM in localStorage or cookies for attribution tracking

---

### Test Case 2: Tier Parameter Passed to Signup

**Scenario:** User clicks Professional tier "Get Started"

**Given** user clicks "Get Started" on Professional tier card
**When** navigation occurs
**Then**
- URL becomes `/auth/signup?tier=professional` (if implemented)
- Signup form may pre-select Professional tier
- Parameter validated on signup page

**Validation:** Only accept `tier=free|professional|enterprise`

---

### Test Case 3: Invalid Parameters Ignored

**Scenario:** User accesses `/?invalidparam=value`

**Given** user navigates with invalid parameter
**When** page loads
**Then**
- Page loads normally
- Invalid parameter ignored
- No errors in console
- No visual impact

---

## Error Routes

### Error Route 1: 404 - Page Not Found

**Scenario:** User accesses non-existent route

**Given** user navigates to `/nonexistent-page`
**When** route is not found
**Then**
- Next.js renders custom 404 page
- 404 page shows:
  - "404 - Page Not Found"
  - "The page you're looking for doesn't exist."
  - "Go to Homepage" button → `/`
- Header and footer present
- HTTP status 404

**404 Page Navigation:**
- Logo click → `/`
- "Go Home" button → `/`
- Footer links work normally

---

### Error Route 2: 500 - Internal Server Error

**Scenario:** Server error during page load (rare for static pages)

**Given** server encounters error rendering landing page
**When** error occurs
**Then**
- Next.js renders custom 500 page
- 500 page shows:
  - "500 - Internal Server Error"
  - "Something went wrong. Please try again."
  - "Go to Homepage" button → `/`
- HTTP status 500

**Note:** Landing page is static, so 500 errors should be extremely rare (only during build failures)

---

## Accessibility Navigation

### Test Case 1: Keyboard Navigation Order

**Scenario:** User navigates landing page with Tab key only

**Given** user lands on page without mouse
**When** user presses Tab repeatedly
**Then** tab order follows:
1. Skip to main content link (hidden until focused)
2. Logo (home link)
3. Desktop Nav: Features, Pricing, Sign In, Get Started
4. Hero CTA: "Get Started Free", "Sign In"
5. Features section (if links/buttons present)
6. Pricing card CTAs (Free, Professional, Enterprise)
7. Social proof section (if interactive)
8. Footer links: Features, Pricing, Terms, Privacy, emails

**Expected Behavior:**
- Focus indicators visible
- Logical tab order
- No keyboard traps
- Enter key activates focused element

---

### Test Case 2: Skip to Main Content

**Scenario:** Keyboard user wants to skip navigation

**Given** user lands on page with keyboard
**When** user presses Tab (first tab)
**Then**
- "Skip to main content" link receives focus (becomes visible)
- User presses Enter
- Focus jumps to main content (hero section)
- Skips navigation bar

**Implementation:** Hidden link that appears on focus

---

## Mobile-Specific Navigation

### Test Case 1: Swipe Gestures (iOS Safari)

**Scenario:** iOS user swipes to go back

**Given** user navigated from landing to signup
**When** user performs swipe-right gesture (iOS back gesture)
**Then**
- Browser back navigation triggers
- Returns to landing page
- Smooth transition animation (native iOS)

**Expected:** Next.js handles iOS back gestures correctly

---

### Test Case 2: Pull-to-Refresh

**Scenario:** User pulls down to refresh (mobile)

**Given** user is on landing page (mobile)
**When** user swipes down from top of page
**Then**
- Browser native pull-to-refresh triggers
- Page reloads
- Content refreshes
- Scroll resets to top

**Note:** Avoid custom overscroll behavior that interferes with native refresh

---

## Navigation Performance

### Test Case 1: Client-Side Navigation Speed

**Scenario:** User clicks "Get Started" (client-side navigation)

**Given** user is on landing page
**When** user clicks "Get Started"
**Then**
- Navigation occurs in <100ms (First Input Delay target)
- No full page reload
- Instant transition (Next.js prefetching)
- Smooth user experience

**Next.js Optimization:** `<Link>` components prefetch on hover

---

### Test Case 2: Prefetching Behavior

**Scenario:** User hovers over "Get Started" link (desktop)

**Given** user is hovering over "Get Started" button
**When** link is hovered (before click)
**Then**
- Next.js prefetches `/auth/signup` page
- Signup page loads in background
- Clicking link is instant (already loaded)
- No visible indicator to user

**Technical:** Next.js automatically prefetches `<Link>` components in viewport

---

## Navigation Test Coverage Checklist

### Internal Navigation
- [x] Hero CTA → Signup
- [x] Hero CTA → Sign In
- [x] Pricing card CTAs → Signup (with tier parameter)
- [x] Footer links → Terms/Privacy
- [x] Navigation bar links → Anchor scrolling
- [x] Logo click → Home (self-refresh)
- [x] Mobile menu navigation

### External Navigation
- [x] Email links (mailto:)
- [x] Social media links (target="_blank")
- [x] External links with security attributes

### Browser Navigation
- [x] Back button
- [x] Forward button
- [x] Refresh (F5)
- [x] Hard refresh (Ctrl+Shift+R)
- [x] Deep links with anchors
- [x] Multiple back/forward cycles

### URL & Parameters
- [x] UTM parameter tracking
- [x] Tier parameter passing
- [x] Invalid parameters ignored
- [x] Hash/anchor routing

### Error Routes
- [x] 404 handling
- [x] 500 handling
- [x] Redirects from error pages

### Accessibility
- [x] Keyboard navigation order
- [x] Skip to main content
- [x] Focus indicators
- [x] No keyboard traps

### Mobile Navigation
- [x] Hamburger menu
- [x] Swipe gestures (iOS)
- [x] Pull-to-refresh
- [x] Touch target sizes (44x44px)

### Performance
- [x] Client-side navigation speed (<100ms FID)
- [x] Prefetching behavior
- [x] No full page reloads for internal navigation
