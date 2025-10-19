# Privacy Policy Page - Test Documentation

**Page URL:** `/privacy`
**Authentication:** Not required (public access - legal requirement)
**Purpose:** Legal document outlining data collection, usage, and privacy rights

## Feature Overview

The Privacy Policy is a comprehensive legal document built with Next.js 14 (Static Site Generation) that provides:
- **11 Privacy Sections** - Structured legal content covering GDPR/CCPA compliance
- **Version Tracking** - Current v2.1, accessible history (v2.0, v1.5, v1.0)
- **Table of Contents** - Interactive navigation with smooth scroll and active highlighting
- **Print/PDF Support** - Browser print and PDF download with optimized CSS
- **Mobile Responsive** - Mobile (320-639px), Tablet (640-1023px), Desktop (1024px+)
- **Accessibility** - WCAG 2.2 Level AA compliant
- **SEO Optimized** - Structured data, meta tags, Open Graph
- **Security** - OWASP Top 10 compliance, CSP, HTTPS enforcement

---

## Privacy Policy Sections

### 1. Information We Collect
- **Account Information**: Email, name, password (hashed), profile picture
- **Subscription Data**: Payment method (via Stripe), billing address, transaction history
- **Instagram Data**: Username, profile picture, follower count, post metrics (via OAuth)
- **AI Usage Data**: Prompts, generated content, usage timestamps
- **Analytics**: Page views, feature usage, error logs (anonymized)
- **Device Data**: Browser type, IP address (anonymized), device type, screen resolution

### 2. How We Use Your Information
- **Service Delivery**: Account management, AI content generation, Instagram publishing
- **Billing**: Subscription management, invoice generation, payment processing
- **Improvement**: Feature development, bug fixes, performance optimization
- **Communication**: Service updates, billing notifications, feature announcements
- **Legal Compliance**: GDPR/CCPA requirements, law enforcement requests

### 3. Data Sharing and Third Parties
- **Supabase (Database)**: User profiles, projects, authentication (EU/US data centers)
- **Stripe (Payments)**: Payment processing, subscription management (PCI DSS compliant)
- **OpenAI (AI)**: Content generation prompts (not stored long-term by OpenAI)
- **Instagram (Publishing)**: OAuth access, post publishing, metric retrieval
- **Cloudinary (Images)**: Image hosting and CDN (secure URLs, no metadata storage)
- **Analytics**: Anonymized usage data (no PII)

**No Data Selling:** Bloomly never sells user data to third parties.

### 4. Cookies and Tracking
- **Essential Cookies**: Authentication session (httpOnly, secure, 30-day expiration)
- **Analytics Cookies**: Anonymized usage tracking (opt-out available)
- **Preference Cookies**: UI theme, language, timezone (localStorage)

### 5. Data Security
- **Encryption**: AES-256 at rest, TLS 1.3 in transit
- **Authentication**: Bcrypt password hashing (cost factor 12)
- **Access Control**: Row Level Security (RLS) in Supabase
- **API Security**: Rate limiting, CORS, CSRF tokens
- **Compliance**: SOC 2 Type II ready, GDPR/CCPA compliant

### 6. Your Rights (GDPR/CCPA)
- **Access**: Download all personal data (JSON export)
- **Correction**: Update profile information via Settings
- **Deletion**: Delete account and all associated data (30-day retention for legal)
- **Portability**: Export projects as JSON
- **Opt-Out**: Disable analytics cookies, unsubscribe from emails
- **Withdrawal**: Revoke Instagram OAuth access

### 7. Data Retention
- **Active Accounts**: Data retained indefinitely while account is active
- **Deleted Accounts**: 30-day grace period, then permanent deletion
- **Billing Data**: 7 years (legal requirement for tax purposes)
- **AI Prompts**: 90 days (for debugging and improvement)
- **Analytics**: 2 years (anonymized)

### 8. Children's Privacy
- **Age Requirement**: Users must be 13+ years old (COPPA compliance)
- **Parental Consent**: Required for users under 18 in some jurisdictions
- **No Targeting**: No advertising targeting minors

### 9. International Data Transfers
- **Primary Storage**: EU data centers (Supabase Frankfurt)
- **Backup Storage**: US data centers (encrypted)
- **Standard Contractual Clauses (SCCs)**: GDPR-compliant data transfer agreements
- **Privacy Shield**: Compliance with EU-US data transfer frameworks

