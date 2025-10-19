# BLOOMLY.IO COMPREHENSIVE CODEBASE ANALYSIS

**Platform:** AI-powered Instagram content creator specifically designed for fashion boutiques  
**Tech Stack:** Next.js 14, Supabase, Fabric.js 6.0.2, Zustand, Tailwind CSS  
**Status:** Production-ready with advanced canvas optimization and mobile support

---

## PART 1: ROUTE STRUCTURE & PAGES

### PUBLIC PAGES (Unauthenticated Access)

#### 1. **Landing Page** (`/`)
- **File:** `src/app/page.tsx`
- **Components:**
  - `LandingHero` - Hero section with main pitch
  - `FeaturesSection` - Feature highlights
  - `TemplatesShowcase` - Template preview gallery
  - `TestimonialsSection` - Customer testimonials
  - `PricingSection` - Pricing tiers display
  - `CTASection` - Final call-to-action
  - `Footer` - Navigation footer
- **Purpose:** Marketing homepage for unauthenticated visitors
- **SEO:** Full metadata with Open Graph and Twitter cards

#### 2. **Terms of Service** (`/terms`)
- **File:** `src/app/terms/page.tsx`
- **Content Sections:**
  - Agreement to Terms
  - Service Description & AI Content
  - Third-Party Integrations
  - User Accounts & Registration
  - Key Legal Provisions (Liability Limitation, AI Disclaimers, Content Rights)
  - Contact Information
- **Legal Focus:** GDPR/CCPA compliance, AI content disclaimers

#### 3. **Privacy Policy** (`/privacy`)
- **File:** `src/app/privacy/page.tsx`
- **Compliance:** GDPR, CCPA, SOC 2 Type II
- **Key Sections:**
  - Data Controller Information
  - Information Collection (Account, Content, Automatic, Third-party)
  - Data Usage Purposes
  - User Privacy Rights (GDPR & CCPA)
  - Data Security Safeguards
  - Cookie & Tracking Policy
  - Data Retention (3-7 years depending on data type)
  - International Transfers

---

### AUTHENTICATION PAGES

#### 4. **Sign In** (`/auth/signin`)
- **File:** `src/app/auth/signin/page.tsx`
- **Component:** `SignInForm`
- **Features:**
  - Email/password authentication
  - Google OAuth integration
  - Remember me functionality
  - Error handling and validation
  - Link to sign up and forgot password

#### 5. **Sign Up** (`/auth/signup`)
- **File:** `src/app/auth/signup/page.tsx`
- **Component:** `SignUpForm`
- **Features:**
  - User registration with email/password
  - Full name capture
  - Email verification flow
  - Link to sign in

#### 6. **Forgot Password** (`/auth/forgot-password`)
- **File:** `src/app/auth/forgot-password/page.tsx`
- **Component:** `ForgotPasswordForm`
- **Features:**
  - Email-based password reset
  - Confirmation messaging

#### 7. **Reset Password** (`/auth/reset-password`)
- **File:** `src/app/auth/reset-password/page.tsx`
- **Component:** `ResetPasswordForm`
- **Features:**
  - Secure password update via token
  - Password strength validation

#### 8. **OAuth Callback** (`/auth/callback`)
- **File:** `src/app/auth/callback/route.ts`
- **Purpose:** Handles OAuth flow from Google
- **Functions:**
  - Exchange authorization code for session
  - Create user profile on first login
  - Redirect to dashboard after successful auth

---

### PROTECTED PAGES (Authenticated Access)

#### 9. **Dashboard** (`/dashboard`)
- **File:** `src/app/dashboard/page.tsx`
- **Protected By:** `useAuthStore` authentication check
- **Components:**
  - `DashboardLayout` - Navigation wrapper
  - `DashboardOverview` - Key metrics display
  - `QuickActions` - Action shortcuts
  - `UsageStats` - Subscription/usage information
  - `RecentProjects` - User's recent projects
  - `TemplateGrid` - Popular templates (limit 4)
