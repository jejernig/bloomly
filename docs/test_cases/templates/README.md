# Templates Page - Test Documentation

**Page URL:** `/templates`
**Authentication:** Required (protected route)
**Purpose:** Browse and apply pre-designed Instagram post templates

## Feature Overview

The Templates page is a curated library of professionally-designed Instagram post templates specifically created for fashion boutiques. Users can browse, preview, and apply templates to quickly create new projects without starting from scratch.

**Key Features:**
- **Template Grid** - Responsive grid layout (3 columns desktop, 2 tablet, 1 mobile)
- **Category Filtering** - Fashion, Sale, Event, Seasonal, New Arrivals
- **Featured Templates** - Highlighted premium templates
- **Search** - Real-time search with 300ms debounce
- **Preview Modal** - Full-screen template preview with details
- **Use Template** - One-click project creation from template
- **Tier-Based Access** - Free (10 templates), Professional (50 templates), Enterprise (all templates)
- **Template Metadata** - Likes, usage count, difficulty level, object count
- **Infinite Scroll** - Load 12 templates initially, 12 more per scroll
- **Sorting** - Popular, Newest, Most Used

---

## URL Structure

### Base URL
```
/templates
```

### URL Parameters

| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `category` | string | Filter by category | `?category=fashion` |
| `featured` | boolean | Show only featured | `?featured=true` |
| `search` | string | Search query | `?search=summer` |
| `sort` | string | Sort order | `?sort=popular` |

**Examples:**
- `/templates` - All templates (default: popular sort)
- `/templates?category=sale` - Sale templates
- `/templates?featured=true` - Featured templates only
- `/templates?search=summer&category=fashion` - Search + filter
- `/templates?sort=newest` - Newest first

---

## Template Data Model

```typescript
interface Template {
  id: string                    // UUID
  title: string                 // Max 100 characters
  description: string           // Max 500 characters
  category: TemplateCategory    // Enum
  canvas_state: CanvasState     // Serialized Fabric.js state
  thumbnail_url: string         // Cloudinary URL (required)
  preview_url: string           // High-res preview URL
  featured: boolean             // Featured flag
  tier_required: TierLevel      // Minimum tier: 'free' | 'professional' | 'enterprise'
  dimensions: {                 // Canvas dimensions
    width: number               // 1080
    height: number              // 1080 or 1350
  }
  object_count: number          // Number of canvas objects
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  tags: string[]                // Searchable tags
  likes_count: number           // Total likes
  usage_count: number           // Times used
  created_at: string            // ISO timestamp
  updated_at: string            // ISO timestamp
  created_by: string            // Designer/creator name
}

type TemplateCategory = 
  | 'fashion'
  | 'sale'
  | 'event'
  | 'seasonal'
  | 'new-arrivals'
  | 'announcement'
  | 'product-showcase'
  | 'brand-story'
```

---

## Category System

### Categories

| Category | Description | Example Templates |
|----------|-------------|-------------------|
| Fashion | General fashion posts | "New Collection", "Style Guide" |
| Sale | Promotional content | "50% Off", "Flash Sale" |
| Event | Event announcements | "Store Opening", "Fashion Show" |
| Seasonal | Seasonal campaigns | "Summer Collection", "Holiday Sale" |
| New Arrivals | New product launches | "Just Dropped", "Fresh Stock" |
| Announcement | Business updates | "New Hours", "Grand Opening" |
| Product Showcase | Featured products | "Product of the Week", "Bestseller" |
| Brand Story | Brand narrative | "Our Story", "Meet the Team" |

---

## Tier-Based Template Access

### Access Matrix

| Tier | Template Count | Featured Access | Premium Templates | Custom Templates |
|------|---------------|-----------------|-------------------|------------------|
| Free | 10 (free tier only) | ❌ | ❌ | ❌ |
| Professional | 50 (free + professional) | ✅ | ✅ | ❌ |
| Enterprise | Unlimited (all templates) | ✅ | ✅ | ✅ (upload custom) |

**Template Distribution:**
- **Free Tier Templates:** 10 templates (basic designs for all users)
- **Professional Tier Templates:** 40 additional templates (enhanced designs)
- **Enterprise Tier Templates:** 50+ additional templates (premium designs + custom uploads)

**Upgrade Prompts:**
- Free users see "Upgrade to unlock" badge on locked templates
- Clicking locked template shows upgrade modal
- Professional/Enterprise badges shown on premium templates

---

## Template Grid View

### Desktop Layout (≥1024px)
- **Columns:** 3
- **Gap:** 24px
- **Card Width:** ~400px
- **Thumbnail Aspect Ratio:** 1:1 (square) or 4:5 (portrait)

### Tablet Layout (640px - 1023px)
- **Columns:** 2
- **Gap:** 20px
- **Card Width:** ~350px

### Mobile Layout (<640px)
- **Columns:** 1
- **Gap:** 16px
- **Card Width:** 100% (minus padding)

---

## Template Card Components

