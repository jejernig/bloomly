# Projects Page - Test Documentation

**Page URL:** `/projects`
**Authentication:** Required (protected route)
**Purpose:** Project management dashboard for viewing, creating, editing, and organizing Instagram post projects

## Feature Overview

The Projects page is a comprehensive project management interface providing:
- **Project Grid View** - Visual card-based project browsing with thumbnails
- **Search & Filtering** - Real-time search by title, filter by status, sort by date/title
- **Bulk Operations** - Multi-select for batch delete/duplicate/export
- **Quick Actions** - Edit, duplicate, delete, publish from card menu
- **Empty States** - Contextual CTAs for new users and filtered results
- **Infinite Scroll** - Lazy loading for 50+ projects
- **Project Stats** - Display object count, dimensions, last modified time
- **Tier Limits** - Enforce project limits per subscription (Free: 3, Pro: 50, Enterprise: unlimited)

---

## URL Structure

| URL | Purpose |
|-----|---------|
| `/projects` | Main projects list (default: all projects) |
| `/projects?status=draft` | Filter by draft status |
| `/projects?status=published` | Filter by published status |
| `/projects?status=scheduled` | Filter by scheduled status |
| `/projects?sort=updated` | Sort by updated date (default) |
| `/projects?sort=created` | Sort by created date |
| `/projects?sort=title` | Sort by title alphabetically |
| `/projects?search=summer` | Search projects by title |

---

## Project Data Structure

### Project Model

```typescript
interface Project {
  id: string                    // UUID
  user_id: string               // Owner UUID (RLS enforced)
  title: string                 // Max 100 characters
  canvas_state: CanvasState     // Serialized Fabric.js state
  thumbnail_url: string | null  // Cloudinary URL
  status: 'draft' | 'published' | 'scheduled'
  scheduled_for: string | null  // ISO timestamp for scheduled posts
  created_at: string            // ISO timestamp
  updated_at: string            // ISO timestamp
  published_at: string | null   // ISO timestamp
  instagram_post_id: string | null // Instagram Graph API post ID
  dimensions: {                 // Canvas dimensions
    width: number               // 1080
    height: number              // 1080 or 1350
  }
  object_count: number          // Number of canvas objects
  tags: string[]                // User-defined tags
}
```

### CanvasState Structure

```typescript
interface CanvasState {
  version: string               // Canvas state version
  objects: FabricObject[]       // All canvas objects
  background: string            // Background color/image
  width: number                 // Canvas width (1080)
  height: number                // Canvas height (1080/1350)
}
```

---

## Subscription Tier Limits

| Tier | Max Projects | Bulk Operations | Collaboration | Template Access |
|------|--------------|-----------------|---------------|-----------------|
| Free | 3 | ❌ | ❌ | Basic (10 templates) |
| Professional | 50 | ✅ (max 10 at once) | ❌ | Pro (50+ templates) |
| Enterprise | Unlimited | ✅ (max 50 at once) | ✅ | All (100+ templates) |