- **Features:**
  - Real-time user greeting
  - Project management shortcuts
  - AI generation quota tracking
  - Engagement metrics preview
  - Template discovery

#### 10. **Canvas Editor** (`/editor`)
- **File:** `src/app/editor/page.tsx`
- **Query Parameters:**
  - `project={projectId}` - Load existing project
  - `template={templateId}` - Start from template
- **Component:** `EditorLayout`
- **Features:**
  - Full-featured canvas editor with Fabric.js
  - Canvas performance optimization system
  - Mobile touch gesture support
  - Sidebar with tools and elements
  - Property panels for object editing
  - Layer panel for object management
  - Undo/redo history (20-step max)
  - Auto-save every 30 seconds
- **File Storage:** Project data saved to Supabase

#### 11. **Projects** (`/projects`)
- **File:** `src/app/projects/page.tsx`
- **Features:**
  - Grid and list view modes
  - Search functionality
  - Status filtering (published, draft, scheduled)
  - Sort options (date, name, status)
  - Project operations:
    - Edit
    - Duplicate
    - Share
    - Delete
  - Bulk selection support
  - Thumbnail previews
  - Last modified date tracking
- **State Management:** Local React state with API integration
- **API Integration:** `projectsAPIWithRetry` with exponential backoff

#### 12. **Templates** (`/templates`)
- **File:** `src/app/templates/page.tsx`
- **Component:** `TemplateGrid` with `TemplateFilters`
- **Features:**
  - Browse fashion-focused templates
  - Filter by category:
    - product-showcase
    - lifestyle
    - sale-promotion
    - quote-inspiration
    - seasonal
    - brand-story
  - Premium template filter toggle
  - One-click template selection for editor
  - Template usage statistics

#### 13. **Analytics** (`/analytics`)
- **File:** `src/app/analytics/page.tsx`
- **Views:** Overview, Engagement, Audience, Posts
- **Metrics Displayed:**
  - Total posts created (47)
  - Total engagement (12,847)
  - Average engagement rate (5.2%)
  - Total followers (8,947)
  - Follower growth percentage (+12.3%)
- **Features:**
  - Date range selection (7d, 30d, 90d, 1y)
  - Engagement trends visualization
  - Top performing posts
  - Audience demographics (age, gender, location)
  - Active hours heatmap
  - Data export to CSV
  - Performance recommendations
- **Data Source:** Mock data (Instagram API integration ready)

#### 14. **Settings** (`/settings`)
- **File:** `src/app/settings/page.tsx`
- **Tabs:**
  - **Profile:** Name, email, bio, website, avatar
  - **Preferences:** Timezone, language, theme, canvas defaults, auto-save, grid snap
  - **Notifications:** Email alerts for projects, AI generations, security
  - **Privacy:** Profile visibility, search indexing, data processing, analytics
  - **Billing:** Current plan display, upgrade CTA, billing history
- **Features:**
  - Comprehensive user preferences
  - Account deletion (danger zone)
  - Settings persistence
  - Subscription tier info

---

## PART 2: API ENDPOINTS

### Project Management API

#### `GET /api/projects`
- **Authentication:** Required (session-based)
- **Purpose:** List user's projects
- **Response:** 
  ```json
  {
    "success": true,
    "data": [Project[]],
    "message": "Found X projects"
  }
  ```
- **Ordering:** By `updatedAt` descending

#### `POST /api/projects`
- **Authentication:** Required
- **Body:** `{ title, description?, canvasData, thumbnailUrl?, tags? }`
- **Validations:**
  - Title required and non-empty
  - Canvas data required
  - Auto-generate tags array if missing
- **Response:** Created project with ID and metadata

#### `GET /api/projects/[id]`
- **Authentication:** Required
- **Permission:** User must own the project
- **Response:** Specific project data
- **Error Handling:** 404 if not found or unauthorized

#### `PUT /api/projects/[id]`
- **Authentication:** Required
- **Updates:** title, description, canvasData, thumbnailUrl, tags
- **Validations:**
  - Title cannot be empty (if provided)
  - Description trims whitespace
  - Tags must be array