### 10. Policy Changes
- **30-Day Notice**: Email notification before changes take effect
- **Version Tracking**: All previous versions accessible
- **Acceptance**: Continued use constitutes acceptance (no re-acceptance required)

### 11. Contact Information
- **Privacy Officer**: privacy@bloomly.io
- **Data Protection Officer (DPO)**: dpo@bloomly.io
- **General Support**: support@bloomly.io
- **Response Time**: 48 hours for privacy inquiries, 30 days for GDPR requests

---

## UI Components

### Header
- **Title**: "Privacy Policy" (H1, 48px desktop, 32px mobile)
- **Version Number**: Current version (e.g., "Version 2.1")
- **Last Updated**: ISO date → readable (e.g., "Last updated: January 15, 2025")
- **Effective Date**: ISO date → readable (e.g., "Effective: January 1, 2025")

### Table of Contents (TOC)
- **11 Section Links**: Smooth scroll with active highlighting
- **Sticky Positioning**: Desktop (left sidebar), Tablet (left sidebar), Mobile (collapsible accordion)
- **Progress Indicator**: Scroll-based progress bar
- **Accessibility**: ARIA labels, keyboard navigation (Tab, Enter)

### Content Area
- **11 Sections**: H2 headings (24px), body text (16px, line-height 1.8)
- **Subsections**: H3 headings (18px) where needed
- **Lists**: Bullet points for data types, rights, cookies
- **Links**: Contact emails (privacy@bloomly.io, dpo@bloomly.io) with mailto:

### Footer Actions
- **Print Button**: Opens browser print dialog
- **Download PDF**: Generates PDF via `/api/privacy/pdf`
- **Return Home**: Link to landing page
- **Contact**: Link to privacy@bloomly.io

### Version History (Optional)
- **Accessible via**: "View Previous Versions" link
- **Displays**: v2.0, v1.5, v1.0 with effective dates and summaries
- **Load via**: `/privacy?version=v2.0`

---

## Responsive Design

### Breakpoints

| Device | Width | Layout | TOC Position | Font Size |
|--------|-------|--------|--------------|-----------|
| Mobile | 320-639px | Single column | Collapsible accordion | 14-16px |
| Tablet | 640-1023px | Two column | Left sidebar (30%) | 16px |
| Desktop | 1024px+ | Two column | Sticky left sidebar (25%) | 16px |

### Mobile Optimizations
- **Collapsible TOC**: Hamburger icon, slide-in drawer
- **Simplified Navigation**: Larger tap targets (44x44px)
- **Readable Text**: 16px minimum, line-height 1.8
- **No Horizontal Scroll**: 100% width, padding 16px

---

## Print/PDF Support

### Print CSS
```css
@media print {
  nav, footer, .print-button, .download-pdf-button {
    display: none;
  }

  body {
    font-size: 12pt;
    line-height: 1.5;
    color: #000;
  }

  h1 {
    font-size: 20pt;
  }

  h2 {
    font-size: 16pt;
    page-break-after: avoid;
  }

  section {
    page-break-inside: avoid;
  }

  a[href^="mailto:"]::after {
    content: " (" attr(href) ")";
    font-size: 0.8em;
  }

  .table-of-contents {
    display: none;
  }
}
```

### PDF Generation
- **API Endpoint**: `GET /api/privacy/pdf`
- **Library**: Puppeteer or Playwright (server-side)
- **File Size**: <500KB
- **Generation Time**: <3s
- **Metadata**: Title, author, version, effective date

---

## Accessibility (WCAG 2.2 AA)

### Keyboard Navigation
- **Tab**: Navigate TOC links, print button, download PDF
- **Enter**: Activate link, button
- **Escape**: Close TOC drawer (mobile)

### Screen Reader Support
```html
<nav role="navigation" aria-label="Privacy Policy table of contents">
<h1 id="privacy-policy-title">Privacy Policy</h1>
<button aria-label="Print Privacy Policy" aria-describedby="print-description">
<a href="#information-collection" aria-label="Jump to Information We Collect section">
```

