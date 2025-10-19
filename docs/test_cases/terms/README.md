# Terms of Service Page - Test Documentation

**Page URL:** `/terms`
**Authentication:** Not required (public page)
**Purpose:** Display Terms of Service legal document with version tracking

## Feature Overview

The Terms of Service page is a public legal document page providing:
- **Complete Legal Agreement** - Comprehensive terms and conditions for Bloomly service usage
- **Version Tracking** - Last updated date and version number display
- **Section Navigation** - Table of contents with anchor links to major sections
- **Responsive Layout** - Mobile-first design optimized for legal document readability
- **Print Support** - CSS print styles for physical/PDF document generation
- **Accessibility Compliance** - WCAG 2.2 AA for assistive technology compatibility
- **Legal Contact** - Direct contact information for terms-related inquiries

---

## Legal Sections Structure

### 1. Introduction
- Service overview and agreement scope
- Acceptance of terms by continued use
- Eligibility requirements (18+ years, business account)
- Jurisdiction and governing law

### 2. Account Terms
- Account creation requirements
- Account security responsibilities
- Account suspension and termination conditions
- Data retention after account closure

### 3. Service Description
- Features and capabilities provided
- Service availability and uptime guarantees (99.9% SLA)
- Planned maintenance windows
- Beta features disclaimer

### 4. User Responsibilities
- Prohibited uses and content guidelines
- Copyright and intellectual property compliance
- Instagram Terms of Service compliance (required)
- Data privacy and security obligations

### 5. Subscription and Billing
- Tier pricing (Free, Professional $29/mo, Enterprise $99/mo)
- Billing cycle and payment terms
- Refund policy (30-day money-back guarantee)
- Automatic renewal and cancellation

### 6. Intellectual Property
- Bloomly platform ownership
- User-generated content license grant
- AI-generated content ownership
- Third-party content attribution

### 7. Limitation of Liability
- Service provided "as is" without warranties
- Liability limitations and caps
- Indemnification requirements
- Force majeure provisions

### 8. Privacy and Data
- Reference to Privacy Policy
- Data processing and storage locations
- GDPR/CCPA compliance commitments
- Data portability and deletion rights

### 9. Modifications to Terms
- Right to modify terms with notice (30 days)
- Notification methods (email, in-app banner)
- Continued use constitutes acceptance
- Version history availability

### 10. Dispute Resolution
- Informal dispute resolution process
- Arbitration agreement (opt-out available)
- Class action waiver
- Governing law (Delaware, USA)

### 11. Contact Information
- Legal inquiries: legal@bloomly.io
- General support: support@bloomly.io
- Physical address: [Company Address]
- Business hours: Monday-Friday 9am-5pm EST

---

## Version Information

**Current Version:** 2.1
**Last Updated:** January 15, 2025
**Effective Date:** February 1, 2025
**Previous Version:** 2.0 (archived, accessible via version history)

**Version History:**
- v2.1 (Jan 15, 2025): Updated data processing terms for GDPR compliance
- v2.0 (Oct 1, 2024): Added Enterprise tier terms and SLA guarantees
- v1.5 (Jul 1, 2024): Updated refund policy to 30-day guarantee
- v1.0 (Jan 1, 2024): Initial Terms of Service

---

## UI Components

### Page Header
- Page title: "Terms of Service"
- Last updated date: "Last updated: January 15, 2025"
- Version number: "Version 2.1"
- Effective date: "Effective: February 1, 2025"

### Table of Contents
- Sticky sidebar navigation (desktop)
- Collapsible accordion (mobile)
- Active section highlighting
- Smooth scroll to section on click
- Progress indicator (scroll percentage)

### Legal Content
- Clear typography hierarchy (H1, H2, H3 headings)
- Numbered sections and subsections
- Definition callouts (e.g., "Service", "User Content")
- Important notices highlighted (warning boxes)
- External links open in new tab

### Footer Actions
- "Print Terms" button
- "Download PDF" button
- "Email Legal Team" button
- "Return to Home" link

---

## Responsive Design

### Breakpoints

| Device | Width | Layout | TOC Position |
|--------|-------|--------|--------------|
| Mobile | 320-639px | Single column | Top (collapsible) |
| Tablet | 640-1023px | Single column | Left sidebar |
| Desktop | 1024px+ | Two column | Sticky left sidebar |

### Mobile Optimizations
- Collapsible table of contents
- Larger touch targets for links (44x44px minimum)
- Optimized line length (60-75 characters)
- Increased line height (1.6) for readability
- Bottom navigation bar (home, print, contact)

---

## Accessibility (WCAG 2.2 AA)

### Semantic HTML
```html
<main role="main" aria-label="Terms of Service">
  <article>
    <header>
      <h1>Terms of Service</h1>
      <p class="last-updated">Last updated: <time datetime="2025-01-15">January 15, 2025</time></p>
    </header>

    <nav aria-label="Table of Contents">
      <h2>Contents</h2>
      <ul>
        <li><a href="#introduction">1. Introduction</a></li>
        <!-- ... -->
      </ul>
    </nav>

    <section id="introduction">
      <h2>1. Introduction</h2>
      <!-- Content -->
    </section>
  </article>
</main>
```

### Keyboard Navigation
- All interactive elements keyboard accessible
- Skip links to main content and sections
- Focus indicators visible (2px outline)
- Tab order follows document flow

### Screen Reader Support
- Semantic headings hierarchy
- ARIA labels for navigation landmarks
- Alt text for informational graphics
- Skip navigation links

### Color Contrast
- Text: 4.5:1 minimum ratio
- Links: 3:1 minimum (underlined for clarity)
- Headings: 4.5:1 minimum
- Warning boxes: 7:1 for emphasis