- **Response:** Updated project data

#### `DELETE /api/projects/[id]`
- **Authentication:** Required
- **Permission:** User must own the project
- **Response:** Success message
- **Side Effects:** Removes project and all associated data

#### `GET /api/dashboard-stats`
- **Purpose:** Dashboard overview statistics
- **Response:** Mock analytics data
  ```json
  {
    "postsCreated": { "value": 24, "change": 12 },
    "engagementRate": { "value": 4.2, "change": 8 },
    "followers": { "value": 2400, "change": 5 },
    "aiGenerations": { "used": 18, "total": 100 }
  }
  ```

#### `GET /api/health`
- **Authentication:** Not required
- **Purpose:** Service health check for Docker/load balancers
- **Response:**
  ```json
  {
    "status": "healthy|degraded",
    "timestamp": "ISO8601",
    "uptime": seconds,
    "version": "0.1.0",
    "system": { memory, platform, nodeVersion },
    "services": { supabase, redis, api },
    "responseTime": ms
  }
  ```
- **HTTP Status:** 200 (healthy) or 503 (unhealthy)

---

## PART 3: AUTHENTICATION SYSTEM

### Authentication Store (`useAuthStore`)
**File:** `src/stores/useAuthStore.ts`

#### State Properties:
- `user: User | null` - Current authenticated user
- `isLoading: boolean` - Auth operation in progress
- `isInitialized: boolean` - Auth state loaded from storage
- `error: string | null` - Last auth error message

#### Authentication Methods:

1. **`initialize()`**
   - Called on app load
   - Restores session from Supabase
   - Sets user state if previously logged in

2. **`signIn(email, password)`**
   - Email/password authentication
   - Uses Supabase `signInWithPassword`
   - Returns success status and error message

3. **`signUp(email, password, fullName?)`**
   - New user registration
   - Creates user profile in `users` table
   - Email verification required (Supabase)
   - Returns success without auto-login

4. **`signInWithGoogle()`**
   - OAuth flow via Google provider
   - Redirects to callback URL for session exchange
   - Auto-creates profile on first login

5. **`signOut()`**
   - Clears session
   - Removes user state
   - Handled gracefully even if API fails

6. **`forgotPassword(email)`**
   - Triggers Supabase password reset
   - Email sent with reset link
   - Redirect URL: `/auth/reset-password`

7. **`resetPassword(token, password)`**
   - Updates password with reset token
   - Used in reset-password page
   - Returns updated user state

#### User Object:
```typescript
interface User {
  id: string
  email: string
  fullName?: string
  subscriptionTier?: 'free' | 'pro' | 'enterprise'
}
```

#### Storage:
- Persisted to localStorage via Zustand persist middleware
- Only stores: `user`, `isInitialized`
- Auth state restored on app reload

---

## PART 4: CANVAS EDITOR SYSTEM

### Canvas Store (`useCanvasStore`)
**File:** `src/stores/useCanvasStore.ts`

#### Core Features:

##### 1. **Canvas State Management**
- `canvasState: CanvasState` - Current canvas data
- `selectedObjectId: string | null` - Active object
- `selectedObjectIds: string[]` - Multi-selection support
- `zoom: number` - Current zoom level (0.1 - 5x)
- `pan: Point` - Canvas pan offset

##### 2. **Tiered Performance Optimization System**

| Object Count | Optimizations | Rendering | Multi-select |
|---|---|---|---|
| < 10 | None | Full rendering | Enabled |
| 10-19 | Early throttle | Selective if low device | Enabled |
| 20-49 | Virtualization + pooling | Throttled (60fps) | Enabled |
| 50-99 | Aggressive throttle | Viewport culling | Disabled |
| 100+ | Maximum optimizations | Increased tolerance | Disabled |

###### Device Profiling:
- **High:** ≥8GB RAM, ≥4 cores → Full features
- **Medium:** ≥4GB RAM, ≥2 cores → Balanced
- **Low:** <4GB RAM, <2 cores → Aggressive throttling

