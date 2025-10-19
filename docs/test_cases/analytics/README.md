# Analytics Page - Test Documentation

**Page URL:** `/analytics`
**Authentication:** Required (protected route)
**Purpose:** Instagram performance metrics, engagement tracking, and content insights dashboard

## Feature Overview

The Analytics Page is a comprehensive data visualization dashboard providing:
- **Performance Overview** - Key metrics summary (reach, impressions, engagement rate, follower growth)
- **Engagement Metrics** - Likes, comments, shares, saves breakdown
- **Audience Insights** - Demographics, location, active hours, growth trends
- **Content Performance** - Top posts, best performing content types
- **Time Range Filtering** - Last 7 days, 30 days, 90 days, custom range
- **Export Functionality** - CSV/PDF export for reports
- **Chart Visualizations** - Line charts, bar charts, pie charts for data representation
- **Instagram Account Selector** - Switch between connected accounts (if multiple)

---

## URL Parameters

| Parameter | Type | Description | Example |
|-----------|------|-------------|------------|
| `account` | string (UUID) | Selected Instagram account ID | `?account=abc-123` |
| `range` | string | Time range filter | `?range=30d` |
| `view` | string | Active view/tab | `?view=engagement` |

---

## Analytics Metrics

### Performance Overview

```typescript
interface PerformanceMetrics {
  reach: number                  // Unique accounts reached
  impressions: number            // Total views
  engagement_rate: number        // (likes + comments + saves + shares) / reach
  profile_visits: number
  website_clicks: number
  follower_count: number
  follower_growth: number        // Change vs previous period
  follower_growth_rate: number   // Percentage change
}
```

### Engagement Breakdown

```typescript
interface EngagementMetrics {
  likes: number
  comments: number
  saves: number
  shares: number
  total_engagement: number       // Sum of all interactions
  engagement_by_day: Array<{
    date: string                 // ISO 8601 date
    likes: number
    comments: number
    saves: number
    shares: number
  }>
}
```

### Audience Insights

```typescript
interface AudienceInsights {
  demographics: {
    age_ranges: Array<{
      range: string              // "18-24", "25-34", etc.
      percentage: number
    }>
    gender: {
      male: number               // Percentage
      female: number             // Percentage
      other: number              // Percentage
    }
  }
  locations: Array<{
    city: string
    country: string
    percentage: number
  }>
  active_hours: Array<{
    hour: number                 // 0-23
    day_of_week: number          // 0-6 (Sunday-Saturday)
    engagement_rate: number
  }>
  follower_growth_chart: Array<{
    date: string                 // ISO 8601 date
    followers: number
    growth: number               // Daily change
  }>
}
```

### Content Performance

```typescript
interface ContentPerformance {
  top_posts: Array<{
    id: string
    media_url: string
    media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM'
    caption: string
    posted_at: string            // ISO 8601
    likes: number
    comments: number
    saves: number
    shares: number
    reach: number
    impressions: number
    engagement_rate: number
  }>
  content_type_breakdown: {
    images: { count: number, avg_engagement: number }
    videos: { count: number, avg_engagement: number }
    carousels: { count: number, avg_engagement: number }
  }
  best_posting_times: Array<{
    day_of_week: string
    hour: number
    avg_engagement_rate: number
  }>
}
```

---

## Time Range Options

| Range | Label | Days | API Parameter |
|-------|-------|------|---------------|
| Last 7 days | "Last 7 days" | 7 | `7d` |
| Last 30 days | "Last 30 days" | 30 | `30d` |
| Last 90 days | "Last 90 days" | 90 | `90d` |
| Custom range | User-defined | Variable | `custom:YYYY-MM-DD:YYYY-MM-DD` |

**Limitations:**
- Instagram Graph API provides data up to 2 years back
- Free tier: Last 30 days only
- Professional tier: Last 90 days
- Enterprise tier: Full 2-year access + custom ranges

---

## API Endpoints

### Analytics Overview

**GET** `/api/analytics/overview`
**Auth:** Required
**Query Params:**
- `account_id` (string, required) - Instagram account ID
- `range` (string, required) - Time range (`7d`, `30d`, `90d`, `custom:start:end`)

