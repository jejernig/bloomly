# Dashboard Issues Found

## Testing Session: 2025-10-16

## Executive Summary
**Total Issues Found**: 5 (3 High Severity, 1 Medium Severity, 1 Medium Severity)
**Critical Finding**: Dashboard is displaying mock/fake data to users instead of real metrics

**Status**: ✅ Testing Complete - Issues Identified, Ready for Fixes

### Issues by Severity
- **High (3)**: Mock data in UsageStats, Dashboard Stats API, Missing real-time integration
- **Medium (2)**: Sign-in form hydration mismatch, Missing Instagram Connect page

### Impact on Users
The dashboard appears functional but shows entirely fake data:
- All users see the same statistics (24 posts, 4.2% engagement, 2400 followers)
- Usage quotas don't reflect actual consumption
- Users can't make informed decisions about upgrades
- Analytics are meaningless
- Instagram integration is broken (404)

### Issue #1: Hydration Mismatch in Sign-In Form
**Severity**: Medium
**Component**: `/src/app/auth/signin/page.tsx`
**Error**:
```
Warning: Prop `htmlFor` did not match. Server: "input-w9citumsq" Client: "input-e..."
```

**Description**: The server and client are generating different IDs for form input labels, causing a hydration mismatch. This can lead to accessibility issues and React warnings.

**Impact**:
- Accessibility problems (labels not properly associated with inputs)
- React hydration warnings in console
- Potential form interaction issues on first page load

**Root Cause**: Likely using dynamic ID generation without consistent seeding between server and client.

**Suggested Fix**: Use stable, predictable IDs for form inputs or ensure the ID generation is deterministic between server and client renders.

---

## Testing Method
- Tool: Playwright Browser Automation
- Test Users: free@bloomly.io, pro@bloomly.io, ent@bloomly.io
- Environment: http://localhost:3060

### Issue #2: UsageStats Using Mock Data
**Severity**: High
**Component**: `/src/components/dashboard/UsageStats.tsx` (lines 9-15)
**Code**:
```typescript
// Mock usage data - in real app this would come from the API
const mockUsage = {
  aiGenerationsUsed: 18,
  projectsCreated: 5,
  postsPublished: 12,
  monthYear: '2024-09',
}
```

**Description**: The UsageStats component is using hardcoded mock data instead of fetching real usage data from the API.

**Impact**:
- Users see inaccurate usage statistics
- Quota enforcement is disconnected from displayed usage
- Users can't track their actual AI generation, project, or Instagram account usage
- Tier upgrades may appear unnecessary or urgent incorrectly

**Suggested Fix**: Create a `/api/usage-stats` endpoint and integrate it with the UsageStats component to fetch real-time usage data.

---

### Issue #3: Dashboard Stats API Returns Mock Data
**Severity**: High
**Component**: `/src/app/api/dashboard-stats/route.ts` (lines 6-25)
**Description**: The `/api/dashboard-stats` endpoint exists but returns hardcoded mock data instead of querying the database.

**Code**:
```typescript
// For now, return mock data since we don't have real analytics yet
// In a real implementation, this would fetch from Supabase tables
const dashboardData = {
  postsCreated: { value: 24, change: 12 },
  engagementRate: { value: 4.2, change: 8 },
  followers: { value: 2400, change: 5 },
  aiGenerations: { used: 18, total: 100 }
}
```

**Impact**:
- Users never see real engagement metrics
- Posts Created count is always wrong (shows 24 for everyone)
- Engagement Rate is fake (always 4.2%)
- Followers count is fake (always 2400)
- AI Generations shows fake usage (always 18/100)
- Users can't track their actual performance
- Defeats the purpose of having a dashboard

**Suggested Fix**: Update `/src/app/api/dashboard-stats/route.ts` to:
1. Fetch real project count from `projects` table
2. Fetch real Instagram engagement data from `published_posts` table
3. Fetch real AI generation usage from `ai_generations` table
4. Calculate real change percentages by comparing with previous period

---

### Issue #4: UsageStats Missing Real-Time Data Integration
**Severity**: High
**Component**: `/src/components/dashboard/UsageStats.tsx`

**Description**: Unlike DashboardOverview and RecentProjects which fetch real data via API, UsageStats doesn't have any API integration at all. It only uses mock data.

**Impact**:
- Critical for RBAC enforcement - users need to see accurate quota usage
- Users may hit quota limits without warning
- Free tier users may not know when to upgrade
- Professional users may think they're using more/less than they actually are

**Suggested Fix**: Create `/api/usage-stats` endpoint that queries:
- `ai_generations` table for AI usage count
- `projects` table for project count
- `instagram_accounts` table for connected accounts
- Return data grouped by current month

---

### Issue #5: Missing Instagram Connect Route
**Severity**: Medium
**Component**: `/src/components/dashboard/QuickActions.tsx` (line 24)
**Route**: `/instagram/connect`

**Description**: The Quick Actions component links to `/instagram/connect` but this page doesn't exist in the app router structure.

**Impact**:
- "Connect Instagram" Quick Action leads to 404
- Users can't connect Instagram accounts from dashboard
- Core feature is inaccessible

**Suggested Fix**: Create `/src/app/instagram/connect/page.tsx` with Instagram OAuth flow.

---

## Next Steps
1. ✅ Issue #1 found in sign-in form hydration mismatch
2. ✅ Issue #2 found - UsageStats using mock data
3. ✅ Issue #3 found - Missing /api/dashboard-stats endpoint
4. ✅ Issue #4 found - UsageStats missing API integration
5. ✅ Issue #5 found - Missing /instagram/connect route
6. Check if /analytics route exists (Quick Action target)
7. Create missing API endpoints
8. Fix identified issues