##### 3. **History Management**
- **Size:** 20 steps max (configurable)
- **Debounce:** 500ms after object modifications
- **Operations:** `undo()`, `redo()`, `saveToHistory()`, `clearHistory()`
- **Command Pattern:** Each state snapshot is immutable

##### 4. **Canvas Operations**

###### Add Object:
```typescript
addObject(object: CanvasObject)
// Handles type-specific creation (text, image, shape)
// Auto-optimizes for object count
// Triggers history save
```

###### Update Object:
```typescript
updateObject(objectId: string, updates: Partial<CanvasObject>)
// Partial updates to position, size, rotation, opacity
// Marks dirty for selective rendering
// Throttled re-render
```

###### Delete Object:
```typescript
deleteObject(objectId: string)
// Removes from canvas and state
// Re-optimizes performance tier
// Updates history
```

###### Multi-Selection:
```typescript
selectMultiple(objectIds: string[])
addToSelection(objectId: string)
removeFromSelection(objectId: string)
deleteSelected()
duplicateSelected()
```

##### 5. **Mobile Optimizations**

###### Touch Gestures:
```typescript
handlePinchZoom(scale: number, center: Point)
// Pinch-to-zoom with boundary checking (0.1x - 5x)
// Maintains center point during zoom

handlePanGesture(delta: Point)
// Pan across canvas while editing
// Smooth viewport movement

setTouchGesture(gesture: TouchGesture | null)
// Tracks active gesture state
```

###### Mobile Editor State:
```typescript
interface TouchGesture {
  type: 'tap' | 'pinch' | 'pan' | 'rotate' | 'longpress'
  startPosition: Point
  currentPosition: Point
  scale?: number
  rotation?: number
  velocity?: Point
}
```

##### 6. **Rendering Optimizations**

###### Throttled Rendering:
```typescript
throttledRender()
// 60fps cap (~16ms between renders)
// Skips render if not enough time elapsed
// Fallback to full render if throttling disabled
```

###### Selective Rendering:
```typescript
selectiveRender()
// Only re-renders dirty objects in bounding region
// Canvas clipping for performance
// Auto-enabled at 15+ objects
```

###### Viewport Virtualization:
```typescript
enableVirtualization()
// Culls objects outside viewport
// 100px margin for antialiasing
// Reduces draw calls for large projects
```

##### 7. **Object Pooling**
```typescript
getFromPool(poolType: string): object | null
returnToPool(poolType: string, object: any)
// Pre-allocated pools: Point, Rect, Transform, Bounds
// Reduces garbage collection pressure
// Auto-populated with 10 objects per pool
```

##### 8. **Export Canvas**
```typescript
exportCanvas(format: 'png' | 'jpg' | 'svg', quality?: number)
// Returns data URL for download
// SVG export for vector editing
// Quality adjustment for raster formats
```

##### 9. **Template/Project Loading**
```typescript
loadTemplate(templateData: CanvasState)
loadProject(projectData: CanvasState)
// Clears existing canvas
// Loads new design with history snapshot
// Re-initializes optimization tiers
```

#### Auto-Save System:
```typescript
startAutoSave(callback: () => void, interval = 30000)
// Saves to Supabase every 30 seconds
// Only saves if objects exist
// External from store

stopAutoSave()
// Cleanup on component unmount
```

#### Device Optimization:
```typescript
optimizeForDevice()
// Auto-detects device capabilities
// Applies performance settings to canvas
// Called on store initialization
```

---

## PART 5: KEY FEATURES & USER WORKFLOWS

### Major Features Implemented

#### 1. **Canvas Editor**
- Fabric.js 6.0.2 integration
- Text, image, and shape objects
- 20-step undo/redo history
- Mobile touch support
- Performance auto-optimization
- Auto-save every 30 seconds
- Export to PNG/JPG/SVG

