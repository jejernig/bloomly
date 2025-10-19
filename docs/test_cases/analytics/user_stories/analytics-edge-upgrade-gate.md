# Story: Analytics Edge – Upgrade Gate Experience

**Story ID:** analytics-edge-upgrade-gate  
**Persona:** Sophia Reyes – Boutique Owner (Free plan trial)  
**Primary Device:** iPad Pro, Safari

## Scenario (Goal)
As Sophia, I want to understand why analytics is blocked on the Free plan and navigate to upgrade without confusion so that I can decide whether to pay for Professional.

### Supporting Features
- `/analytics` upgrade-required state rendered when API returns `requiresUpgrade`
- Supabase plan metadata stored in `profile.subscription_tier`
- CTA routing to `/settings` for plan upgrades

## Context
- **Preconditions:** Authenticated Free tier account; Supabase `analytics` endpoint responds with `403` and `requiresUpgrade: true`.
- **Data Variants:** Users with pending trial expiration; accounts with previously connected Instagram tokens.
- **Dependencies:** Supabase RLS for plan gating, MCP SERFs hook `serf:analytics.force-upgrade-required`, router navigation guards.

## Acceptance Criteria
- **Functional:** Page renders upgrade hero, benefit grid, and CTA buttons; clicking `Upgrade to Professional` routes to `/settings` preserving return path; `Back to Dashboard` returns user without stale loading spinners.
- **UX & Accessibility:** Messaging clearly states restriction and benefits; buttons are keyboard focusable; responsive layout stacks cards on mobile without overflow.
- **Observability:** Emit `analytics.access_blocked` event with tier context; capture CTA clicks; SERF teardown resets gating.
- **Test Hooks:** MCP SERFs `@serf:analytics.upgrade-gate` to simulate 403; Playwright verifies messaging and navigation; Maestro asserts mobile stacking; integration tests confirm API returns upgrade flag.