### Card Structure
```
┌─────────────────────────────────┐
│   [Thumbnail Image]             │
│   [Tier Badge: Pro/Enterprise]  │ (if applicable)
│   [Featured Star Icon]           │ (if featured)
├─────────────────────────────────┤
│   Template Title                │
│   Category Badge                │
├─────────────────────────────────┤
│   👤 Created by Designer        │
│   💡 Difficulty: Intermediate   │
│   📊 Object Count: 5            │
├─────────────────────────────────┤
│   ❤️ 1.2K likes  •  📈 450 uses │
├─────────────────────────────────┤
│   [Preview Button] [Use Button] │
└─────────────────────────────────┘
```

### Interactive States
- **Hover:** Slight elevation, thumbnail zoom
- **Focus:** 2px blue outline (keyboard navigation)
- **Loading:** Skeleton card with shimmer effect
- **Error:** Thumbnail fallback with retry button

---

## Search & Filtering

### Search Functionality
- **Debounce:** 300ms
- **Search Fields:** Title, description, tags, category
- **Min Characters:** 2
- **Case Insensitive:** Yes
- **Partial Matching:** Yes
- **URL Persistence:** ?search={query}

### Filter Options
- **Category:** Dropdown or chips (multi-select)
- **Featured:** Toggle switch
- **Tier:** Free, Professional, Enterprise (based on user tier)
- **Difficulty:** Beginner, Intermediate, Advanced

### Sort Options
- **Popular:** Sort by (likes_count + usage_count) DESC (default)
- **Newest:** Sort by created_at DESC
- **Most Used:** Sort by usage_count DESC
- **Alphabetical:** Sort by title ASC

---

## Preview Modal

### Modal Structure
```
┌──────────────────────────────────────────┐
│  ✕ Close                                 │
├──────────────────────────────────────────┤
│                                          │
│    [Large Preview Image - 1080x1080]    │
│                                          │
├──────────────────────────────────────────┤
│  Template Title                          │
│  Category Badge • Difficulty Badge       │
├──────────────────────────────────────────┤
│  Description:                            │
│  "Perfect for announcing summer sales... │
│   ...and seasonal promotions."           │
├──────────────────────────────────────────┤
│  Details:                                │
│  • Created by: Designer Name             │
│  • Object Count: 5                       │
│  • Dimensions: 1080x1080                 │
│  • ❤️ 1.2K likes  •  📈 450 uses         │
├──────────────────────────────────────────┤
│  Tags: #summer #sale #fashion #promo     │
├──────────────────────────────────────────┤
│  [Use Template Button]                   │
│  (or "Upgrade to Unlock" if premium)     │
└──────────────────────────────────────────┘
```

### Modal Interactions
- **Open:** Click template card or "Preview" button
- **Close:** Click X, press Escape, click backdrop
- **Navigation:** Arrow keys to cycle through templates
- **Keyboard Accessible:** Tab navigation, Enter to use template
- **URL Update:** ?preview={template_id}

---

## "Use Template" Flow

### Flow Steps
1. User clicks "Use Template" button
2. System validates user tier (check if template accessible)
3. If tier insufficient → Show upgrade modal
4. If tier sufficient → Create new project from template:
   - Generate new project ID
   - Copy canvas_state from template
   - Set title: "{Template Title} (Copy)"
   - Set status: 'draft'
   - Set dimensions from template
   - Calculate object_count
   - Generate thumbnail (async)
5. Navigate to editor: `/editor?project={new_project_id}`
6. Show success toast: "Template applied successfully"

### Error Handling
- **Tier Insufficient:** Show upgrade modal with pricing
- **Project Limit Reached:** Show "Project limit reached" modal
- **Template Not Found:** Show error toast, return to templates
- **API Failure:** Retry logic (3 attempts), fallback error message

---

## Infinite Scroll

### Configuration
- **Initial Load:** 12 templates
- **Per Scroll:** 12 additional templates
- **Trigger Point:** 200px from bottom
- **Loading State:** Spinner at bottom
- **End State:** "You've reached the end" message

### Performance
- **Lazy Loading:** Thumbnails loaded when in viewport
- **Debounced Scroll:** Prevent multiple simultaneous requests
- **Cache Results:** Keep loaded templates in memory
- **Intersection Observer:** Efficient scroll detection

---

## Responsive Design

### Breakpoints
| Device | Width | Columns | Card Size | Touch Targets |
|--------|-------|---------|-----------|---------------|
| Mobile | 320-639px | 1 | 100% | 44x44px |
| Tablet | 640-1023px | 2 | ~350px | 44x44px |
| Desktop | 1024px+ | 3 | ~400px | 40x40px |

### Mobile Optimizations
- Larger touch targets (44x44px minimum)
- Simplified card layout (less metadata)
- Bottom sheet filters (instead of sidebar)
- Optimized thumbnail sizes (smaller file sizes)
- Reduced infinite scroll batch (6 per load instead of 12)

---

## Accessibility (WCAG 2.2 AA)

### Keyboard Navigation
- **Tab:** Navigate between templates
- **Enter/Space:** Open preview or use template
- **Escape:** Close modal
- **Arrow Keys:** Navigate in modal preview (next/previous)
- **Home/End:** Jump to first/last template