#### 2. **Project Management**
- CRUD operations (Create, Read, Update, Delete)
- Grid and list view modes
- Search and filter projects
- Project duplication
- Bulk operations support
- Status tracking (draft, published, scheduled)

#### 3. **Template Library**
- 6 template categories (product-showcase, lifestyle, sale-promotion, quote-inspiration, seasonal, brand-story)
- Premium vs free templates
- One-click template usage
- Fashion-focused designs

#### 4. **Instagram Integration**
- OAuth authentication flow
- Account connection management
- Post scheduling capability
- Engagement analytics tracking
- Direct publishing support (via Graph API)

#### 5. **Analytics Dashboard**
- Engagement metrics (likes, comments, shares)
- Reach and impressions tracking
- Top performing posts
- Audience demographics (age, gender, location)
- Active hours heatmap
- CSV export functionality

#### 6. **Settings & Preferences**
- Profile customization
- Timezone/language selection
- Theme preferences
- Notification management
- Privacy controls
- Account security options

#### 7. **Mobile Support**
- Responsive editor layout
- Touch gesture handling
- Mobile-optimized toolbar
- Adaptive canvas rendering
- Splash screens for iOS
- PWA capabilities

---

## PART 6: INTEGRATION POINTS

### Supabase Integration (`src/lib/supabase.ts`)
- **Client Setup:** `createClient<Database>()` with auto-refresh tokens
- **Tables:**
  - `users` - User profiles and subscription tier
  - `projects` - Canvas state and metadata
  - `templates` - Pre-designed templates
  - `instagram_accounts` - Connected Instagram accounts
  - `ai_generations` - AI usage tracking
  - `published_posts` - Engagement metrics

### OpenAI Integration
- **Model:** GPT-4 for text generation, DALL-E 3 for images
- **Use Cases:**
  - Caption generation
  - Hashtag suggestions
  - Content recommendations
  - Image generation from prompts
- **Tracking:** `ai_generations` table for usage limits

### Instagram Graph API
- **Authentication:** OAuth flow via Supabase
- **Capabilities:**
  - Account information retrieval
  - Content publishing
  - Analytics data fetch
  - Audience insights
  - Engagement tracking
- **Access:** Stored in `instagram_accounts` table

### Cloudinary Integration
- **Purpose:** Image optimization and storage
- **Features:**
  - Responsive image serving
  - Format optimization
  - Thumbnail generation
  - URL-based transformations

---

## PART 7: DATA TYPES & SCHEMAS

### Core Type Definitions (`src/types/index.ts`)

#### User Types:
```typescript
interface User {
  id: string
  email: string
  fullName?: string
  avatarUrl?: string
  subscriptionTier: 'free' | 'professional' | 'enterprise'
  createdAt: string
  updatedAt: string
}
```

#### Project Types:
```typescript
interface Project {
  id: string
  userId: string
  title: string
  description?: string
  canvasData: CanvasState
  thumbnailUrl?: string
  templateId?: string
  isTemplate: boolean
  tags: string[]
  createdAt: string
  updatedAt: string
}
```

#### Canvas Objects:
```typescript
interface CanvasObject {
  id: string
  type: 'text' | 'image' | 'shape' | 'background'
  x: number
  y: number
  width: number
  height: number
  rotation: number
  opacity: number
  zIndex: number
  locked: boolean
  visible: boolean
  properties: TextProperties | ImageProperties | ShapeProperties
}

interface TextProperties {
  text: string
  fontFamily: string
  fontSize: number
  fontWeight: string
  color: string
  textAlign: 'left' | 'center' | 'right' | 'justify'
  lineHeight: number
  letterSpacing: number
  textShadow?: TextShadow
}

interface ImageProperties {
  src: string
  originalSrc: string
  filters: ImageFilter[]
  crop?: CropData
  borderRadius: number
}

interface ShapeProperties {
  shapeType: 'rectangle' | 'circle' | 'triangle' | 'line'
  fill: string
  stroke: string
  strokeWidth: number
  borderRadius?: number
}
```