### Color Contrast
- Text on white: 4.5:1 minimum
- Links: Blue (#0066CC) on white (4.7:1)
- Active section: Green (#22C55E) on white (3.5:1 - AA Large)

### Focus Indicators
- Visible focus ring: 2px solid blue (#0066CC)
- Skip to content link

---

## SEO Optimization

### Meta Tags
```html
<title>Privacy Policy | Bloomly - AI-Powered Instagram Content Creator</title>
<meta name="description" content="Bloomly Privacy Policy. Learn how we collect, use, and protect your data. GDPR and CCPA compliant." />
<meta name="robots" content="index, follow" />
<link rel="canonical" href="https://bloomly.io/privacy" />
```

### Open Graph
```html
<meta property="og:title" content="Privacy Policy | Bloomly" />
<meta property="og:description" content="Learn how Bloomly protects your data. GDPR and CCPA compliant." />
<meta property="og:type" content="website" />
<meta property="og:url" content="https://bloomly.io/privacy" />
```

### Structured Data (JSON-LD)
```json
{
  "@context": "https://schema.org",
  "@type": "WebPage",
  "name": "Privacy Policy",
  "url": "https://bloomly.io/privacy",
  "publisher": {
    "@type": "Organization",
    "name": "Bloomly",
    "email": "privacy@bloomly.io"
  },
  "datePublished": "2025-01-01",
  "dateModified": "2025-01-15"
}
```

---

## Performance Requirements

| Metric | Target | Measurement |
|--------|--------|-------------|
| LCP (Largest Contentful Paint) | <2.0s | Header title or first section |
| FID (First Input Delay) | <100ms | Print button click |
| CLS (Cumulative Layout Shift) | <0.05 | No layout shift during load |
| TTFB (Time to First Byte) | <400ms | Static page served from CDN |
| INP (Interaction to Next Paint) | <200ms | TOC link click |
| Page Load | <1.5s (desktop) | Full page interactive |
| Page Load | <2s (mobile) | Full page interactive |
| Bundle Size | <100KB | JS + CSS total |
| API Response | <500ms | `/api/privacy` |
| PDF Generation | <3s | `/api/privacy/pdf` |

---

## Legal Compliance

### GDPR (EU General Data Protection Regulation)
- **Lawful Basis**: Consent, contract, legitimate interest
- **Data Subject Rights**: Access, rectification, erasure, portability, objection
- **Data Protection Officer (DPO)**: dpo@bloomly.io
- **Data Breach Notification**: 72 hours to supervisory authority
- **Privacy by Design**: Default privacy settings, minimal data collection

### CCPA (California Consumer Privacy Act)
- **Consumer Rights**: Know, delete, opt-out of sale (N/A - no data selling)
- **Do Not Sell**: No data selling
- **Disclosure**: Annual privacy report
- **Response Time**: 45 days for requests (15-day extension allowed)

### COPPA (Children's Online Privacy Protection Act)
- **Age Gate**: 13+ requirement
- **Parental Consent**: Required for users under 13 (not allowed on platform)
- **No Targeting**: No behavioral advertising to minors

### Privacy Shield & SCCs
- **EU-US Data Transfers**: Standard Contractual Clauses (SCCs)
- **Adequacy Decisions**: Compliance with GDPR Chapter V

---

## Change Management Process

### Version Updates
1. **Legal Review**: Internal legal team or external counsel
2. **Stakeholder Approval**: CEO, CTO, Legal
3. **30-Day Notice**: Email all users with change summary
4. **In-App Banner**: Display banner on dashboard and settings
5. **Effective Date**: Changes take effect 30 days after notification
6. **Version Archive**: Previous version accessible at `/privacy?version=v2.0`

### Emergency Changes
- **Immediate Effect**: Security vulnerabilities, legal compliance
- **Notification**: Email within 24 hours
- **No 30-Day Notice**: Exception for critical updates

---

## Testing Strategy

### Unit Tests (Jest)
- Privacy policy component rendering
- TOC navigation logic
- Print dialog triggering
- PDF generation

### Integration Tests (Playwright)
- API endpoint responses (`/api/privacy`, `/api/privacy/versions`, `/api/privacy/pdf`)
- Version history loading
- Database queries (terms table)

### E2E Tests (Playwright)
- Complete user journey (landing → privacy → contact)
- TOC navigation and smooth scroll
- Print functionality
- PDF download
- Mobile responsive behavior
- Cross-browser compatibility (Chromium, Firefox, WebKit, Edge)

### Accessibility Tests (Playwright + axe-core)
- WCAG 2.2 Level AA compliance
- Keyboard navigation
- Screen reader compatibility
- Color contrast validation

### Performance Tests (Lighthouse, Artillery)
- Core Web Vitals (LCP, FID, CLS, INP)
- Page load time (desktop, mobile, slow 3G)
- Bundle size validation (<100KB)
- API response time (<500ms)
- Load testing (50 concurrent users)

### Security Tests (OWASP ZAP, Manual)
- XSS prevention
- CSRF protection
- SQL injection prevention
- Security headers (CSP, HSTS, X-Frame-Options)
- Session management
- Rate limiting

---

## API Endpoints

### 1. Get Current Privacy Policy
**GET** `/api/privacy`
- **Auth**: Not required (public)
- **Cache**: 1 hour (browser), 24 hours (CDN)
- **Response**:
```json
{
  "version": "2.1",
  "effectiveDate": "2025-01-01",
  "lastUpdated": "2025-01-15T12:00:00Z",
  "content": {
    "sections": [
      {
        "id": "information-collection",
        "title": "Information We Collect",
        "content": "We collect the following information..."
      }
    ]
  },
  "summary": "Updates to data retention and cookie policy"
}
```

### 2. Get Privacy Policy Version History
**GET** `/api/privacy/versions`
- **Auth**: Not required (public)
- **Response**:
```json
[
  {
    "version": "2.1",
    "effectiveDate": "2025-01-01",
    "summary": "Updates to data retention and cookie policy"
  },
  {
    "version": "2.0",
    "effectiveDate": "2024-06-15",
    "summary": "GDPR compliance updates"
  }
]
```

### 3. Get Specific Privacy Policy Version
**GET** `/api/privacy/versions/{version}`
- **Auth**: Not required (public)
- **Response**: Same as `/api/privacy` but for specific version

### 4. Generate PDF
**GET** `/api/privacy/pdf`
- **Auth**: Not required (public)
- **Response**: Binary PDF file (<500KB)
- **Headers**: `Content-Type: application/pdf`, `Content-Disposition: attachment; filename="Bloomly-Privacy-Policy-v2.1.pdf"`

---

## Database Schema

```sql
CREATE TABLE privacy_policy (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  version VARCHAR(20) NOT NULL UNIQUE,
  effective_date DATE NOT NULL,
  last_updated TIMESTAMP NOT NULL DEFAULT NOW(),
  content JSONB NOT NULL,
  summary TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- RLS: Privacy policy is public
CREATE POLICY privacy_policy_select_policy ON privacy_policy
  FOR SELECT USING (true);

-- Indexes for performance
CREATE INDEX idx_privacy_policy_version ON privacy_policy(version);
CREATE INDEX idx_privacy_policy_effective_date ON privacy_policy(effective_date DESC);
```

---

## Related Documentation

- [Terms of Service Test Cases](../terms/README.md) - Similar legal document
- [Dashboard Test Cases](../dashboard/README.md) - Privacy link in footer
- [Settings Test Cases](../settings/README.md) - Data export, account deletion
- [Landing Test Cases](../landing/README.md) - Privacy link in footer

---

## Summary

The Privacy Policy page is a critical legal document for Bloomly, providing:
- ✅ **11 Privacy Sections** - Comprehensive GDPR/CCPA coverage
- ✅ **Version Tracking** - Current v2.1, accessible history
- ✅ **Public Access** - No authentication required (legal requirement)
- ✅ **Mobile Responsive** - 320px - 2560px
- ✅ **Print/PDF Support** - Optimized CSS, <3s generation, <500KB
- ✅ **WCAG 2.2 AA** - Keyboard navigation, screen readers, color contrast
- ✅ **High Performance** - <1.5s load, <100KB bundle, Lighthouse ≥95
- ✅ **OWASP Top 10** - XSS, CSRF, SQL injection prevention
- ✅ **Legal Compliance** - GDPR, CCPA, COPPA, Privacy Shield

**Total Components:** 5 (Header, TOC, Content, Footer, Version History)
**Total Test Categories:** 10 (per README template)
**Critical User Flows:** 6 (View, Navigate, Print, PDF, Contact, Version History)
