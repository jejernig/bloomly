# Repository Guidelines

## Project Structure & Module Organization
The Next.js frontend lives in `src/app`, with shared UI in `src/components`, domain logic in `src/lib` and `src/hooks`, and client state in `src/stores`. Type definitions sit under `src/types`, while styling utilities are in `src/styles`. The Express API shim runs from `server/` and is started via `scripts/start-backend.js`. End-to-end, accessibility, and performance suites are grouped in `tests/`, while component and unit tests stay alongside code in `src/__tests__`. Static assets reside in `public/`, infrastructure references in `docs/`, and Supabase migrations plus generated SQL live in `supabase/`.

## Build, Test, and Development Commands
- `npm run dev:fullstack` – boot the Next.js UI on port 3060 and the Express API together.
- `npm run build && npm start` – create a production build and serve it locally.
- `npm run lint` & `npm run type-check` – enforce ESLint (Next core-web-vitals rules) and TypeScript correctness.
- `npm run test`, `npm run test:coverage` – execute Jest unit suites and generate coverage reports in `coverage/`.
- `npm run test:e2e`, `npm run test:accessibility` – run Playwright scenarios from `tests/e2e` and `tests/accessibility`.
- `npm run generate-types` – refresh Supabase client typings into `src/types/supabase.ts`.

## Coding Style & Naming Conventions
We use modern TypeScript with module syntax and 2-space indentation (Prettier 3 + Tailwind plugin). Import shared modules via the `@/` alias rather than relative paths. Components, stores, and Zustand slices follow PascalCase; hooks remain camelCase prefixed with `use`; test files adopt `*.spec.ts(x)` or `*.test.ts(x)`. ESLint forbids `var`, loose equality, stray alerts, and bare `console.log`; only `console.warn` and `console.error` are acceptable outside debugging. Run Prettier before submitting UI-heavy changes to keep Tailwind class ordering consistent.

## Testing Guidelines
Jest targets React units in `src/**/__tests__` with the project-wide coverage floor of 75% lines/branches and elevated thresholds for `src/components/auth`, `src/components/ui`, and `src/stores`. Prefer Testing Library helpers from `src/test-utils.tsx`. Playwright specs in `tests/e2e` should tag scenarios (`@smoke`, `@critical`) to integrate with CI filters. Keep fixtures under `tests/utils` and reset state via provided helpers. New features need at least one Jest spec plus, when user flows change, an accompanying Playwright path.

## Commit & Pull Request Guidelines
Follow Conventional Commits (`feat:`, `fix:`, `chore:`) as seen in recent history; limit the subject to 72 characters and use the imperative mood. Before pushing, run `npm run lint`, `npm run type-check`, and either `npm run test:coverage` or the targeted Playwright command you touched. Pull requests should include: concise summary, linked Linear/GitHub issue, screenshots or recordings for UI deltas, and notes on test coverage. Mark environment or database changes clearly and attach any updated Supabase migration paths.

## Environment & Security Notes
Copy `.env.example` to `.env.local` for local work; avoid committing secrets or generated tokens. Supabase credentials and third-party API keys must come from 1Password. When updating Docker or `docker-compose.yml`, verify the `nginx/` config and note port changes in the PR description.