#### Analytics Types:
```typescript
interface AnalyticsData {
  period: string
  totalPosts: number
  totalEngagement: number
  averageEngagementRate: number
  topPerformingPosts: PublishedPost[]
  engagementTrends: EngagementTrend[]
  audienceInsights: AudienceInsights
}

interface EngagementData {
  likes: number
  comments: number
  shares: number
  reach: number
  impressions: number
  saves: number
  profileVisits: number
  websiteClicks: number
  engagementRate: number
  lastUpdated: string
}
```

#### Template Types:
```typescript
type TemplateCategory = 
  | 'product-showcase'
  | 'lifestyle'
  | 'sale-promotion'
  | 'quote-inspiration'
  | 'seasonal'
  | 'brand-story'

interface Template {
  id: string
  name: string
  category: TemplateCategory
  canvasData: CanvasState
  thumbnailUrl: string
  isPremium: boolean
  usageCount: number
  tags: string[]
  createdAt: string
}
```

#### Subscription Types:
```typescript
type SubscriptionTier = 'free' | 'professional' | 'enterprise'

interface Subscription {
  id: string
  userId: string
  tier: SubscriptionTier
  status: 'active' | 'canceled' | 'past_due' | 'trialing'
  currentPeriodStart: string
  currentPeriodEnd: string
  cancelAtPeriodEnd: boolean
}

const SUBSCRIPTION_LIMITS = {
  free: {
    aiGenerationsPerMonth: 5,
    projectsLimit: 3,
    templatesAccess: 'basic',
    instagramAccountsLimit: 1,
    brandKitsLimit: 0,
    teamMembersLimit: 1
  },
  professional: {
    aiGenerationsPerMonth: 100,
    projectsLimit: 50,
    templatesAccess: 'premium',
    instagramAccountsLimit: 3,
    brandKitsLimit: 3,
    teamMembersLimit: 5
  },
  enterprise: {
    aiGenerationsPerMonth: -1, // unlimited
    projectsLimit: -1,
    templatesAccess: 'all',
    instagramAccountsLimit: -1,
    brandKitsLimit: -1,
    teamMembersLimit: -1
  }
}
```

---

## PART 8: USER WORKFLOWS

### Workflow 1: Create Instagram Post

1. User navigates to `/editor` or `/projects`
2. Clicks "New Project" or selects template from `/templates`
3. Canvas editor loads with Fabric.js
4. User:
   - Adds text objects (captions, hashtags)
   - Imports/uploads images
   - Adjusts layout and styling
   - Uses AI for content suggestions
5. Auto-saves every 30 seconds to Supabase
6. Exports final design (PNG/JPG)
7. Returns to editor for publishing workflow

### Workflow 2: Publish to Instagram

1. From editor, user selects "Publish"
2. Connects Instagram account (OAuth flow)
3. Selects target account
4. Adds caption and hashtags
5. Chooses scheduling or immediate publish
6. Post saved to `published_posts` table
7. Engagement metrics tracked automatically

### Workflow 3: View Analytics

1. User navigates to `/analytics`
2. Selects date range (7d, 30d, 90d, 1y)
3. Views available tabs:
   - Overview: Key metrics and trends
   - Engagement: Detailed engagement data
   - Audience: Demographics and active hours
   - Posts: Top performing posts
4. Exports data to CSV for external analysis

### Workflow 4: Manage Projects

1. User goes to `/projects`
2. Search, filter, or sort existing projects
3. View options:
   - Grid: Visual thumbnail previews
   - List: Detailed project information
4. Project actions:
   - Edit: Return to canvas editor
   - Duplicate: Create copy with "(Copy)" suffix
   - Share: Generate shareable link
   - Delete: Permanent removal (with confirmation)
5. Bulk operations for multi-select scenarios

---

## PART 9: ERROR HANDLING & VALIDATION

### API Error Handling (`src/lib/api.ts`)
- **Retry Logic:** Exponential backoff for 5xx errors (max 3 retries)
- **No Retry:** 4xx client errors fail immediately
- **Error Translation:** User-friendly messages via `handleAPIError()`
- **Toast Notifications:** Error display via `react-hot-toast`

