# Landing Page - Test Documentation

## Feature Overview

The Landing Page is the first touchpoint for all visitors to Bloomly.io. It serves as the marketing and conversion funnel entry point, showcasing the product's value proposition, features, and social proof to convert visitors into authenticated users.

**Route:** `/`
**Access Level:** Public (no authentication required)
**Primary Purpose:** Marketing, lead generation, user acquisition
**Key Actions:** View product information, navigate to sign up/sign in

## Feature Scope

### Core Functionality
- Display hero section with value proposition
- Showcase key features and benefits
- Display pricing tiers (Free, Professional, Enterprise)
- Social proof section (testimonials, stats)
- Call-to-action buttons (Get Started, Sign In)
- Footer with legal links and contact information
- Mobile-responsive design
- Fast page load performance (<2.5s LCP)

### User Flows
1. **First-Time Visitor Flow**
   - Lands on page → Reads hero section → Explores features → Views pricing → Clicks "Get Started" → Redirects to sign up

2. **Returning Visitor Flow**
   - Lands on page → Clicks "Sign In" → Redirects to authentication

3. **Research Flow**
   - Lands on page → Scrolls through features → Views pricing comparison → Reads testimonials → Clicks "Get Started" or exits

4. **Mobile Discovery Flow**
   - Lands on mobile → Views mobile-optimized hero → Taps hamburger menu → Navigates to sign up

## UI Components Inventory

### Hero Section
- **Headline**: "AI-Powered Instagram Content Creation for Fashion Boutiques"
- **Subheadline**: Value proposition text
- **Primary CTA Button**: "Get Started Free" → `/auth/signup`
- **Secondary CTA Button**: "Sign In" → `/auth/signin`
- **Hero Image**: Product screenshot or illustration
- **Mobile Responsive**: Stacks vertically on mobile

### Features Section
- **Section Title**: "Everything You Need to Create Stunning Content"
- **Feature Cards** (4-6 cards):
  - AI-powered content generation
  - Canvas-based design editor
  - Instagram direct publishing
  - Analytics and insights
  - Template library
  - Brand consistency tools
- **Icons**: Lucide React icons for each feature
- **Mobile Layout**: Single column on mobile, 2-3 columns on desktop

### Pricing Section
- **Section Title**: "Choose Your Plan"
- **Pricing Cards** (3 tiers):
  - **Free**: $0/mo, 5 AI generations, 3 projects, 1 Instagram account
  - **Professional**: $29/mo, 100 AI generations, 50 projects, 3 Instagram accounts, brand kits, analytics
  - **Enterprise**: $99/mo, Unlimited AI generations, unlimited projects, team collaboration, API access
- **CTA Buttons**: Each card has "Get Started" button → `/auth/signup?tier=[tier]`
- **Feature Comparison**: Checkmarks for included features

### Social Proof Section
- **Testimonials**: 3-6 customer testimonials with:
  - Customer name
  - Business name
  - Quote/review text
  - Star rating or avatar
- **Statistics**: Usage stats (e.g., "10,000+ boutiques trust Bloomly")

### Footer
- **Logo**: Bloomly.io logo
- **Navigation Links**:
  - Features
  - Pricing
  - Terms of Service → `/terms`
  - Privacy Policy → `/privacy`
- **Contact Information**:
  - Email: support@bloomly.io
  - Legal: legal@bloomly.io
- **Social Media Links** (optional)
- **Copyright Notice**: "© 2025 Bloomly.io"

### Navigation Bar
- **Logo**: Clickable, returns to home
- **Desktop Navigation**: Features, Pricing, Sign In, Get Started
- **Mobile Navigation**: Hamburger menu with drawer/modal
- **Sticky Header**: Fixed position on scroll

## Dependencies

### External Dependencies
- **Next.js 14**: App Router, Image optimization, Link components
- **Tailwind CSS**: Responsive design, utility classes
- **Lucide React**: Icon library for feature cards
- **React**: Component rendering

### Internal Dependencies
- No authentication required
- No Supabase queries on initial load
- No canvas or editor dependencies
- No API calls (static content)

### Data Sources
- Static content in component files
- Pricing data (could be from environment or static)
- Testimonials (static or from CMS/database)

## Data Model

### No Database Queries
The landing page is entirely static content with no database queries. Data is either:
- Hardcoded in React components
- Pulled from environment variables (e.g., pricing)
- Optionally fetched from a CMS (future enhancement)

