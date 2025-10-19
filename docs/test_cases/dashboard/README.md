# Dashboard Page - Test Documentation

**Page URL:** `/dashboard`
**Authentication:** Required (protected route)
**Purpose:** Main hub for authenticated users to view stats, access features, and manage content

## Feature Overview

The Dashboard page serves as the central hub for authenticated Bloomly users, providing:
- **Quick Actions** - 4 shortcut cards to key features (AI editor, templates, Instagram, analytics)
- **Dashboard Overview** - 4 stat cards showing posts, engagement, followers, AI usage
- **Usage Stats** - Tier-based resource consumption with progress bars
- **Recent Projects** - Last 3 edited projects with quick edit access
- **Popular Templates** - 4 featured templates to jumpstart content creation

### Page Structure

```
Dashboard
├── Quick Actions (4 cards)
│   ├── Create with AI → /editor?ai=true
│   ├── Browse Templates → /templates
│   ├── Connect Instagram → /instagram/connect
│   └── View Analytics → /analytics
├── Dashboard Overview (4 stats)
│   ├── Posts Created (count + change %)
│   ├── Engagement Rate (% + change %)
│   ├── Followers (count + change %)
│   └── AI Generations Used (used/total + remaining)
├── Usage Stats (tier-based)
│   ├── AI Generations (with progress bar)
│   ├── Projects (with progress bar)
│   ├── Instagram Accounts (with progress bar)
│   └── Upgrade CTA (Free tier only)
├── Recent Projects (max 3)
│   └── Project cards with edit/menu actions
└── Popular Templates (4 templates)
    └── Template grid (2 columns)
```

---

## Authentication & Authorization

### Access Control

**Protected Route** - Requires authentication via Supabase Auth:

```typescript
// src/app/dashboard/page.tsx
useEffect(() => {
  if (!isLoading && !user) {
    router.push('/auth/signin')
  }
}, [user, isLoading, router])
```

**User States:**
- ✅ **Authenticated User** - Full access to dashboard
- ❌ **Unauthenticated** - Redirect to `/auth/signin`
- ⏳ **Loading State** - Show loading spinner with message "Loading your dashboard..."

**Session Management:**
- Session stored in httpOnly, secure, SameSite cookies
- Session auto-refreshed via Supabase client
- Session timeout after 1 hour of inactivity
- Zustand store (`useAuthStore`) manages user state

### Middleware

```typescript
// src/middleware.ts
export async function middleware(request: NextRequest) {
  const { data: { session } } = await supabase.auth.getSession()

  if (!session && request.nextUrl.pathname.startsWith('/dashboard')) {
    return NextResponse.redirect(new URL('/auth/signin', request.url))
  }

  return NextResponse.next()
}
```

---

## Quick Actions Component

**Location:** `src/components/dashboard/QuickActions.tsx`
**Purpose:** Provide quick navigation to key features

### Actions

| Action | Description | Destination | Icon | Color |
|--------|-------------|-------------|------|-------|
| Create with AI | Generate captions and images with AI | `/editor?ai=true` | Wand2 | Primary (blue) |
| Browse Templates | Choose from 15+ fashion templates | `/templates` | Image | Secondary (purple) |
| Connect Instagram | Link your Instagram business account | `/instagram/connect` | Instagram | Pink |
| View Analytics | Track your post performance | `/analytics` | BarChart3 | Indigo |

### UI Specifications

**Layout:** Grid (1 column mobile, 2 columns sm, 4 columns lg)
**Card Design:**
- Border: 1px solid #E5E7EB (gray-200), hover #D1D5DB (gray-300)
- Padding: 16px
- Border radius: 8px
- Hover shadow: md
- Transition: all 0.2s

**Typography:**
- Action name: 16px, font-medium, #111827 (gray-900)
- Description: 14px, #6B7280 (gray-500)

**Icon Container:**
- Size: 20x20px icon
- Padding: 8px
- Border radius: 8px
- Background: Action-specific color

---

## Dashboard Overview Component

**Location:** `src/components/dashboard/DashboardOverview.tsx`
**Purpose:** Display key performance metrics with change indicators

### API Endpoint

**GET** `/dashboard-stats`