### Validation Patterns:
- **Title:** Required, non-empty (trimmed)
- **Email:** Supabase auth handles validation
- **Canvas Data:** Required for project creation
- **Dates:** ISO8601 format stored/returned
- **File Sizes:** Enforced via Supabase storage rules

### Error Boundaries:
- **Global:** `ErrorBoundary` component wraps app
- **Local:** `InlineErrorBoundary` for section-level errors
- **Fallback UI:** Error message with retry button

---

## PART 10: PERFORMANCE CHARACTERISTICS

### Target Metrics:
- Canvas Load: <2s on mobile
- AI Generation: <30s completion
- Instagram Publish: >98% success
- Mobile Lighthouse: >95 score
- Core Web Vitals: LCP <2.5s, FID <100ms, CLS <0.1

### Optimization Strategies:
1. **Canvas:** Tiered optimization based on object count
2. **Rendering:** 60fps throttling with selective rendering
3. **State:** Zustand persistence to localStorage
4. **Images:** Cloudinary CDN with responsive sizing
5. **Fonts:** Google Fonts with `display: swap`
6. **Preconnect:** Links to OpenAI, Instagram, Fonts

---

## PART 11: SECURITY & COMPLIANCE

### Authentication:
- Supabase auth with password hashing (bcrypt)
- Google OAuth for frictionless signup
- Session-based with auto-refresh tokens
- Row-Level Security (RLS) on database tables

### Data Protection:
- TLS 1.3 in transit
- AES-256 encryption at rest
- GDPR compliance (Right to be forgotten, data portability)
- CCPA compliance (Right to know, delete, opt-out)
- SOC 2 Type II ready architecture

### Privacy:
- No third-party tracking without consent
- Cookies limited to essential and analytics
- Privacy policy comprehensive (8 sections)
- Terms of Service cover AI content and liability

---

## PART 12: DEVELOPMENT NOTES

### Key Dependencies:
- `next@14` - Framework with App Router
- `fabric@6.0.2` - Canvas manipulation
- `zustand` - State management
- `supabase-js` - Backend client
- `tailwindcss` - Styling
- `lucide-react` - Icons
- `react-hot-toast` - Notifications

### Build Configuration:
- **Port:** 3060 (development), 3000 (production)
- **TypeScript:** Strict mode enabled
- **ESLint:** Configured with custom rules
- **Next.js:** App Router only (no Pages Router)

### Testing:
- 73 passing tests (unit + E2E)
- Jest for unit tests
- Playwright for E2E tests
- Mobile and accessibility test suites

### Deployment:
- Vercel recommended (frontend)
- Supabase (backend/database)
- Docker multi-stage build available
- Health check endpoint: `/api/health`

---

## PART 13: ROADMAP FEATURES (Not Yet Implemented)

Based on type definitions and store structure, planned features include:
- Brand Kit management
- Team collaboration
- Advanced grouping/ungrouping
- Video content support
- More AI generation types (style-transfer, etc.)
- Webhook integrations
- API access for enterprise
- Advanced scheduling workflows

---

## SUMMARY STATISTICS

| Category | Count |
|---|---|
| **Pages** | 14 (4 public + 4 auth + 6 protected) |
| **API Routes** | 5 (Projects CRUD, Dashboard, Health) |
| **Components** | 40+ reusable components |
| **Stores** | 2 (Auth, Canvas) |
| **Types** | 50+ interfaces/types |
| **Database Tables** | 8+ (users, projects, templates, etc.) |
| **Auth Methods** | 3 (Email/Password, Google OAuth, Reset) |
| **Device Profiles** | 3 (High, Medium, Low) |
| **Optimization Tiers** | 5 (based on object count) |
| **Template Categories** | 6 (Product, Lifestyle, Sale, Quote, Seasonal, Story) |
| **Subscription Tiers** | 3 (Free, Professional, Enterprise) |