**Limit Enforcement:**
- **Create New:** Blocked at limit with upgrade modal
- **Duplicate:** Counts toward limit, blocked if at max
- **Delete:** Always allowed (frees up slot)
- **Edit:** Always allowed (doesn't create new project)

---

## Key Features

### 1. Project Grid View

- **Card Layout:** 3 columns (desktop), 2 columns (tablet), 1 column (mobile)
- **Card Elements:**
  - Thumbnail preview (auto-generated from canvas)
  - Project title (truncated at 50 chars)
  - Status badge (Draft/Published/Scheduled)
  - Last modified time (relative: "2 hours ago")
  - Object count indicator ("12 objects")
  - Quick action menu (three-dot kebab)
- **Hover States:** Card elevation, quick action reveal
- **Loading States:** Skeleton cards during initial load/infinite scroll

### 2. Search & Filtering

**Search:**
- Real-time search by project title
- Debounced 300ms to reduce API calls
- Preserves other filters (status, sort)
- Shows result count: "24 projects found"

**Filters:**
- Status: All / Draft / Published / Scheduled
- Sort: Updated (default) / Created / Title A-Z / Title Z-A
- Persist in URL query params

**Empty States:**
- No projects: "Create your first project" CTA
- No search results: "No projects match 'search term'" with clear button
- No published projects: "Publish your first post" CTA

### 3. Quick Actions

**Card Menu (Kebab):**
- Edit Project → Navigate to `/editor?project={id}`
- Duplicate Project → Creates copy with "(Copy)" suffix
- Delete Project → Confirmation modal with undo option (5s)
- Publish to Instagram → Opens publish modal (if not published)
- View Analytics → Navigate to `/analytics?project={id}` (if published)
- Download → Export canvas as PNG/JPEG

**Bulk Selection Mode:**
- Checkbox selection on desktop (shift-click multi-select)
- Long-press selection on mobile
- Bulk actions toolbar: Delete All, Duplicate All, Export All
- Max 10 selections (Pro), 50 selections (Enterprise)

### 4. Infinite Scroll

- Load 12 projects initially
- Load 12 more when scrolling near bottom (200px threshold)
- "Loading more..." indicator at bottom
- "No more projects" message when all loaded
- Preserve scroll position on browser back button

---

## Performance Requirements

| Metric | Target | Measurement |
|--------|--------|-------------|
| Initial Load Time | <1.5s | Page interactive with 12 projects |
| Search Response | <300ms | Debounced search results |
| Thumbnail Loading | <500ms | Lazy-loaded with blur-up |
| Infinite Scroll | <800ms | Next batch of 12 projects |
| Delete Operation | <200ms | Optimistic update with rollback |
| Duplicate Operation | <1s | Create copy with thumbnail |

---

## Responsive Design

### Breakpoints

| Device | Width | Columns | Cards per Row | Action Menu |
|--------|-------|---------|---------------|-------------|
| Mobile | 320-639px | 1 | 1 | Bottom sheet |
| Tablet | 640-1023px | 2 | 2 | Dropdown |
| Desktop | 1024px+ | 3 | 3 | Dropdown |

### Mobile Optimizations

- Larger touch targets for card actions (44x44px minimum)
- Bottom sheet for filter/sort controls
- Long-press for bulk selection mode
- Swipe actions on cards (swipe left: delete, swipe right: duplicate)
- Pull-to-refresh for project list

---

## Error Handling

### Project Limit Reached

```typescript
try {
  await createProject(projectData)
} catch (error) {
  if (error.code === 'PROJECT_LIMIT_REACHED') {
    showUpgradeModal({
      title: 'Project limit reached',
      message: `Free tier: 3 projects max. Upgrade to Professional for 50 projects.`,
      ctaText: 'View Plans',
      ctaUrl: '/pricing'
    })
  }
}
```

### Delete Failure

```typescript
try {
  await deleteProject(projectId)
  toast.success('Project deleted', {
    action: {
      label: 'Undo',
      onClick: () => restoreProject(projectId)
    },
    duration: 5000
  })
} catch (error) {
  toast.error('Failed to delete project. Try again.')
}
```

### Duplicate Failure

```typescript
try {
  const newProject = await duplicateProject(projectId)
  router.push(`/editor?project=${newProject.id}`)
} catch (error) {
  if (error.code === 'PROJECT_LIMIT_REACHED') {
    showUpgradeModal()
  } else {
    toast.error('Failed to duplicate project')
  }
}
```

---

## Accessibility (WCAG 2.2 AA)

### Keyboard Navigation

| Shortcut | Action |
|----------|--------|
| Tab | Navigate between project cards |
| Enter | Open project in editor |
| Space | Toggle bulk selection checkbox |
| Ctrl/Cmd + A | Select all projects |
| Ctrl/Cmd + D | Duplicate selected |
| Delete/Backspace | Delete selected (with confirmation) |
| Escape | Exit bulk selection mode |
| Arrow Keys | Navigate grid (arrow key navigation) |

### Screen Reader Support

```html
<article role="article" aria-label="Project: Summer Collection">
  <img alt="Project thumbnail showing text and images" />
  <h3>Summer Collection</h3>
  <p aria-label="Status: Draft">Draft</p>
  <p aria-label="Last modified: 2 hours ago">2 hours ago</p>
  <button aria-label="Open project menu" aria-haspopup="menu">
    <span aria-hidden="true">⋮</span>
  </button>
</article>
```

### Focus Management

- Cards receive focus outline (2px solid)
- Focus trap in modals (delete confirmation, upgrade)
- Skip to main content link
- Announce dynamic content changes (live regions)

---

## Security Considerations

### Row Level Security (RLS)

```sql
CREATE POLICY "Users can only see own projects"
ON projects FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can only modify own projects"
ON projects FOR UPDATE, DELETE
USING (auth.uid() = user_id);
```

### XSS Prevention

- Sanitize project titles before display
- Escape user-generated tags
- Validate canvas state JSON structure
- No `eval()` on canvas state

### CSRF Protection

- CSRF tokens required for delete/duplicate operations
- Verify token on server-side before mutation
- Rotate tokens after critical operations

---

## Testing Strategy

### Unit Tests (Jest)
- Project card component rendering
- Search/filter logic
- Infinite scroll pagination
- Bulk selection state management

### Integration Tests (Playwright)
- Project CRUD operations
- Search and filtering
- Infinite scroll loading
- Quick actions menu
- Bulk operations

### E2E Tests (Playwright)
- Complete project management flow
- Tier limit enforcement
- Delete with undo
- Duplicate and edit workflow

### Performance Tests
- Initial load time (<1.5s)
- Search response time (<300ms)
- Infinite scroll latency (<800ms)
- Concurrent user load (100 users)

---

## API Endpoints

### GET `/api/projects`

**Query Params:**
- `limit` (number) - Default: 12, Max: 50
- `offset` (number) - For pagination
- `status` (string) - Filter: 'draft' | 'published' | 'scheduled'
- `sort` (string) - Sort: 'updated' | 'created' | 'title'
- `search` (string) - Search by title

**Response:**
```typescript
{
  data: Project[]
  total: number
  hasMore: boolean
}
```

### POST `/api/projects`

**Body:**
```typescript
{
  title: string
  canvas_state: CanvasState
  dimensions: { width: number, height: number }
}
```

**Response:**
```typescript
{
  success: true
  data: Project
}
```

### PUT `/api/projects/:id`

**Body:** Partial<Project>

**Response:**
```typescript
{
  success: true
  data: Project
}
```

### DELETE `/api/projects/:id`

**Response:**
```typescript
{
  success: true
  deleted_id: string
}
```

### POST `/api/projects/:id/duplicate`

**Response:**
```typescript
{
  success: true
  data: Project // New duplicated project
}
```

---

## Related Documentation

- [Dashboard Test Cases](../dashboard/README.md) - Recent projects widget
- [Editor Test Cases](../editor/README.md) - Project editing
- [Analytics Test Cases](../analytics/README.md) - Published project metrics
- [Templates Test Cases](../templates/README.md) - Creating from templates

---

## Summary

The Projects page is the central hub for project management, providing:
- ✅ **Project Grid** - Visual card-based browsing with thumbnails
- ✅ **Search & Filter** - Real-time search, status filter, multiple sort options
- ✅ **Quick Actions** - Edit, duplicate, delete, publish from card menu
- ✅ **Bulk Operations** - Multi-select for batch actions (Pro/Enterprise)
- ✅ **Infinite Scroll** - Lazy loading for large project lists
- ✅ **Tier Enforcement** - Project limits per subscription
- ✅ **Responsive** - Mobile-first design with swipe actions
- ✅ **Accessible** - WCAG 2.2 AA with keyboard navigation
- ✅ **Secure** - RLS, XSS prevention, CSRF protection
- ✅ **High Performance** - <1.5s initial load, <300ms search

**Total Components:** 12+ (ProjectGrid, ProjectCard, SearchBar, FilterDropdown, BulkActionsToolbar, DeleteModal, UpgradeModal, etc.)
**Total Test Categories:** 10 (per README template)
**Critical User Flows:** 8 (View, Search, Filter, Create, Edit, Duplicate, Delete, Bulk Operations)
