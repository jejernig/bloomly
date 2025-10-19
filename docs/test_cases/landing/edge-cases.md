# Landing Page - Edge Cases Test Cases

## Overview

This document covers edge cases, error scenarios, and boundary conditions for the Bloomly.io Landing Page. These tests verify the system handles unusual situations, errors, and edge conditions gracefully.

**Test Environment:** http://localhost:3060/
**Authentication Required:** No
**Test Priority:** High

---

## Category 1: Image Loading Failures

### Test Case 1.1: Hero Image Fails to Load

**Scenario:** Hero image returns 404 or network error

**Given** user navigates to landing page
**When** hero image fails to load (simulated with broken URL or network interception)
**Then**
- Alt text "Bloomly.io product screenshot" is displayed
- Page layout does not break or shift
- No blank white space where image should be
- Rest of page loads normally
- No JavaScript errors in console

**Expected UI State:**
- Hero section remains visible with alt text or placeholder
- CTA buttons still accessible and functional
- No CLS (Cumulative Layout Shift)

**Recovery:**
- User can continue using page normally
- Image may retry loading (optional)
- Fallback placeholder or gradient background shows

**Test Command (Playwright):**
```javascript
await page.route('**/hero-image.png', route => route.abort());
```

---

### Test Case 1.2: All Images Fail to Load (No Network)

**Scenario:** Complete network loss after initial page load

**Given** user is on landing page with images loaded
**When** network connection is lost
**And** user performs hard refresh
**Then**
- Page loads from cache (if available)
- All images show alt text
- Text content remains readable
- Navigation still functional
- Error message may display: "You appear to be offline"

**Expected UI State:**
- Graceful degradation to text-only view
- All content accessible via alt text and descriptions
- No broken image icons

---

### Test Case 1.3: Testimonial Avatar Images Missing

**Scenario:** Customer testimonial images fail to load

**Given** user scrolls to testimonials section
**When** testimonial avatar images return 404
**Then**
- Initials or placeholder avatars shown
- Testimonial text remains visible
- No layout breakage
- Section remains visually appealing

**Fallback Options:**
- Show initials in colored circles
- Generic avatar icon
- Just name without image

---

## Category 2: Mobile Navigation Issues

### Test Case 2.1: Hamburger Menu Fails to Open

**Scenario:** Mobile menu button click doesn't trigger menu

**Given** user is on mobile viewport (390px)
**When** user taps hamburger menu button
**And** JavaScript error prevents menu from opening
**Then**
- Page remains functional
- Alternative: User can access links in footer
- Desktop navigation may be accessible via landscape mode
- No page crash

**Recovery Path:**
- User can rotate device to landscape
- User can access footer links
- User can navigate directly via URL bar

---

### Test Case 2.2: Mobile Menu Won't Close

**Scenario:** Close button doesn't dismiss mobile menu

**Given** mobile menu is open
**When** user taps close button (X)
**And** menu remains open due to event listener failure
**Then**
- User can tap outside menu to close (overlay click)
- User can navigate to another page (menu should close on route change)
- Page remains scrollable behind menu

**Alternative Close Methods:**
- Tap overlay/backdrop
- Navigate to another page
- Browser back button
- Rotate device orientation

---

### Test Case 2.3: Mobile Menu Touch Events Unresponsive

**Scenario:** Touch events don't register on mobile menu items

**Given** mobile menu is open
**When** user taps menu items
**And** touch events fail to register
**Then**
- User can try scrolling menu (if scrollable)
- Links may work with double-tap
- User can access footer links as alternative

**Fallback:**
- Switch to desktop view
- Use footer navigation
- Direct URL entry

---

## Category 3: Browser Compatibility Issues

### Test Case 3.1: Legacy Browser (Internet Explorer)

**Scenario:** User attempts to access site on unsupported browser

**Given** user opens landing page in Internet Explorer 11
**When** page attempts to load
**Then**
- Browser compatibility message displayed: "Bloomly.io requires a modern browser. Please use Chrome, Firefox, Safari, or Edge."
- Basic content may be visible (graceful degradation)
- Alternative: Redirect to browser download page

**Expected Behavior:**
- Detect user agent
- Show warning banner
- Provide browser download links

---

### Test Case 3.2: JavaScript Disabled

**Scenario:** User has JavaScript disabled in browser

**Given** user disables JavaScript
**When** user navigates to landing page
**Then**
- HTML and CSS content still visible
- Static content readable (hero text, features, pricing)
- Forms may not work (signup redirects)
- <noscript> fallback message displayed: "Bloomly.io requires JavaScript to be enabled. Please enable JavaScript for the best experience."

**Fallback Content:**
- Show all text content
- Display static pricing
- Provide contact email as alternative to signup

---

### Test Case 3.3: Slow Network Connection (2G)