### Screen Reader Support
```html
<div role="article" aria-label="Template: Summer Sale">
<button aria-label="Preview template: Summer Sale">
<button aria-label="Use template: Summer Sale">
<div role="status" aria-live="polite" aria-atomic="true">
  Loading more templates...
</div>
```

### Focus Management
- Visible focus indicators (2px blue outline)
- Modal focus trap (cannot tab outside modal)
- Focus restoration (return focus after modal close)
- Skip links for screen readers

### Color Contrast
- Text: 4.5:1 contrast ratio minimum
- Badges: 3:1 contrast ratio minimum
- Focus indicators: 3:1 contrast ratio

---

## Performance Requirements

| Metric | Target | Measurement |
|--------|--------|-------------|
| Initial Load Time | <2s | First template visible |
| Search Response | <300ms | After 300ms debounce |
| Filter Toggle | <100ms | Instant UI feedback |
| Thumbnail Loading | <500ms | Per thumbnail (lazy) |
| Infinite Scroll | <800ms | Next batch load |
| Modal Open | <200ms | Preview modal render |
| Use Template | <1.5s | Project creation + redirect |

---

## API Endpoints

### GET /api/templates

**Query Parameters:**
- `limit` (number): Templates per page (default: 12, max: 50)
- `offset` (number): Pagination offset (default: 0)
- `category` (string): Filter by category
- `featured` (boolean): Show only featured
- `search` (string): Search query
- `sort` (string): Sort order (popular, newest, most_used, alphabetical)

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "title": "Summer Sale Template",
      "description": "Perfect for seasonal promotions",
      "category": "sale",
      "thumbnail_url": "https://cloudinary.com/...",
      "featured": true,
      "tier_required": "free",
      "dimensions": { "width": 1080, "height": 1080 },
      "object_count": 5,
      "difficulty": "beginner",
      "likes_count": 1200,
      "usage_count": 450,
      "created_by": "Bloomly Design Team"
    }
  ],
  "total": 100,
  "hasMore": true
}
```

### POST /api/templates/:id/use

**Request Body:**
```json
{
  "project_title": "My Summer Sale" // Optional, defaults to "{template title} (Copy)"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "project_id": "new-project-uuid",
    "title": "Summer Sale Template (Copy)",
    "redirect_url": "/editor?project=new-project-uuid"
  }
}
```

**Error Response (403 - Tier Insufficient):**
```json
{
  "success": false,
  "error": "Tier upgrade required",
  "code": "TIER_INSUFFICIENT",
  "required_tier": "professional",
  "current_tier": "free"
}
```

### POST /api/templates/:id/like

**Request:** Empty body

**Response:**
```json
{
  "success": true,
  "likes_count": 1201
}
```

---

## Error Handling

### Common Errors

| Error | Status | Message | User Action |
|-------|--------|---------|-------------|
| Templates not found | 404 | "No templates available" | Show empty state |
| Tier insufficient | 403 | "Upgrade to access template" | Show upgrade modal |
| Project limit reached | 403 | "Project limit reached" | Show limit modal |
| Template not found | 404 | "Template not found" | Return to templates |
| API timeout | 504 | "Request timed out" | Retry button |
| Network error | 0 | "Connection error" | Retry button |

---

## Analytics Tracking

### Events Tracked
- `template_viewed` - Template card viewed (viewport)
- `template_previewed` - Preview modal opened
- `template_searched` - Search query submitted
- `template_filtered` - Filter applied
- `template_sorted` - Sort order changed
- `template_used` - Template applied to project
- `template_liked` - Template liked
- `upgrade_modal_shown` - Tier upgrade prompt shown
- `upgrade_clicked` - User clicked upgrade CTA

---

## Related Documentation

- [Dashboard Test Cases](../dashboard/README.md) - Navigation to templates
- [Projects Test Cases](../projects/README.md) - Project creation from template
- [Editor Test Cases](../editor/README.md) - Canvas state loading

---

## Summary

The Templates page provides:
- ✅ **Template Library** - 100+ professionally-designed templates
- ✅ **Category System** - 8 categories (Fashion, Sale, Event, etc.)
- ✅ **Tier-Based Access** - Free (10), Professional (50), Enterprise (unlimited)
- ✅ **Search & Filter** - Real-time search, category filters, sort options
- ✅ **Preview Modal** - Full-screen preview with details
- ✅ **One-Click Apply** - Create project from template instantly
- ✅ **Infinite Scroll** - Load 12 per batch
- ✅ **Responsive Design** - 3/2/1 column grid
- ✅ **WCAG 2.2 AA** - Keyboard navigation, screen readers, color contrast
- ✅ **High Performance** - <2s load, <300ms search

**Total Components:** 12+ (TemplateGrid, TemplateCard, PreviewModal, FilterPanel, SearchBar, etc.)
**Total Test Categories:** 10 (per README template)
**Critical User Flows:** 6 (Browse, Search, Filter, Preview, Use Template, Upgrade)