**Response Schema:**
```typescript
interface DashboardData {
  postsCreated: {
    value: number    // Total posts created
    change: number   // % change from previous period
  }
  engagementRate: {
    value: number    // Engagement rate %
    change: number   // % change from previous period
  }
  followers: {
    value: number    // Total followers
    change: number   // % change from previous period
  }
  aiGenerations: {
    used: number     // AI generations used this month
    total: number    // Total AI generations available
  }
}
```

**Example Response:**
```json
{
  "postsCreated": { "value": 24, "change": 12 },
  "engagementRate": { "value": 4.2, "change": 8 },
  "followers": { "value": 2400, "change": 5 },
  "aiGenerations": { "used": 18, "total": 100 }
}
```

### Stat Cards

| Stat | Value Format | Change Format | Icon |
|------|-------------|---------------|------|
| Posts Created | Integer | `+12%` or `-5%` | BarChart3 |
| Engagement Rate | `4.2%` | `+8%` or `-3%` | TrendingUp |
| Followers | `2.4K` or `1.2M` | `+5%` or `-2%` | Users |
| AI Generations Used | `18/100` | `82 left` | Zap |

**Number Formatting:**
- < 1,000: Display as-is (e.g., 247)
- 1,000 - 999,999: Display as K (e.g., 2.4K)
- ≥ 1,000,000: Display as M (e.g., 1.2M)