---

## Print Support

### Print Styles (@media print)
- Remove navigation and interactive elements
- Optimize for A4/Letter paper size
- Page breaks at section boundaries
- Print-friendly headers and footers
- Include effective date and version on every page
- QR code to online version

**Print CSS Example:**
```css
@media print {
  nav, footer, .print-button {
    display: none;
  }

  body {
    font-size: 12pt;
    line-height: 1.5;
    color: #000;
  }

  h1, h2, h3 {
    page-break-after: avoid;
  }

  section {
    page-break-before: always;
  }

  a {
    text-decoration: underline;
    color: #000;
  }

  a[href^="http"]::after {
    content: " (" attr(href) ")";
    font-size: 0.8em;
  }
}
```

---

## Performance Requirements

| Metric | Target | Measurement |
|--------|--------|-------------|
| Page Load Time | <1.5s | Time to Interactive |
| LCP (Largest Contentful Paint) | <2.0s | Main content visible |
| FID (First Input Delay) | <100ms | TOC link click |
| CLS (Cumulative Layout Shift) | <0.05 | Zero layout shift expected |
| TTFB (Time to First Byte) | <400ms | Server response |
| Lighthouse Score | ≥95 | Performance, Accessibility, Best Practices, SEO |

---

## SEO Optimization

### Meta Tags
```html
<title>Terms of Service - Bloomly</title>
<meta name="description" content="Read Bloomly's Terms of Service covering account usage, billing, intellectual property, and legal responsibilities.">
<meta name="robots" content="index, follow">
<link rel="canonical" href="https://bloomly.io/terms">
```

### Structured Data (JSON-LD)
```json
{
  "@context": "https://schema.org",
  "@type": "WebPage",
  "name": "Terms of Service",
  "description": "Legal terms and conditions for Bloomly service",
  "publisher": {
    "@type": "Organization",
    "name": "Bloomly",
    "url": "https://bloomly.io"
  },
  "datePublished": "2024-01-01",
  "dateModified": "2025-01-15"
}
```

---

## Legal Compliance

### GDPR Compliance
- Data processing terms explicitly stated
- Data subject rights clearly outlined
- Data retention periods specified
- DPO contact information provided

### CCPA Compliance
- Consumer rights disclosure
- Do Not Sell notice (N/A - no data selling)
- Opt-out mechanisms described
- California-specific contact information

### Accessibility Compliance
- WCAG 2.2 Level AA conformance
- Section 508 compliance (U.S. federal)
- ADA Title III compliance (public accommodation)

### Electronic Signatures
- ESIGN Act compliance (acceptance via continued use)
- Clickwrap agreement on signup
- Version acceptance tracking in database

---

## Change Management

### Notification Process
1. **30 Days Before Effective Date:** Email notification sent to all users
2. **14 Days Before:** In-app banner displayed on dashboard
3. **7 Days Before:** Second email reminder with summary of changes
4. **Effective Date:** New terms become active, old version archived

### Version Control
- All versions stored in database with timestamps
- Previous versions accessible via dropdown selector
- Diff view showing changes between versions
- User acceptance tracking (timestamp, IP address)

### Material Changes
- Highlighted in notification emails
- Summary section at top of new version
- Option to reject and cancel account (within 30 days)

---

## Error Handling

### Page Load Failure
```typescript
try {
  const terms = await fetchTermsContent()
} catch (error) {
  // Fallback: Display cached version with notice
  displayCachedTerms()
  showNotice('Displaying cached version. Please refresh.')
}
```

### PDF Generation Failure
```typescript
try {
  const pdf = await generatePDF()
} catch (error) {
  toast.error('PDF generation failed. Please try printing instead.')
  openPrintDialog()
}
```

---

## Testing Strategy

### Unit Tests (Jest)
- Content section rendering
- Version display accuracy
- Table of contents generation
- Anchor link navigation

### Integration Tests (Playwright)
- Full page load and rendering
- Navigation between sections
- Print functionality
- PDF download
- Email contact link

### E2E Tests (Playwright)
- Complete user flow (landing → terms → accept → signup)
- Cross-browser compatibility
- Mobile responsiveness
- Accessibility compliance

### Legal Review Tests
- Annual legal team review and approval
- Compliance with updated regulations
- Accuracy of contact information
- Version history integrity

---

## Related Documentation

- [Privacy Policy Test Cases](../privacy/README.md) - Complementary legal document
- [Sign Up Test Cases](../signup/README.md) - Terms acceptance during registration
- [Dashboard Test Cases](../dashboard/README.md) - Terms update notification banner

---

## Summary

The Terms of Service page provides:
- ✅ **Complete Legal Agreement** - 11 sections covering all service aspects
- ✅ **Version Tracking** - v2.1, updated January 15, 2025
- ✅ **Responsive Design** - Mobile-first, 320px - 2560px
- ✅ **Accessibility** - WCAG 2.2 AA compliant
- ✅ **Print Support** - Optimized print styles and PDF export
- ✅ **SEO Optimized** - Structured data, meta tags
- ✅ **Legal Compliance** - GDPR, CCPA, ESIGN Act
- ✅ **Change Management** - 30-day notice, version history
- ✅ **High Performance** - <1.5s load time, Lighthouse ≥95

**Total Components:** 8 (Header, TOC, Content Sections, Version Info, Print Button, PDF Export, Contact Links, Footer)
**Total Test Categories:** 10 (per README template)
**Critical User Flows:** 5 (View Terms, Navigate Sections, Print, Download PDF, Contact Legal)