**Response:**
```json
{
  "reach": 12500,
  "impressions": 25000,
  "engagement_rate": 4.2,
  "profile_visits": 450,
  "website_clicks": 120,
  "follower_count": 5400,
  "follower_growth": 150,
  "follower_growth_rate": 2.85,
  "period_start": "2024-01-01T00:00:00Z",
  "period_end": "2024-01-30T23:59:59Z"
}
```

### Engagement Metrics

**GET** `/api/analytics/engagement`
**Auth:** Required
**Query Params:** Same as overview

**Response:**
```json
{
  "likes": 5200,
  "comments": 380,
  "saves": 620,
  "shares": 150,
  "total_engagement": 6350,
  "engagement_by_day": [
    {
      "date": "2024-01-01",
      "likes": 180,
      "comments": 12,
      "saves": 25,
      "shares": 5
    }
  ]
}
```

### Audience Insights

**GET** `/api/analytics/audience`
**Auth:** Required
**Query Params:** Same as overview

### Content Performance

**GET** `/api/analytics/content`
**Auth:** Required
**Query Params:** Same as overview + `limit` (number, default: 10)

### Export Analytics

**POST** `/api/analytics/export`
**Auth:** Required
**Body:**
```json
{
  "account_id": "instagram-account-id",
  "range": "30d",
  "format": "csv" | "pdf",
  "sections": ["overview", "engagement", "audience", "content"]
}
```

**Response:**
```json
{
  "download_url": "https://storage.bloomly.io/exports/analytics-report-123.csv",
  "expires_at": "2024-01-31T00:00:00Z"
}
```

---

## Chart Visualizations

### 1. Follower Growth Chart (Line Chart)

**Library:** Recharts
**Data Points:** Daily follower counts for selected range
**Features:**
- Tooltips showing exact follower count and growth on hover
- Trend line showing growth trajectory
- Responsive design (mobile-friendly)

### 2. Engagement Breakdown (Pie Chart)

**Data:** Likes, comments, saves, shares distribution
**Features:**
- Interactive legend toggle
- Percentage labels on each segment
- Color-coded by engagement type

### 3. Content Type Performance (Bar Chart)

**Data:** Average engagement by content type (images, videos, carousels)
**Features:**
- Horizontal bars for comparison
- Engagement rate displayed on bars
- Post count badge

### 4. Active Hours Heatmap

**Data:** Engagement rate by hour and day of week
**Features:**
- Color intensity represents engagement level
- Best posting time highlighted
- Tooltip with exact engagement rate

---

## Responsive Design

### Breakpoints

| Device | Width | Layout |
|--------|-------|--------|
| Mobile | 320-639px | Stacked cards, single column charts |
| Tablet | 640-1023px | 2-column grid, compact charts |
| Desktop | 1024px+ | 3-column grid, full-width charts |

### Mobile Optimizations

- Touch-friendly chart interactions
- Scrollable horizontal charts on small screens
- Collapsible sections for long data tables
- Simplified chart types (fewer data points on mobile)

---

## Performance Requirements

| Metric | Target | Measurement |
|--------|--------|-------------|
| Page Load Time | <3s | Initial render with skeleton |
| API Response | <2s | Analytics overview endpoint |
| Chart Rendering | <500ms | Recharts initialization |
| Export Generation | <10s | CSV/PDF creation |
| Data Refresh | Manual | User-triggered or auto every 5 minutes |

---

## Error Handling

### Instagram API Errors

```typescript
// Account not connected
{
  error: 'ACCOUNT_NOT_CONNECTED',
  message: 'Please connect your Instagram account first',
  action: 'redirect:/settings#instagram'
}

// Token expired
{
  error: 'TOKEN_EXPIRED',
  message: 'Instagram connection expired. Please reconnect.',
  action: 'reconnect'
}

// Insufficient permissions
{
  error: 'INSUFFICIENT_PERMISSIONS',
  message: 'This account needs business account permissions',
  action: 'upgrade_account'
}

// Rate limit exceeded
{
  error: 'RATE_LIMIT_EXCEEDED',
  message: 'Instagram API rate limit reached. Try again in 1 hour.',
  retry_after: 3600
}
```

