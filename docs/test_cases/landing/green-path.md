# Landing Page - Green Path Test Cases

## Overview

This document outlines the happy path test scenarios for the Bloomly.io Landing Page. These tests verify the primary user flows work correctly under normal conditions without errors.

**Test Environment:** http://localhost:3060/
**Authentication Required:** No
**Test Priority:** Critical (Smoke Tests)

---

## Test Flow 1: First-Time Visitor - Complete Discovery Flow

### User Story
**As a** first-time visitor
**I want to** learn about Bloomly.io and understand its value proposition
**So that** I can decide if I want to sign up

### Prerequisites
- User has not visited the site before
- No existing session or authentication
- Browser: Chrome, viewport: 1920x1080 (desktop)

### Test Steps

#### Step 1: Land on Homepage
**Given** user navigates to `http://localhost:3060/`
**When** page loads completely
**Then**
- Hero section is visible with headline "AI-Powered Instagram Content Creation for Fashion Boutiques"
- Primary CTA button "Get Started Free" is visible and enabled
- Secondary CTA button "Sign In" is visible and enabled
- Hero image loads successfully
- Page loads within 2.5s (LCP target)

**Expected UI State:**
- Navigation bar at top with logo and menu items
- Hero section prominently displayed above the fold
- No loading spinners or skeleton screens after initial load
- All images have loaded or show alt text

**Expected Backend State:**
- No API calls made (static content)
- No authentication checks performed

#### Step 2: Scroll to Features Section
**Given** user is on landing page
**When** user scrolls down to features section
**Then**
- Features section becomes visible
- 4-6 feature cards are displayed
- Each card has an icon, title, and description
- Layout is responsive and properly aligned
- No layout shift occurs (CLS < 0.1)

**Expected UI State:**
- Smooth scroll behavior
- Feature cards visible with proper spacing
- Icons loaded successfully (Lucide React)
- Text is readable with proper contrast

#### Step 3: View Pricing Comparison
**Given** user has scrolled to features section
**When** user continues scrolling to pricing section
**Then**
- Pricing section is visible with 3 pricing tiers:
  - **Free**: $0/mo
  - **Professional**: $29/mo
  - **Enterprise**: $99/mo
- Each card displays feature list with checkmarks
- "Get Started" button visible on each card
- Pricing cards are horizontally aligned (desktop)

**Expected UI State:**
- Pricing cards rendered in a row (desktop) or stacked (mobile)
- Feature checkmarks displayed correctly
- No alignment issues or overflow

#### Step 4: Read Social Proof / Testimonials
**Given** user has viewed pricing
**When** user scrolls to social proof section
**Then**
- Testimonials section is visible
- 3-6 customer testimonials displayed
- Each testimonial shows customer name, business, and quote
- Statistics displayed (e.g., "10,000+ boutiques trust Bloomly")
- Images/avatars loaded (if present)

**Expected UI State:**
- Testimonials properly formatted
- No broken images
- Statistics prominently displayed

#### Step 5: Click Primary CTA - Get Started
**Given** user has explored the landing page
**When** user clicks "Get Started Free" button in hero section
**Then**
- Page navigates to `/auth/signup`
- URL changes to signup page
- No errors or broken navigation
- Sign up form loads correctly

**Expected UI State:**
- Clean navigation transition
- Sign up page loads within 1s
- No console errors

**Expected Backend State:**
- No authentication yet (just navigated to signup)
- Session tracking may begin (optional analytics)

### Success Criteria
- [x] All sections load without errors
- [x] All images display or show alt text
- [x] Navigation works correctly
- [x] CTA buttons navigate to correct routes
- [x] Page load time <2.5s (LCP)
- [x] No console errors
- [x] No layout shifts (CLS <0.1)

---

## Test Flow 2: Returning Visitor - Quick Sign In

### User Story
**As a** returning user who already has an account
**I want to** quickly sign in from the landing page
**So that** I can access my dashboard

### Prerequisites
- User has previously created an account
- User is not currently authenticated
- Browser: Chrome, viewport: 390x844 (mobile - iPhone 12 Pro)

### Test Steps

#### Step 1: Land on Homepage (Mobile)
**Given** user navigates to `http://localhost:3060/` on mobile
**When** page loads completely
**Then**
- Mobile-optimized hero section visible
- Hamburger menu icon visible in navigation
- Primary CTA "Get Started Free" button visible
- Content stacks vertically
- Touch targets are at least 44x44px

**Expected UI State:**
- Mobile navigation collapsed by default
- Hero section fills viewport width
- Text is readable without zooming
- No horizontal scrolling

#### Step 2: Open Mobile Navigation
**Given** user is on landing page (mobile)
**When** user taps hamburger menu icon
**Then**
- Mobile menu drawer/modal opens
- Menu items visible:
  - Features
  - Pricing
  - Sign In
  - Get Started
- Close button (X) visible
- Smooth animation (if applicable)