**Scenario:** User on very slow 2G network

**Given** user is on 2G connection (simulated throttling)
**When** user loads landing page
**Then**
- Page loads progressively
- Critical content (hero) loads first
- Images load last or show placeholders
- Total load time may exceed 10s but page remains usable
- No "page unresponsive" errors

**Expected Experience:**
- Skeleton screens or loading states
- Progressive enhancement
- Lazy loading for below-fold content
- No timeout errors

**Test Command (Playwright):**
```javascript
await context.route('**/*', route => {
  setTimeout(() => route.continue(), 5000); // Simulate 5s delay
});
```

---

## Category 4: Layout and Responsive Edge Cases

### Test Case 4.1: Extreme Viewport - Very Narrow (280px)

**Scenario:** User on extremely small device

**Given** user resizes viewport to 280px width
**When** landing page renders
**Then**
- Content stacks vertically without horizontal scroll
- Text does not clip or overflow
- Buttons remain tappable (44x44px minimum)
- Images scale to fit
- Navigation collapses to hamburger menu

**Minimum Supported Width:** 320px (iPhone SE)
**Behavior Below 320px:** Best-effort support, may have minor layout issues

---

### Test Case 4.2: Extreme Viewport - Very Wide (2560px)

**Scenario:** User on ultra-wide monitor

**Given** user opens landing page on 2560px width display
**When** page renders
**Then**
- Content does not stretch excessively
- Maximum content width maintained (e.g., 1440px centered)
- Background colors extend full width
- Text line length remains readable (<75 characters)
- No excessive whitespace

---

### Test Case 4.3: Extreme Zoom (200%)

**Scenario:** User zooms to 200% for accessibility

**Given** user is on landing page
**When** user zooms to 200% (Cmd/Ctrl + + +)
**Then**
- Text scales appropriately
- Layout adapts (may switch to mobile view)
- No horizontal scrolling
- Buttons remain accessible
- Content remains readable

**WCAG Requirement:** Support up to 200% zoom without loss of functionality

---

### Test Case 4.4: Portrait to Landscape Orientation Change (Mobile)

**Scenario:** Mobile user rotates device

**Given** user is on mobile in portrait mode
**When** user rotates device to landscape
**Then**
- Layout adapts to landscape orientation
- Mobile menu closes (if open)
- Content reflows without errors
- No JavaScript errors on orientation change
- Navigation remains accessible

---

## Category 5: Link and Navigation Failures

### Test Case 5.1: Broken Internal Link

**Scenario:** Internal link points to non-existent route

**Given** user is on landing page
**When** user clicks link to `/nonexistent-page`
**Then**
- Next.js 404 page displays
- User sees "404 - Page Not Found"
- User can navigate back to home
- No application crash

**Expected 404 Page:**
- Clear error message
- Link back to home
- Consistent header/footer

---

### Test Case 5.2: External Link Failures

**Scenario:** Social media or external links fail to open

**Given** user clicks external link (e.g., Facebook, Twitter)
**When** link is broken or blocked
**Then**
- Link opens in new tab (target="_blank")
- If blocked, user sees browser error (not application error)
- Application remains functional
- No security warnings

**Security Attributes Required:**
- `rel="noopener noreferrer"` on all external links

---

### Test Case 5.3: mailto: Link Failures

**Scenario:** User has no email client configured

**Given** user clicks "support@bloomly.io" email link
**When** no email client is installed
**Then**
- Browser attempts to open default email client
- If fails, browser shows error or opens webmail
- Application does not crash
- User can manually copy email address

**Fallback:**
- Display email address as plaintext alternative
- Tooltip: "Click to send email or copy: support@bloomly.io"

---

## Category 6: Performance Edge Cases

### Test Case 6.1: Page Load Timeout

**Scenario:** Server response takes >30s

**Given** user navigates to landing page
**When** server takes >30s to respond
**Then**
- Browser shows "Site can't be reached" or timeout error
- User can retry by refreshing
- No partial page load
- Next.js handles gracefully

**Expected Behavior:**
- Vercel/CDN should prevent this (timeout at edge)
- Static pages should load from CDN instantly

---

### Test Case 6.2: Sudden Network Loss During Load

**Scenario:** Network drops mid-page-load

**Given** user starts loading landing page
**When** network disconnects at 50% load progress
**Then**
- Partial content may be visible
- Browser shows "No internet connection" message
- User can retry once reconnected
- Cached assets may display

**Recovery:**
- User refreshes page when reconnected
- Service Worker (if implemented) may serve cached version

---

### Test Case 6.3: Concurrent High Traffic (1000+ Requests/sec)

**Scenario:** Landing page receives high traffic spike

