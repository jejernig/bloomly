# User Story Template

## Persona
- **Name:** <!-- Reference persona from docs/PERSONA.md -->
- **Role & Tier:** <!-- e.g., Boutique owner on Professional plan -->
- **Primary Device:** <!-- Desktop, Tablet, Mobile -->

## Scenario (Goal)
- **Statement:** As [Persona], I want to [action], so that [value].
- **Supporting Features:** <!-- Link modules (e.g., /dashboard, Supabase Edge Function) -->

## Context
- **Preconditions:** <!-- Auth state, data seeds, feature toggles -->
- **Data Variants:** <!-- Free vs Pro tier, locale, project counts -->
- **Dependencies:** <!-- External APIs, MCP SERFs hooks, background jobs -->

## Acceptance Criteria
- **Functional:** <!-- Bullet list of user-facing outcomes -->
- **UX & Accessibility:** <!-- State UX expectations, WCAG notes -->
- **Observability:** <!-- Logs, analytics events, alerts -->
- **Test Hooks:** <!-- MCP SERFs runbook tags, fixture handles, cleanup -->

---

> **Test Artifacts:** Generate Playwright (`*.spec.ts`), Maestro (`*.yaml`), integration (`*.test.ts`), unit (`*.test.tsx`/`.ts`), and smoke (`*.smoke.ts`) suites referencing this story ID.