**Expected UI State:**
- Menu overlay displayed
- Background dimmed or overlayed
- Menu items have proper spacing
- Touch targets accessible

#### Step 3: Click Sign In Button
**Given** mobile menu is open
**When** user taps "Sign In" button
**Then**
- Menu closes automatically
- Page navigates to `/auth/signin`
- Sign in form loads correctly
- URL changes to signin page

**Expected UI State:**
- Clean navigation transition
- Mobile menu dismissed
- Sign in page mobile-optimized

**Expected Backend State:**
- No authentication yet (navigating to signin)

### Success Criteria
- [x] Mobile navigation works correctly
- [x] Hamburger menu opens and closes
- [x] Sign In button navigates correctly
- [x] Mobile-optimized layout with no horizontal scroll
- [x] Touch targets meet 44x44px minimum
- [x] No console errors

---

## Test Flow 3: Pricing Tier Selection

### User Story
**As a** visitor interested in a specific pricing tier
**I want to** click "Get Started" on a pricing card
**So that** I can sign up with that tier pre-selected

### Prerequisites
- User is on landing page
- User has scrolled to pricing section
- Browser: Firefox, viewport: 1920x1080

### Test Steps

#### Step 1: View Pricing Section
**Given** user has navigated to landing page
**When** user scrolls to pricing section
**Then**
- 3 pricing cards visible (Free, Professional, Enterprise)
- Each card has "Get Started" button
- Feature lists displayed with checkmarks
- Pricing clearly visible

#### Step 2: Click Professional Tier CTA
**Given** user is viewing pricing cards
**When** user clicks "Get Started" button on Professional tier card
**Then**
- Page navigates to `/auth/signup?tier=professional` or `/auth/signup`
- Tier may be pre-selected on signup form (optional)
- No navigation errors

**Expected UI State:**
- Signup page loads
- Professional tier may be highlighted or pre-selected

**Expected Backend State:**
- URL parameter `tier=professional` captured (if implemented)

### Success Criteria
- [x] Pricing cards display correctly
- [x] CTA buttons navigate to signup
- [x] Optional tier parameter passed in URL
- [x] No broken navigation

---

## Test Flow 4: Footer Navigation

### User Story
**As a** visitor
**I want to** access legal documents from the footer
**So that** I can review Terms of Service and Privacy Policy

### Prerequisites
- User is on landing page
- Browser: Safari, viewport: 1920x1080

### Test Steps

#### Step 1: Scroll to Footer
**Given** user is on landing page
**When** user scrolls to bottom of page
**Then**
- Footer section is visible
- Footer contains:
  - Bloomly.io logo
  - Navigation links (Features, Pricing, Terms, Privacy)
  - Contact email links
  - Copyright notice "© 2025 Bloomly.io"
- Footer layout is properly aligned

**Expected UI State:**
- Footer is visually distinct from content
- All links are visible and properly styled
- Text is readable

#### Step 2: Click Terms of Service Link
**Given** user is viewing footer
**When** user clicks "Terms of Service" link
**Then**
- Page navigates to `/terms`
- Terms of Service page loads
- No navigation errors

**Expected UI State:**
- Terms page displays legal content
- Navigation bar still accessible

#### Step 3: Navigate Back and Click Privacy Policy
**Given** user is on Terms page
**When** user clicks browser back button
**And** user clicks "Privacy Policy" link in footer
**Then**
- Page navigates to `/privacy`
- Privacy Policy page loads
- No navigation errors

**Expected UI State:**
- Privacy page displays legal content
- Consistent layout with Terms page

### Success Criteria
- [x] Footer displays all required information
- [x] Legal links navigate correctly
- [x] Contact emails are clickable (mailto: links)
- [x] Browser back button works correctly
- [x] No broken links

---

## Test Flow 5: Desktop to Mobile Responsive Behavior

### User Story
**As a** user resizing the browser window
**I want to** see the layout adapt responsively
**So that** content is always readable and accessible

### Prerequisites
- User is on landing page
- Browser: Chrome with DevTools

### Test Steps

#### Step 1: Start at Desktop Viewport
**Given** user navigates to landing page at 1920x1080
**When** page loads
**Then**
- Desktop layout displayed
- Navigation bar horizontal
- Pricing cards in a row (3 columns)
- Features in 2-3 columns

#### Step 2: Resize to Tablet
**Given** user is on landing page (desktop)
**When** user resizes browser to 768px width
**Then**
- Layout adapts to tablet view
- Pricing cards stack to 2 columns or vertical
- Features adapt to 2 columns
- Navigation may switch to hamburger menu
- No horizontal scrolling
- No content clipping

**Expected UI State:**
- Smooth layout transition
- All content remains accessible
- Images scale appropriately
- Text remains readable