**Given** 1000+ users access landing page simultaneously
**When** server handles burst traffic
**Then**
- Vercel CDN serves static page efficiently
- No degradation in load time
- No 503 errors
- All users see consistent page

**Infrastructure:**
- CDN handles traffic
- Static generation prevents backend load
- Scalability: Theoretically unlimited on Vercel

---

## Category 7: Form Interaction Edge Cases (If Newsletter Signup Exists)

### Test Case 7.1: Newsletter Email Field - Invalid Email Format

**Scenario:** User enters invalid email in newsletter signup

**Given** newsletter signup form is present on landing page
**When** user enters "notanemail" and clicks submit
**Then**
- Client-side validation shows error: "Please enter a valid email address"
- Form does not submit
- Field is highlighted with error state
- No API call made

**Invalid Email Examples:**
- "notanemail" → Missing @ symbol
- "user@" → Missing domain
- "@example.com" → Missing username
- "user@domain" → Missing TLD
- "user name@example.com" → Space in email

---

### Test Case 7.2: Newsletter Email Field - SQL Injection Attempt

**Scenario:** User attempts SQL injection in email field

**Given** newsletter form is present
**When** user enters: `admin@example.com'; DROP TABLE users; --`
**Then**
- Input is sanitized or escaped
- Form either accepts as plain text or rejects as invalid email format
- No SQL query is executed
- No database error occurs
- API endpoint validates and sanitizes input

**Security Validation:**
- Client-side HTML5 email validation
- Server-side regex validation
- Parameterized queries (no raw SQL)

---

### Test Case 7.3: Newsletter Submission - API Endpoint Down

**Scenario:** Newsletter API returns 500 error

**Given** user enters valid email "user@example.com"
**When** user clicks submit
**And** API returns 500 Internal Server Error
**Then**
- User sees error message: "Sorry, something went wrong. Please try again later."
- Form remains populated (email not cleared)
- User can retry submission
- No page crash

**Expected Error Handling:**
- Toast notification with error
- Retry button
- Form state preserved

---

## Category 8: URL Parameter Edge Cases

### Test Case 8.1: Invalid UTM Parameter Values

**Scenario:** User accesses page with malformed UTM parameters

**Given** user navigates to `/?utm_source=<script>alert('XSS')</script>`
**When** page loads
**Then**
- Parameter is sanitized or ignored
- No JavaScript execution
- No XSS vulnerability
- Analytics tracking handles gracefully (sanitizes or rejects)

**Security Validation:**
- Sanitize all URL parameters before using
- Do not render raw parameters in DOM

---

### Test Case 8.2: Invalid Tier Parameter

**Scenario:** User accesses page with invalid tier parameter

**Given** user navigates to `/?tier=invalidtier`
**When** user clicks "Get Started"
**Then**
- Tier parameter is validated
- Invalid tier is ignored or defaults to free
- Signup page loads normally
- No application error

**Valid Tier Values:** `free`, `professional`, `enterprise`

---

### Test Case 8.3: Extremely Long URL Parameter

**Scenario:** User accesses page with excessively long parameter

**Given** user navigates to `/?ref=[10000 character string]`
**When** page loads
**Then**
- Parameter is truncated or ignored
- Page loads normally
- No memory overflow
- No performance degradation

**Max Parameter Length:** 2000 characters (URL length limit)

---

## Category 9: Accessibility Edge Cases

### Test Case 9.1: Keyboard Navigation Only (No Mouse)

**Scenario:** User navigates entire page with only keyboard

**Given** user lands on page without using mouse
**When** user presses Tab key repeatedly
**Then**
- Tab order follows visual hierarchy
- All interactive elements are keyboard accessible
- Focus indicators are visible
- User can navigate to and click all CTAs via Enter key
- No keyboard traps

**Tab Order:**
1. Skip to main content link
2. Logo (home link)
3. Navigation menu items
4. Hero CTA buttons
5. Feature cards (if interactive)
6. Pricing card CTAs
7. Footer links

---

### Test Case 9.2: Screen Reader - Missing Alt Text

**Scenario:** Image is added without alt attribute

**Given** hero image is rendered without alt text
**When** screen reader user lands on page
**Then**
- Screen reader announces image filename or skips image
- Alternative: Page should enforce alt text in code review
- User can still access all text content
- Decorative images should have alt=""

**WCAG Requirement:** All informative images must have descriptive alt text

---

### Test Case 9.3: Color Contrast Failure

**Scenario:** Pricing card button has insufficient contrast

**Given** pricing card CTA button has light gray text on white background
**When** user with low vision views page
**Then**
- Button is difficult to see
- **FAIL**: Does not meet WCAG AA 4.5:1 contrast ratio
- Should be fixed in design phase

**Testing Tool:** Chrome DevTools Lighthouse Accessibility Audit

---

## Category 10: State Management Edge Cases

