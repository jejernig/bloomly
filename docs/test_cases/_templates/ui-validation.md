# UI/UX Validation: [FEATURE_NAME]

**Purpose**: Validate user interface, user experience, and visual design for [FEATURE_NAME]

## UI Component Inventory

| Component        | Element Type          | `data-testid`    | Status  | Purpose        |
| ---------------- | --------------------- | ---------------- | ------- | -------------- |
| [Component Name] | Button/Form/Modal/etc | `[testid-value]` | ✅ / ⛔ | [What it does] |
| [Component Name] | Button/Form/Modal/etc | `[testid-value]` | ✅ / ⛔ | [What it does] |

Legend: ✅ implemented, ⛔ missing instrumentation

## Layout Validation

### Page Structure

- [ ] Proper heading hierarchy (h1 → h2 → h3)
- [ ] Semantic HTML elements used correctly
- [ ] ARIA landmarks defined (header, nav, main, aside, footer)
- [ ] Logical reading order maintained
- [ ] Visual hierarchy clear and consistent

### Responsive Design

- [ ] **Mobile (320px-767px)**: [Expected behavior]
- [ ] **Tablet (768px-1023px)**: [Expected behavior]
- [ ] **Desktop (1024px+)**: [Expected behavior]
- [ ] Touch targets ≥44x44px (iOS) / ≥48x48px (Material)
- [ ] Text scales properly from 200% zoom
- [ ] No horizontal scrolling at standard viewports

## Typography Validation

### Text Hierarchy

- [ ] **Heading 1**: [Size, weight, color] - Used for [purpose]
- [ ] **Heading 2**: [Size, weight, color] - Used for [purpose]
- [ ] **Heading 3**: [Size, weight, color] - Used for [purpose]
- [ ] **Body Text**: [Size, weight, color, line-height]
- [ ] **Small Text**: [Size, weight, color] - Used for [purpose]

### Readability

- [ ] Line length: 45-75 characters for optimal readability
- [ ] Line height: 1.5-1.8 for body text
- [ ] Paragraph spacing: Clear visual separation
- [ ] Font contrast: Meets WCAG AA (4.5:1 normal, 3:1 large)

## Color and Contrast

### Color Palette Usage

- [ ] **Primary Color**: [Hex code] - Used for [buttons, links, etc.]
- [ ] **Secondary Color**: [Hex code] - Used for [purpose]
- [ ] **Success State**: [Hex code] - Used for [confirmations, success messages]
- [ ] **Warning State**: [Hex code] - Used for [warnings, cautions]
- [ ] **Error State**: [Hex code] - Used for [errors, validation failures]

### Contrast Ratios

- [ ] Normal text (≥4.5:1 WCAG AA): All text validated
- [ ] Large text (≥3:1 WCAG AA): Headings validated
- [ ] UI components (≥3:1): Buttons, form fields, icons
- [ ] Focus indicators: Visible and meets contrast requirements
- [ ] Color not sole indicator: Information conveyed multiple ways

## Interactive Elements

### Buttons

- [ ] **Primary Button**: [Style, hover state, focus state, disabled state]
- [ ] **Secondary Button**: [Style, hover state, focus state, disabled state]
- [ ] **Icon Button**: [Size, touch target, ARIA label]
- [ ] Consistent button sizing across similar actions
- [ ] Clear visual affordance (looks clickable)

### Form Controls

- [ ] **Text Input**: [Style, focus state, error state, disabled state]
- [ ] **Checkbox**: [Size, checked state, indeterminate state]
- [ ] **Radio Button**: [Size, selected state, grouped properly]
- [ ] **Select Dropdown**: [Style, open state, keyboard navigation]
- [ ] **Toggle Switch**: [Style, on/off states, accessibility]

### Links

- [ ] Underlined or otherwise visually distinct from text
- [ ] Hover state clearly indicates interactivity
- [ ] Focus state visible for keyboard navigation
- [ ] Visited links distinguished (when applicable)

## Loading and Feedback States

### Loading Indicators

- [ ] **Page Load**: Skeleton screens / shimmer effects
- [ ] **Button Submit**: Spinner with disabled state
- [ ] **Data Fetch**: Loading spinner with descriptive text
- [ ] **Progress Bar**: For multi-step processes
- [ ] Timeout handling: Error state after [X seconds]