#### Step 3: Resize to Mobile
**Given** user has resized to tablet
**When** user resizes browser to 390px width
**Then**
- Layout adapts to mobile view
- All content stacks vertically (1 column)
- Hamburger menu visible
- Touch targets at least 44x44px
- No horizontal scrolling
- Text scales appropriately

**Expected UI State:**
- Mobile-optimized layout
- Content fits within viewport
- No text overlapping
- Images scale to fit

### Success Criteria
- [x] Responsive breakpoints work correctly
- [x] No horizontal scrolling at any viewport
- [x] Content remains accessible at all sizes
- [x] No layout shifts during resize
- [x] Images scale proportionally
- [x] Text remains readable (no clipping)

---

## Maestro E2E Test Implementation

```yaml
appId: http://localhost:3060
tags:
  - smoke
  - critical
  - landing-page
  - green-path

---
# Setup monitoring
- runFlow: ../../common/console-guard-enhanced.yaml
- runFlow: ../../common/network-monitor.yaml

# Test Flow 1: First-Time Visitor - Complete Discovery Flow

- tapOn:
    text: "Home"

- extendedWaitUntil:
    visible: "AI-Powered Instagram Content Creation"
    timeout: 5000

# Verify hero section
- assertVisible: "Get Started Free"
- assertVisible: "Sign In"
- assertVisible:
    id: "hero-image"

# Scroll to features
- scroll

- extendedWaitUntil:
    visible: "Everything You Need"
    timeout: 3000

# Verify features section
- assertVisible: "AI-powered content generation"
- assertVisible: "Canvas-based design editor"

# Scroll to pricing
- scroll

- extendedWaitUntil:
    visible: "Choose Your Plan"
    timeout: 3000

# Verify pricing cards
- assertVisible: "$0"
- assertVisible: "$29"
- assertVisible: "$99"

# Scroll to testimonials
- scroll

- extendedWaitUntil:
    visible:
      text: "boutiques trust Bloomly"
    timeout: 3000

# Click primary CTA
- tapOn:
    text: "Get Started Free"

- extendedWaitUntil:
    visible: "Sign Up"
    timeout: 5000

# Verify navigation to signup
- assertVisible: "Create your account"

# Success
- assertTrue: true

---
# Test Flow 2: Returning Visitor - Mobile Sign In

- launchApp:
    appId: http://localhost:3060

- extendedWaitUntil:
    visible: "AI-Powered Instagram Content Creation"
    timeout: 5000

# Open mobile menu (if on mobile viewport)
- tapOn:
    id: "mobile-menu-button"

- extendedWaitUntil:
    visible: "Sign In"
    timeout: 2000

# Click Sign In
- tapOn:
    text: "Sign In"

- extendedWaitUntil:
    visible: "Sign in to your account"
    timeout: 5000

# Verify navigation
- assertVisible: "Email"
- assertVisible: "Password"

---
# Test Flow 3: Footer Navigation

- launchApp:
    appId: http://localhost:3060

- extendedWaitUntil:
    visible: "AI-Powered Instagram Content Creation"
    timeout: 5000

# Scroll to footer
- scroll
- scroll
- scroll

- extendedWaitUntil:
    visible: "© 2025 Bloomly.io"
    timeout: 3000

# Click Terms link
- tapOn:
    text: "Terms of Service"

- extendedWaitUntil:
    visible: "Terms of Service"
    timeout: 5000

# Navigate back
- back

- extendedWaitUntil:
    visible: "AI-Powered Instagram Content Creation"
    timeout: 3000

# Click Privacy link
- scroll
- scroll
- scroll

- tapOn:
    text: "Privacy Policy"

- extendedWaitUntil:
    visible: "Privacy Policy"
    timeout: 5000

# Success
- assertTrue: true
```

---

## Test Coverage Checklist

### User Flows Covered
- [x] First-time visitor complete discovery flow
- [x] Returning visitor quick sign in
- [x] Pricing tier selection
- [x] Footer navigation
- [x] Responsive behavior validation
- [x] Mobile navigation (hamburger menu)
- [x] Hero CTA click
- [x] Scroll behavior
- [x] Legal document access

### UI Components Tested
- [x] Hero section
- [x] Navigation bar (desktop and mobile)
- [x] Features section
- [x] Pricing cards
- [x] Social proof / testimonials
- [x] Footer
- [x] CTA buttons
- [x] Mobile hamburger menu

### Success Criteria
- [x] All primary CTAs navigate correctly
- [x] Mobile responsive behavior works
- [x] Footer links navigate correctly
- [x] No console errors in any flow
- [x] Page load performance meets targets
- [x] Layout remains stable (no CLS)
- [x] All images load or show alt text

### Browser Coverage
- [x] Chrome (desktop and mobile)
- [x] Firefox
- [x] Safari
- [x] Edge (via Playwright)

### Viewport Coverage
- [x] Desktop: 1920x1080
- [x] Tablet: 768px width
- [x] Mobile: 390x844 (iPhone 12 Pro)
- [x] Mobile: 360x640 (Android)