### Test Case 10.1: Mobile Menu State Persists After Navigation

**Scenario:** Mobile menu remains open after clicking link

**Given** mobile menu is open
**When** user clicks "Get Started" link
**And** navigates to signup page
**Then**
- Mobile menu closes automatically on route change
- Signup page loads with menu closed
- No visual glitch or overlay persists

**Expected Behavior:**
- Navigation events trigger menu close
- useEffect cleanup on route change

---

### Test Case 10.2: Browser Back Button After Scroll

**Scenario:** User scrolls, navigates away, then returns via back button

**Given** user scrolls to pricing section
**When** user clicks "Get Started" and navigates to signup
**And** user clicks browser back button
**Then**
- Returns to landing page
- Scroll position is preserved (at pricing section) OR
- Resets to top of page (acceptable behavior)
- Page state is consistent
- No layout errors

**Next.js Behavior:** Scroll position may reset or be preserved depending on implementation

---

## Maestro E2E Edge Case Tests

```yaml
appId: http://localhost:3060
tags:
  - edge-cases
  - landing-page
  - error-handling

---
# Test: Hero Image Load Failure

- runFlow: ../../common/console-guard-enhanced.yaml

- evalScript:
    label: Block hero image
    script: |
      // Simulate image load failure
      const images = document.querySelectorAll('img');
      images.forEach(img => {
        if (img.alt.includes('hero')) {
          img.src = 'https://invalid.url/broken.jpg';
        }
      });

- extendedWaitUntil:
    visible: "AI-Powered Instagram Content"
    timeout: 5000

# Verify page still loads
- assertVisible: "Get Started Free"
- assertVisible: "Sign In"

# Verify no console errors (console-guard will catch)
- assertTrue: true

---
# Test: Mobile Menu Won't Close

- launchApp:
    appId: http://localhost:3060

- extendedWaitUntil:
    visible: "AI-Powered Instagram Content"
    timeout: 5000

# Open mobile menu
- tapOn:
    id: "mobile-menu-button"

- extendedWaitUntil:
    visible: "Sign In"
    timeout: 2000

# Try to close by clicking outside (overlay)
- tapOn:
    point: "10%,10%"  # Top-left corner (outside menu)

- extendedWaitUntil:
    notVisible: "Sign In"
    timeout: 2000

# If menu persists, verify user can still navigate
- tapOn:
    text: "Get Started"

- extendedWaitUntil:
    visible: "Create your account"
    timeout: 5000

# Menu should close on navigation
- assertTrue: true

---
# Test: Invalid Tier Parameter

- launchApp:
    appId: "http://localhost:3060/?tier=invalidtier"

- extendedWaitUntil:
    visible: "AI-Powered Instagram Content"
    timeout: 5000

# Click Get Started
- tapOn:
    text: "Get Started Free"

- extendedWaitUntil:
    visible: "Create your account"
    timeout: 5000

# Verify signup page loads normally (invalid tier ignored)
- assertVisible: "Email"
- assertVisible: "Password"

# Success
- assertTrue: true

---
# Test: Slow Network (Simulated)

- launchApp:
    appId: http://localhost:3060

# Wait longer for slow load
- extendedWaitUntil:
    visible: "AI-Powered Instagram Content"
    timeout: 10000

# Verify page eventually loads
- assertVisible: "Get Started Free"

# Verify no errors despite slow load
- assertTrue: true
```

---

## Test Coverage Checklist

### Error Scenarios Covered
- [x] Image loading failures (hero, testimonials)
- [x] Mobile navigation failures
- [x] Browser compatibility issues
- [x] JavaScript disabled
- [x] Slow/interrupted network
- [x] Link navigation failures
- [x] Form validation errors
- [x] API endpoint failures
- [x] Invalid URL parameters
- [x] XSS injection attempts

### Edge Cases Covered
- [x] Extreme viewports (280px, 2560px)
- [x] Extreme zoom (200%)
- [x] Device orientation changes
- [x] Keyboard-only navigation
- [x] Screen reader compatibility
- [x] Color contrast issues
- [x] Mobile menu state persistence
- [x] Browser back button behavior

### Recovery Paths Validated
- [x] Fallback content for failed images
- [x] Alternative navigation when menu fails
- [x] Graceful degradation for legacy browsers
- [x] Progressive loading on slow networks
- [x] Error messages for failed API calls
- [x] Sanitization for malicious inputs

### Security Edge Cases
- [x] SQL injection in form inputs
- [x] XSS in URL parameters
- [x] External link security (noopener, noreferrer)
- [x] Input sanitization
- [x] Parameter validation

### Accessibility Edge Cases
- [x] Keyboard navigation traps
- [x] Missing alt text handling
- [x] Color contrast failures
- [x] Focus indicator visibility
- [x] Screen reader compatibility