**Change Indicators:**
- Positive: Green text (#16A34A), `+` prefix
- Negative: Red text (#DC2626), `-` prefix
- Neutral: Gray text (#6B7280), no prefix

### Error Handling

**Fallback Data:** If API fails, display static fallback data and clear error state:
```typescript
const fallbackData: DashboardData = {
  postsCreated: { value: 24, change: 12 },
  engagementRate: { value: 4.2, change: 8 },
  followers: { value: 2400, change: 5 },
  aiGenerations: { used: 18, total: 100 }
}
```

**Retry Logic:**
- Manual retry button ("Try Again") shown on persistent errors
- No automatic retry (user-initiated only)

**Loading State:**
- 4 skeleton stat cards with shimmer animation
- Height: 112px per card
- Animation: pulse (1.5s duration)

---

## Usage Stats Component

**Location:** `src/components/dashboard/UsageStats.tsx`
**Purpose:** Display subscription tier limits and current usage with progress bars

### Subscription Tiers

**Tier Limits:**
```typescript
const SUBSCRIPTION_LIMITS = {
  free: {
    aiGenerationsPerMonth: 5,
    projectsLimit: 3,
    instagramAccountsLimit: 1
  },
  professional: {
    aiGenerationsPerMonth: 100,
    projectsLimit: 50,
    instagramAccountsLimit: 3
  },
  enterprise: {
    aiGenerationsPerMonth: -1,  // Unlimited
    projectsLimit: -1,           // Unlimited
    instagramAccountsLimit: 10
  }
}
```

### Usage Items

| Item | Icon | Color | Limit Format |
|------|------|-------|--------------|
| AI Generations | Zap | Purple | `18 of 100` or `18 of Unlimited` |
| Projects | Image | Blue | `5 of 3` |
| Instagram Accounts | Instagram | Pink | `1 of 1` |

**Progress Bars:**
- Height: 8px (h-2)
- Color: Default primary-600, Orange if near limit
- Calculation: `(used / limit) * 100`
- Capped at 100% max
- Hidden for unlimited limits (`-1`)

**Near Limit Indicator:**
- Threshold: ≥80% of limit
- Visual: Orange border (border-orange-200), orange background (bg-orange-50)
- Badge: "Near limit" (orange-600 text, orange-100 background)

### Upgrade CTA (Free Tier Only)

**Location:** Bottom of Usage Stats section
**Design:** Gradient background (primary-50 to secondary-50)
**Content:**
- Heading: "Unlock unlimited potential"
- Description: "Upgrade to Pro for unlimited AI generations, more projects, and advanced features."
- Button: "View Plans" → `/settings`
- Icon: Crown (primary-600)

**Behavior:**
- Only shown for Free tier users
- Hidden for Professional/Enterprise users

---

## Recent Projects Component

**Location:** `src/components/dashboard/RecentProjects.tsx`
**Purpose:** Display last 3 edited projects with quick actions

### API Integration

**Endpoint:** `GET /projects` (from `projectsAPIWithRetry.list()`)
**Retry Logic:**
- Max 3 retries with exponential backoff
- Retry on 5xx server errors
- No retry on 4xx client errors

**Sorting:**
```typescript
const sortedProjects = response.data
  .sort((a, b) => {
    const aDate = new Date(a.updatedAt || 0)
    const bDate = new Date(b.updatedAt || 0)
    return bDate.getTime() - aDate.getTime()
  })
  .slice(0, 3) // Limit to 3 most recent
```

### Project Card Structure

**Layout:**
```
┌─────────────────────────────────────────────┐
│ [📸] Project Title [draft]  [Edit] [⋮]     │
│      📅 2 hours ago                          │
└─────────────────────────────────────────────┘
```

**Elements:**
- **Thumbnail:** 48x48px emoji icon (📸) with gradient background
- **Title:** 14px font-medium, gray-900
- **Status Badge:** Rounded pill (optional)
  - Published: Green (bg-green-100, text-green-700)
  - Scheduled: Blue (bg-blue-100, text-blue-700)
  - Draft: Gray (bg-gray-100, text-gray-700)
- **Timestamp:** Relative time (e.g., "2 hours ago", "3 days ago")
- **Edit Button:** Edit3 icon → `/editor?project={id}`
- **Menu Button:** MoreHorizontal icon (future actions)

### Relative Time Formatting

| Time Difference | Format |
|----------------|--------|
| < 1 hour | `N minutes ago` |
| 1-23 hours | `N hours ago` |
| 1 day | `1 day ago` |
| 2+ days | `N days ago` |

### Empty State

**Condition:** No projects exist
**Design:**
- Icon: Edit3 (gray-400, 48x48px)
- Message: "No projects yet"
- CTA: "Create your first post" → `/editor`

### Error State

**Condition:** API call fails after retries
**Design:**
- Icon: AlertCircle (red-400, 48x48px)
- Error message: Dynamic error text
- Retry button: "Try Again" with RefreshCcw icon
- User-initiated retry only (no auto-retry)

### Loading State

**Design:**
- 3 skeleton project cards
- Each card: 84px height
- Shimmer animation (pulse, 1.5s)

---

## Popular Templates Component

**Location:** `src/components/templates/TemplateGrid.tsx` (reused)
**Purpose:** Display 4 featured templates to inspire users

### Props Configuration

```typescript
<TemplateGrid
  limit={4}               // Show only 4 templates
  showHeader={false}      // Hide header (already shown in parent)
  className="grid-cols-2" // Force 2 columns
/>
```

**Grid Layout:**
- Mobile: 2 columns (grid-cols-2)
- Tablet: 2 columns (unchanged)
- Desktop: 2 columns (unchanged)

**Template Categories:**
- Fashion Boutique
- New Arrivals
- Sale Promotion
- Product Showcase

**Card Design:**
- Aspect ratio: 1:1 (square)
- Border radius: 8px
- Hover: Scale 1.02, shadow-lg
- Transition: all 0.2s

---

## Responsive Design

### Breakpoints

| Device | Width | Layout Changes |
|--------|-------|----------------|
| Mobile | 320-639px | Single column, stacked sections |
| Tablet | 640-1023px | 2-column grids for Quick Actions |
| Desktop | 1024-1279px | 4-column Quick Actions, 2-column Projects/Templates |
| Large | 1280px+ | Full layout with optimized spacing |

### Mobile Optimizations

**Quick Actions:** 1 column stack (each action gets full width)
**Overview Stats:** 1 column stack (vertical stat cards)
**Recent Projects/Templates:** Single column (no side-by-side)

**Typography Scale (Mobile):**
- H1 (Page title): 24px → 32px (sm+)
- Stat values: 20px → 24px (sm+)
- Card text: 14px (unchanged)

---

## Performance Requirements

### Core Web Vitals

| Metric | Target | Measurement |
|--------|--------|-------------|
| LCP (Largest Contentful Paint) | <2.5s | Dashboard Overview stat cards |
| FID (First Input Delay) | <100ms | Quick Action clicks |
| CLS (Cumulative Layout Shift) | <0.1 | Skeleton → content transitions |
| TTFB (Time to First Byte) | <500ms | Initial page load |

### API Response Times

| Endpoint | Target | Timeout |
|----------|--------|---------|
| `/dashboard-stats` | <1s | 10s |
| `/projects` (list) | <1s | 10s |
| `/templates` (featured) | <1s | 10s |

### Resource Optimization

**Bundle Sizes:**
- JavaScript: <200KB (initial)
- CSS: <50KB
- Total page weight: <500KB

**Caching:**
- Static assets: 1 year (`max-age=31536000`)
- API responses: No cache (`no-store`)
- SWR (stale-while-revalidate) for dashboard stats

### Loading Performance

**Skeleton Loading:**
- All sections show skeleton immediately (<100ms)
- Skeleton → content transition: fade-in (200ms)
- No layout shift (skeleton matches content height)

**Concurrent Loading:**
```typescript
// All API calls made in parallel
Promise.all([
  fetchDashboardStats(),
  fetchRecentProjects(),
  fetchPopularTemplates()
])
```

---

## Error States & Recovery

### Network Errors

**Condition:** Offline, timeout, or network failure
**Behavior:**
1. Show inline error message in affected component
2. Retry button for user-initiated recovery
3. Toast notification: "Network error. Please check your connection."

**Components with Error Handling:**
- Dashboard Overview (fallback to static data + toast)
- Recent Projects (error UI + retry button)
- Popular Templates (delegated to TemplateGrid)

### API Errors

| Status Code | Error Message | Behavior |
|-------------|---------------|----------|
| 400 | "Invalid request" | Show error, no retry |
| 401 | "Unauthorized" | Redirect to `/auth/signin` |
| 403 | "Access denied" | Show error, suggest contacting support |
| 404 | "Not found" | Show empty state |
| 429 | "Too many requests" | Show error, suggest waiting 1 minute |
| 500 | "Server error" | Show error + retry button |
| 503 | "Service unavailable" | Show error + retry button |

### Session Expiration

**Detection:** `useAuthStore.user` becomes `null` while on protected page
**Behavior:**
1. Redirect to `/auth/signin`
2. Toast notification: "Your session has expired. Please sign in again."
3. Preserve intended destination via `?redirect=/dashboard`

---

## Accessibility (WCAG 2.2 Level AA)

### Keyboard Navigation

**Tab Order:**
1. Quick Action cards (1-4)
2. Dashboard stat cards (1-4)
3. Usage stats section (including Upgrade button if visible)
4. Recent Projects "View all" link
5. Recent Project edit buttons (1-3)
6. Recent Project menu buttons (1-3)
7. Popular Templates "View all" link (if present)
8. Template cards (1-4)

**Focus Indicators:**
- All interactive elements: 2px solid outline (#2563EB, blue-600)
- Offset: 2px
- Border radius: 4px

### Screen Reader Support

**ARIA Labels:**
```html
<!-- Quick Actions -->
<nav aria-label="Quick actions">
  <a href="/editor?ai=true" aria-label="Create with AI: Generate captions and images with AI">

<!-- Dashboard Overview -->
<section aria-label="Dashboard overview statistics">
  <div role="group" aria-label="Posts created: 24, up 12 percent">

<!-- Recent Projects -->
<section aria-label="Recent projects">
  <ul role="list" aria-label="Your 3 most recent projects">
```

**Live Regions:**
```html
<!-- Error messages -->
<div role="alert" aria-live="assertive">Network error. Please try again.</div>

<!-- Loading state -->
<div role="status" aria-live="polite">Loading dashboard data...</div>
```

### Color Contrast

| Element | Background | Text | Ratio | Status |
|---------|-----------|------|-------|--------|
| Page title | #F9FAFB | #111827 | 14.5:1 | ✅ AAA |
| Stat value | #FFFFFF | #111827 | 16.1:1 | ✅ AAA |
| Change positive | #FFFFFF | #16A34A | 6.8:1 | ✅ AA |
| Change negative | #FFFFFF | #DC2626 | 6.3:1 | ✅ AA |
| Button primary | #2563EB | #FFFFFF | 8.6:1 | ✅ AAA |
| Card description | #FFFFFF | #6B7280 | 7.1:1 | ✅ AAA |

---

## Security Considerations

### Authentication Security

1. **Session Validation:**
   - Every page load checks `useAuthStore.user`
   - Server-side session validation via middleware
   - No client-only auth checks

2. **Session Storage:**
   - httpOnly cookies (not accessible via JavaScript)
   - Secure flag (HTTPS only)
   - SameSite=Lax (CSRF protection)

3. **Automatic Redirect:**
   - Unauthenticated users → `/auth/signin`
   - Expired sessions → `/auth/signin?redirect=/dashboard`

### Data Security

1. **API Security:**
   - All endpoints require valid session token
   - Row Level Security (RLS) enforced in Supabase
   - User can only access their own data

2. **No Sensitive Data Exposure:**
   - No password hashes in responses
   - No email addresses of other users
   - No subscription payment details

### XSS Prevention

1. **React Auto-Escaping:**
   - All user-generated content escaped by default
   - No `dangerouslySetInnerHTML` usage

2. **Content Security Policy (CSP):**
```http
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'unsafe-inline' 'unsafe-eval';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: https:;
  font-src 'self' data:;
  connect-src 'self' https://*.supabase.co;
```

---

## Testing Strategy

### Unit Tests (Jest + React Testing Library)

**Coverage:** 80%+ for components
**Test Files:**
- `QuickActions.test.tsx`
- `DashboardOverview.test.tsx`
- `UsageStats.test.tsx`
- `RecentProjects.test.tsx`

**Key Tests:**
- Component renders without errors
- Quick Actions navigate to correct URLs
- Stats display correctly formatted numbers
- Usage progress bars calculate correctly
- Recent Projects sort by updatedAt descending
- Error states display properly
- Retry buttons trigger refetch

### Integration Tests (Playwright)

**Coverage:** Critical user flows
**Test Files:**
- `dashboard.spec.ts`
- `dashboard-auth.spec.ts`
- `dashboard-responsive.spec.ts`

**Key Tests:**
- Authenticated user sees dashboard (green path)
- Unauthenticated user redirects to sign in
- Quick Actions navigate correctly
- Recent Projects edit button works
- Upgrade CTA only shows for Free tier
- Error retry buttons work
- Mobile layout renders correctly

### E2E Tests (Playwright)

**Coverage:** Full user journeys
**Test Files:**
- `dashboard-to-editor.spec.ts`
- `dashboard-to-templates.spec.ts`
- `dashboard-session-expiry.spec.ts`

**Key Tests:**
- Sign in → Dashboard → Create with AI → Editor
- Dashboard → Browse Templates → Template selection
- Session expires → Redirect → Sign in → Return to Dashboard
- Dashboard API error → Retry → Success

---

## Related Documentation

- [Sign In Test Cases](../sign-in/README.md) - Authentication flow
- [Editor Test Cases](../editor/README.md) - Canvas editor integration
- [Projects Test Cases](../projects/README.md) - Project management
- [Templates Test Cases](../templates/README.md) - Template selection
- [Analytics Test Cases](../analytics/README.md) - Performance tracking
- [Settings Test Cases](../settings/README.md) - Subscription management

---

## Summary

The Dashboard page is the central hub for authenticated Bloomly users, providing:
- ✅ **4 Quick Actions** for rapid feature access
- ✅ **4 Overview Stats** with change indicators
- ✅ **3 Usage Stats** with tier-based limits
- ✅ **3 Recent Projects** with quick edit
- ✅ **4 Popular Templates** for inspiration
- ✅ **Protected Route** with session validation
- ✅ **Error Recovery** with retry mechanisms
- ✅ **Mobile-First** responsive design
- ✅ **WCAG 2.2 AA** accessibility compliance
- ✅ **High Performance** (<2.5s LCP target)

**Total Components:** 6 (Page + 5 sub-components)
**Total API Endpoints:** 3 (`/dashboard-stats`, `/projects`, `/templates`)
**Total Test Categories:** 10 (per README template)