### Data Availability Errors

```typescript
// No data for range
{
  error: 'NO_DATA_AVAILABLE',
  message: 'No analytics data available for this time range',
  suggestion: 'Try a different time range or check back later'
}

// Tier limit exceeded
{
  error: 'TIER_LIMIT_EXCEEDED',
  message: 'Custom date ranges require Professional or Enterprise subscription',
  action: 'upgrade'
}
```

---

## Tier-Based Features

| Feature | Free | Professional | Enterprise |
|---------|------|--------------|------------|
| Time Range | Last 30 days | Last 90 days | 2 years + custom |
| Export | ❌ | CSV only | CSV + PDF |
| Advanced Charts | ❌ | ✅ | ✅ |
| Audience Insights | Basic | Detailed | Detailed + trends |
| Content Performance | Top 5 posts | Top 20 posts | Unlimited |
| API Access | ❌ | ❌ | ✅ |

---

## Accessibility (WCAG 2.2 AA)

### Keyboard Navigation

- Tab through all interactive elements
- Arrow keys for chart navigation
- Enter/Space to expand/collapse sections
- Escape to close modals

### Screen Reader Support

```html
<section role="region" aria-label="Performance overview metrics">
<div role="img" aria-label="Line chart showing follower growth over time">
<button aria-label="Export analytics report as CSV">
```

### Color Contrast

- Chart colors meet 3:1 contrast ratio
- Text meets 4.5:1 contrast ratio
- Focus indicators clearly visible (2px outline)

### Data Tables

- Proper `<thead>`, `<tbody>` structure
- Column headers with `scope="col"`
- Row headers with `scope="row"`
- Caption describing table purpose

---

## Data Sync

### Automatic Sync

- New data fetched from Instagram every 4 hours
- Last sync timestamp displayed
- Manual refresh available (rate limited to once per 5 minutes)

### Sync Status Indicator

```typescript
interface SyncStatus {
  last_synced_at: string         // ISO 8601
  next_sync_at: string            // ISO 8601
  sync_status: 'synced' | 'syncing' | 'error'
  error_message?: string
}
```

---

## Testing Strategy

### Unit Tests (Jest)
- Metric calculation functions
- Chart data transformation
- Time range filtering logic
- Export data formatting

### Integration Tests (Playwright)
- Analytics data fetching
- Chart rendering
- Time range switching
- Account switching
- Export functionality

### E2E Tests (Playwright)
- Complete analytics workflow
- Multi-account switching
- Export download
- Error handling scenarios

### Visual Regression Tests
- Chart screenshots
- Layout snapshots
- Mobile responsive views

---

## Related Documentation

- [Dashboard Test Cases](../dashboard/README.md) - Quick stats overview
- [Settings Test Cases](../settings/README.md) - Instagram account connection
- [Projects Test Cases](../projects/README.md) - Published content tracking

---

## Summary

The Analytics Page is the insights hub of Bloomly, providing:
- ✅ **Instagram Graph API** - Official metrics from Instagram
- ✅ **Performance Metrics** - Reach, impressions, engagement, growth
- ✅ **Audience Insights** - Demographics, locations, active hours
- ✅ **Content Performance** - Top posts, best times to post
- ✅ **Recharts Visualization** - Interactive charts and graphs
- ✅ **Time Range Filtering** - 7/30/90 days + custom ranges
- ✅ **Export Functionality** - CSV/PDF report generation
- ✅ **Multi-Account Support** - Switch between Instagram accounts
- ✅ **Tier-Based Access** - Features gated by subscription level
- ✅ **WCAG 2.2 AA** - Accessible charts and data tables
- ✅ **Auto-Sync** - Fresh data every 4 hours
- ✅ **Error Handling** - Graceful API failure management

**Total Components:** 12+ (AnalyticsOverview, EngagementChart, AudienceInsights, ContentTable, ExportButton, etc.)
**Total Test Categories:** 10 (per README template)
**Critical User Flows:** 6 (View metrics, Change time range, Switch accounts, Export report, Handle errors)