### User Feedback

- [ ] **Success Messages**: [Style, duration, dismissible]
- [ ] **Error Messages**: [Style, persistence, actionable]
- [ ] **Warning Messages**: [Style, icon, clarity]
- [ ] **Info Messages**: [Style, placement, timing]
- [ ] Toast/Snackbar positioning: Consistent and accessible

## Accessibility Validation

### Keyboard Navigation

- [ ] All interactive elements reachable via Tab
- [ ] Logical tab order (top to bottom, left to right)
- [ ] Focus indicators visible and clear
- [ ] Escape key closes modals/dropdowns
- [ ] Arrow keys navigate within components (dropdowns, tabs)

### Screen Reader Support

- [ ] Images have alt text (or marked decorative)
- [ ] Form inputs have associated labels
- [ ] ARIA labels for icon buttons
- [ ] Status messages announced (ARIA live regions)
- [ ] Error messages programmatically associated with inputs

### Motion and Animation

- [ ] Respects `prefers-reduced-motion` setting
- [ ] Animations < 5 seconds or user-dismissible
- [ ] No flashing content (seizure risk)
- [ ] Autoplay disabled or user-controllable
- [ ] Parallax/motion effects toggleable

## Visual Consistency

### Component Reuse

- [ ] Uses design system components (Material Dashboard 3 PRO)
- [ ] Consistent spacing scale (8px grid system)
- [ ] Consistent border radius values
- [ ] Consistent shadow/elevation system
- [ ] Icon style consistent (outlined vs filled)

### Dark Mode Support

- [ ] Color palette adapts for dark theme
- [ ] Contrast ratios maintained in dark mode
- [ ] Images/icons visible in both themes
- [ ] Brand colors adjusted appropriately
- [ ] User preference persists across sessions

## Error States and Edge Cases

### Form Validation

- [ ] Real-time validation (on blur or submit)
- [ ] Clear, specific error messages
- [ ] Error messages positioned near relevant fields
- [ ] Multiple errors handled gracefully
- [ ] Success state indicated clearly

### Empty States

- [ ] **No Data**: Helpful message with next steps
- [ ] **No Search Results**: Suggestions to adjust search
- [ ] **No Items in List**: Call to action to create first item
- [ ] Illustration/icon appropriate and clear

### Error Pages

- [ ] **404 Not Found**: Clear, helpful, provides navigation
- [ ] **403 Forbidden**: Explains access restriction
- [ ] **500 Server Error**: Apologetic, provides action
- [ ] **Network Offline**: Explains connectivity issue

## Performance and Optimization

### Page Load

- [ ] First Contentful Paint (FCP) ≤1.8s
- [ ] Largest Contentful Paint (LCP) ≤2.5s
- [ ] Cumulative Layout Shift (CLS) ≤0.1
- [ ] Time to Interactive (TTI) ≤3.8s
- [ ] Images lazy-loaded below fold

### Interaction Responsiveness

- [ ] Button clicks respond ≤100ms
- [ ] Form field interactions smooth
- [ ] Scroll performance 60fps
- [ ] No janky animations
- [ ] Debounced search/filter inputs

## Test Coverage

- [ ] All UI components instrumented with data-testid
- [ ] Responsive design tested at all breakpoints
- [ ] Accessibility compliance validated (WCAG AA)
- [ ] Color contrast verified with tools
- [ ] Keyboard navigation tested
- [ ] Screen reader compatibility verified
- [ ] Loading and error states captured
- [ ] Cross-browser testing completed (Chrome, Firefox, Safari)
- [ ] Performance metrics meet thresholds
- [ ] Dark mode tested and validated

## Visual Regression Testing

- [ ] Baseline screenshots captured for all states
- [ ] Regression tests configured for Playwright
- [ ] Critical user flows have visual validation
- [ ] Component library snapshots maintained

## Reference

- **Instrumentation Checklist**: `docs/test_cases/instrumentation-checklist.md`
- **Design System**: Material Dashboard 3 PRO React documentation
- **WCAG Guidelines**: https://www.w3.org/WAI/WCAG22/quickref/
- **Color Contrast Tool**: https://webaim.org/resources/contrastchecker/