### URL Parameters
- **Optional Query Params**:
  - `?ref=[source]` - Referral tracking
  - `?utm_source=[source]` - Marketing campaign tracking
  - `?tier=[tier]` - Pre-selected pricing tier (passed to signup)

## State Management

### No Global State
Landing page uses only local React state:
- Mobile menu open/closed state
- Scroll position (for sticky header)
- Optional: Form submission state (newsletter signup)

### No Zustand Stores
Does not interact with `useAuthStore` or `useCanvasStore`

## Error Handling

### Potential Errors
1. **Image Loading Failures**: Graceful fallback to alt text or placeholder
2. **Navigation Failures**: Link components handle 404s via Next.js
3. **Mobile Menu Issues**: Touch event handling failures
4. **External Link Failures**: Social media links (use `target="_blank" rel="noopener noreferrer"`)

### Error Recovery
- All images should have alt text
- Links should have fallback behavior
- Mobile menu should close on route change
- No critical errors possible (static content)

## Accessibility (WCAG 2.2 Level AA)

### Keyboard Navigation
- All buttons and links keyboard accessible
- Mobile menu accessible via keyboard
- Skip to main content link
- Tab order follows visual hierarchy

### Screen Reader Support
- Proper heading hierarchy (H1 → H2 → H3)
- Alt text for all images
- ARIA labels for icon-only buttons
- Semantic HTML (nav, main, footer, section)

### Color and Contrast
- WCAG AA contrast ratios (4.5:1 for normal text, 3:1 for large text)
- No color-only indicators
- Focus indicators visible

### Mobile Accessibility
- Touch targets ≥44x44px (iOS) / ≥48x48px (Material)
- Responsive text scaling
- No horizontal scrolling

## Performance

### Performance Targets
- **LCP (Largest Contentful Paint)**: <2.5s
- **FID (First Input Delay)**: <100ms
- **CLS (Cumulative Layout Shift)**: <0.1
- **TTFB (Time to First Byte)**: <500ms
- **Total Page Load**: <3s on 3G

### Optimization Strategies
- Next.js Image component with lazy loading
- Critical CSS inlined
- JavaScript code splitting
- Preload hero image
- Font optimization (system fonts or variable fonts)
- No heavy JavaScript dependencies
- Static generation (ISR or SSG)

### Lighthouse Targets
- Performance: >95
- Accessibility: 100
- Best Practices: 100
- SEO: 100

## Test Documentation Structure

### Test Categories

| Test Category        | Status | Priority | Notes                              |
|---------------------|--------|----------|------------------------------------|
| Green Path          | ⏳     | Critical | Basic navigation and CTA clicks    |
| Edge Cases          | ⏳     | High     | Image failures, mobile menu issues |
| Navigation          | ⏳     | High     | All links, mobile menu, footer     |
| Role-Based Access   | ⏳     | Low      | All public - minimal RBAC testing  |
| UI Validation       | ⏳     | Critical | Responsive design, typography      |
| Backend Integration | ⏳     | Low      | No API calls - minimal testing     |
| Performance         | ⏳     | Critical | Core Web Vitals, page load         |
| Security            | ⏳     | Medium   | XSS prevention, external links     |
| Data Validation     | ⏳     | Low      | URL parameter validation           |

### Test Files
- `green-path.md` - Happy path user flows
- `edge-cases.md` - Error handling and boundary conditions
- `navigation-map.md` - All navigation paths and routes
- `role-based.md` - Public access validation
- `ui-validation.md` - UI/UX and responsive design
- `backend-integration.md` - Static content validation
- `performance.md` - Page load and Core Web Vitals
- `security.md` - XSS prevention, external links
- `data-validation.md` - URL parameter validation

## Known Issues

### Current Issues
- None documented

### Browser Compatibility
- Modern browsers: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- Mobile browsers: iOS Safari 14+, Chrome Mobile 90+
- No Internet Explorer support

## Future Enhancements

### Planned Features
1. **Newsletter Signup Form**: Capture email addresses
2. **Live Chat Widget**: Customer support integration
3. **Video Demo**: Product walkthrough video
4. **A/B Testing**: Headline and CTA optimization
5. **Localization**: Multi-language support
6. **Dynamic Testimonials**: Fetch from database or CMS
7. **Animated Illustrations**: Lottie or CSS animations
8. **Interactive Pricing Calculator**: Custom pricing based on usage

### Potential Improvements
- Add FAQ section
- Add case studies or success stories
- Add press mentions or awards
- Add integration logos (OpenAI, Instagram, Supabase)
- Add blog preview section
- Add social proof numbers (dynamic from database)
