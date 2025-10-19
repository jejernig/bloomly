# Story: Analytics Greenfield – Pro Tier Campaign Insights

**Story ID:** analytics-greenfield-pro-tier-insights  
**Persona:** Priya Desai – Fashion Marketing Analyst (Professional plan)  
**Primary Device:** Desktop Chrome

## Scenario (Goal)
As Priya, I want to adjust the analytics range and metric view before exporting data so that I can brief leadership on which AI-assisted posts outperformed organic designs.

### Supporting Features
- `/analytics` date range toggle (7d/30d/90d/1y) and metric view switcher
- Supabase analytics aggregated dataset served through `/api/analytics`
- Client-side CSV exporter triggered by the `Export Data` action

## Context
- **Preconditions:** Authenticated session with analytics scope; at least 12 campaigns across two template families; Supabase row-level security permits project access.
- **Data Variants:** Compare Free vs Professional tier metrics; include campaigns with AI image usage and manual uploads.
- **Dependencies:** OpenAI usage ledger, Instagram Graph API insights, MCP SERFs hook `serf:analytics.refresh-materialized-view` to reseed data before run.

## Acceptance Criteria
- **Functional:** Date range buttons refresh KPI cards within 1s; metric tabs update charts in-place without full page reload; export button emits toast and downloads CSV with engagement metrics.
- **UX & Accessibility:** Keyboard-only navigation can reach filters and export; charts include accessible descriptions; high-contrast mode preserved.
- **Observability:** Emit `analytics.filter.applied` and `analytics.export.requested` events; log Supabase query latency; SERF hook records run ID.
- **Test Hooks:** MCP SERFs `@serf:analytics.greenfield` seeds sample data; Playwright trace should capture filter interactions; cleanup revokes export URL after assertions.
