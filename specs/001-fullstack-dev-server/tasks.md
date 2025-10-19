# Task Breakdown: Fullstack Development Server

**Feature**: [spec.md](./spec.md) | [plan.md](./plan.md) | [research.md](./research.md)
**Branch**: `001-fullstack-dev-server`
**Generated**: 2025-10-15

---

## Phase 1: Setup & Dependencies

**Goal**: Install required dependencies and establish project configuration baseline

- [ ] [TASK-001] [P1] [Story N/A] Install concurrently (^9.1.0) as dev dependency in `package.json`
- [ ] [TASK-002] [P1] [Story N/A] Install get-port (^7.1.0) as dev dependency in `package.json`
- [ ] [TASK-003] [P1] [Story N/A] Install tsx (^4.19.2) as dev dependency in `package.json`
- [ ] [TASK-004] [P1] [Story N/A] Install express (^4.18.0) as dependency in `package.json`
- [ ] [TASK-005] [P1] [Story N/A] Install @types/express (^4.17.0) as dev dependency in `package.json`
- [ ] [TASK-006] [P1] [Story N/A] Create `.env.local` template with BACKEND_PORT_RANGE_START=3401, BACKEND_PORT_RANGE_END=3410, FRONTEND_PORT=3060
- [ ] [TASK-007] [P1] [Story N/A] Update `.gitignore` to exclude `.env.local` if not already present

---

## Phase 2: Foundational Infrastructure (Blocking Prerequisites)

**Goal**: Create core utilities and backend scaffolding that all subsequent phases depend on

- [ ] [TASK-008] [P1] [Story 1] Create `scripts/` directory for development tooling
- [ ] [TASK-009] [P1] [Story 1] Implement `scripts/find-port.js` utility with get-port integration to detect available port in range 3401-3410
- [ ] [TASK-010] [P1] [Story 1] Create `server/` directory for backend application
- [ ] [TASK-011] [P1] [Story 1] Create `server/src/` directory for backend source code
- [ ] [TASK-012] [P1] [Story 1] Implement `server/src/index.ts` with Express server setup accepting PORT environment variable
- [ ] [TASK-013] [P1] [Story 1] Implement `server/src/config/port.ts` module to load port configuration from environment variables
- [ ] [TASK-014] [P2] [Story 2] Add `/health` endpoint in `server/src/index.ts` returning JSON with status, port, uptime, timestamp
- [ ] [TASK-015] [P1] [Story 1] Create `scripts/start-backend.js` Node script that uses find-port.js and launches tsx --watch with PORT environment variable

---

## Phase 3: User Story 1 - Single Command Development Startup (P1)

**Goal**: Enable `npm run dev:fullstack` to start both services with hot reload

**User Story**: As a developer, I want to start both the frontend Next.js application and backend services simultaneously with a single command so that I can begin development quickly without manually starting multiple processes.

- [ ] [TASK-016] [P1] [Story 1] Add `dev:frontend` script to `package.json` running `next dev --port 3060`
- [ ] [TASK-017] [P1] [Story 1] Add `dev:backend` script to `package.json` running `node scripts/start-backend.js`
- [ ] [TASK-018] [P1] [Story 1] Add `dev:fullstack` script to `package.json` using concurrently with --kill-others flag, NEXT and API prefixes, blue/green colors, running npm:dev:frontend and npm:dev:backend
- [ ] [TASK-019] [P1] [Story 1] Configure tsx --watch in start-backend.js to watch `server/src/**/*.ts` files for changes
- [ ] [TASK-020] [P1] [Story 1] Test that `npm run dev:fullstack` starts both frontend (port 3060) and backend (port 3401-3410) within 60 seconds
- [ ] [TASK-021] [P1] [Story 1] Test that frontend hot reload works within 2 seconds when editing `src/app/page.tsx`
- [ ] [TASK-022] [P1] [Story 1] Test that backend auto-restarts within 5 seconds when editing `server/src/index.ts`
- [ ] [TASK-023] [P1] [Story 1] Test that Ctrl+C cleanly terminates both processes with zero orphaned processes (verify with process list check)

---

## Phase 4: User Story 2 - Health Check and Status Visibility (P2)

**Goal**: Provide clear, timestamped status messages for each service

**User Story**: As a developer, I want to see clear status messages indicating when each service (frontend and backend) is ready so that I know when I can safely begin testing or development work.

- [ ] [TASK-024] [P2] [Story 2] Implement startup logging in `scripts/start-backend.js` with "🔍 Found available port: {port}" message
- [ ] [TASK-025] [P2] [Story 2] Implement ready logging in `server/src/index.ts` with "🚀 Backend listening on http://localhost:{port}" message after server.listen callback
- [ ] [TASK-026] [P2] [Story 2] Add timestamp prefix to backend logs using ISO 8601 format (YYYY-MM-DDTHH:mm:ss.sssZ)
- [ ] [TASK-027] [P2] [Story 2] Implement `scripts/health-check.js` utility that polls `/health` endpoint until 200 response or timeout (30 seconds)
- [ ] [TASK-028] [P2] [Story 2] Add health check call in `scripts/start-backend.js` after backend starts, displaying "✓ Backend health check passed" on success
- [ ] [TASK-029] [P2] [Story 2] Configure concurrently in package.json with --prefix-colors "blue,green" for visual distinction
- [ ] [TASK-030] [P2] [Story 2] Test that console output shows distinct [NEXT] and [API] prefixes with appropriate colors
- [ ] [TASK-031] [P2] [Story 2] Test that readiness messages appear for both services within expected timeframes (frontend <30s, backend <10s)

---

## Phase 5: User Story 3 - Graceful Shutdown on Error (P3)

**Goal**: Ensure cascading shutdown when any service fails

**User Story**: As a developer, I want the fullstack development server to automatically stop all processes if any one service fails to start or crashes so that I don't have orphaned processes consuming resources.

- [ ] [TASK-032] [P3] [Story 3] Verify concurrently --kill-others flag terminates all processes when one fails
- [ ] [TASK-033] [P3] [Story 3] Implement signal handlers (SIGINT, SIGTERM) in `server/src/index.ts` that call server.close() with 5-second timeout
- [ ] [TASK-034] [P3] [Story 3] Add graceful shutdown logging in backend: "📦 Received SIGINT, shutting down backend..." and "✅ Backend stopped"
- [ ] [TASK-035] [P3] [Story 3] Implement error handling in `scripts/start-backend.js` that exits with code 1 if port detection fails with message "❌ Failed to start: All ports in range 3401-3410 are in use"
- [ ] [TASK-036] [P3] [Story 3] Implement error handling in `scripts/start-backend.js` that exits with code 1 if backend server fails to start with clear error message
- [ ] [TASK-037] [P3] [Story 3] Test that frontend failure (e.g., port 3060 in use) terminates backend process and displays error identifying frontend failure
- [ ] [TASK-038] [P3] [Story 3] Test that backend failure (e.g., all ports 3401-3410 in use) terminates frontend process and displays error identifying backend failure
- [ ] [TASK-039] [P3] [Story 3] Test that Ctrl+C during startup terminates both processes cleanly before full initialization
- [ ] [TASK-040] [P3] [Story 3] Verify no orphaned Node.js processes remain after forced termination (ps aux | grep node check on macOS/Linux)

---

## Phase 6: Cross-Platform Compatibility & Edge Cases

**Goal**: Ensure system works on macOS, Linux, and Windows with robust error handling

- [ ] [TASK-041] [P1] [Story 1] Test `npm run dev:fullstack` on macOS (verify signal handling, process cleanup)
- [ ] [TASK-042] [P1] [Story 1] Test `npm run dev:fullstack` on Linux (verify signal handling, process cleanup)
- [ ] [TASK-043] [P1] [Story 1] Test `npm run dev:fullstack` on Windows (verify SIGINT handling, process cleanup with shell: false)
- [ ] [TASK-044] [P2] [Story 2] Handle edge case: Frontend port 3060 already in use - display error "❌ Failed to bind port 3060: Address already in use"
- [ ] [TASK-045] [P2] [Story 2] Handle edge case: All backend ports 3401-3410 in use - display error "❌ Failed to start: All ports in range 3401-3410 are in use"
- [ ] [TASK-046] [P2] [Story 2] Validate Node.js version >= 20.0.0 in scripts/start-backend.js before starting backend, exit with error if incompatible
- [ ] [TASK-047] [P3] [Story 3] [FR-011] Handle edge case: Missing environment variables - validate BACKEND_PORT_RANGE_START and BACKEND_PORT_RANGE_END in server/src/config/port.ts, provide defaults if missing
- [ ] [TASK-048] [P3] [Story 3] Handle edge case: Multiple simultaneous `npm run dev:fullstack` instances - detect and warn about port conflicts with actionable guidance
- [ ] [TASK-049] [P3] [Story 3] Handle edge case: Missing backend dependencies - catch MODULE_NOT_FOUND errors in scripts/start-backend.js and suggest `npm install`

---

## Phase 7: Testing & Documentation

**Goal**: Comprehensive test coverage and developer documentation

### Unit Tests (Jest)

- [ ] [TASK-050] [P1] [Story 1] Create `tests/unit/find-port.test.js` with tests for port detection logic (available port, all ports in use, invalid range)
- [ ] [TASK-051] [P1] [Story 1] Create `tests/unit/dev-server.test.js` with tests for process orchestration logic (startup, shutdown, error handling)
- [ ] [TASK-052] [P2] [Story 2] Create `tests/unit/health-check.test.js` with tests for health check polling (success, timeout, connection refused)
- [ ] [TASK-053] [P1] [Story 1] Verify unit test coverage is >80% for all scripts/ utilities

### E2E Tests (Playwright)

- [ ] [TASK-054] [P1] [Story 1] Create `tests/e2e/fullstack-dev.spec.ts` with test "should start both frontend and backend services"
- [ ] [TASK-055] [P1] [Story 1] Add E2E test "should reload frontend on code changes" (edit src/app/page.tsx, verify hot reload within 2s)
- [ ] [TASK-056] [P1] [Story 1] Add E2E test "should restart backend on code changes" (edit server/src/index.ts, verify restart within 5s)
- [ ] [TASK-057] [P1] [Story 1] Add E2E test "should terminate cleanly on Ctrl+C" (send SIGINT, verify both processes exit with code 0)
- [ ] [TASK-058] [P2] [Story 2] Add E2E test "should display readiness messages for both services" (capture stdout, verify [NEXT] and [API] prefixes with URLs)
- [ ] [TASK-059] [P3] [Story 3] Add E2E test "should terminate all processes on frontend failure" (block port 3060, verify both processes exit)
- [ ] [TASK-060] [P3] [Story 3] Add E2E test "should terminate all processes on backend failure" (block ports 3401-3410, verify both processes exit)
- [ ] [TASK-061] [P3] [Story 3] Add E2E test "should handle port conflicts gracefully" (start dev:fullstack, block next port in range, verify sequential port selection)

### Documentation

- [ ] [TASK-062] [P1] [Story N/A] Update root README.md with "Development" section documenting `npm run dev:fullstack` command
- [ ] [TASK-063] [P1] [Story N/A] Add "Environment Variables" section to README.md documenting BACKEND_PORT_RANGE_START, BACKEND_PORT_RANGE_END, FRONTEND_PORT
- [ ] [TASK-064] [P2] [Story N/A] Create "Troubleshooting" section in README.md covering common issues (port conflicts, missing dependencies, orphaned processes)
- [ ] [TASK-065] [P1] [Story N/A] Update package.json "scripts" section with inline comments explaining each dev script
- [ ] [TASK-066] [P2] [Story N/A] Add JSDoc comments to all functions in scripts/ directory (find-port.js, start-backend.js, health-check.js)

---

## Phase 8: Final Polish & Integration

**Goal**: Performance validation, cleanup, and production readiness

- [ ] [TASK-067] [P1] [Story 1] Verify complete startup time is <60 seconds on standard development machine (MacBook Pro 2020 or equivalent)
- [ ] [TASK-068] [P1] [Story 1] Verify frontend hot reload occurs within 2 seconds (measure with performance.now())
- [ ] [TASK-069] [P1] [Story 1] Verify backend restart occurs within 5 seconds (measure tsx --watch restart time)
- [ ] [TASK-070] [P1] [Story 1] Verify port detection occurs within 1 second (<50ms expected with get-port)
- [ ] [TASK-071] [P2] [Story 2] Add optional type checking in parallel: create `type-check:watch` script running `tsc --noEmit --watch --preserveWatchOutput`
- [ ] [TASK-072] [P2] [Story 2] Update dev:fullstack script to optionally include type checking via ENABLE_TYPE_CHECKING environment variable
- [ ] [TASK-073] [P3] [Story N/A] Run full test suite (unit + E2E) and verify all tests pass (target: 100% pass rate)
- [ ] [TASK-074] [P3] [Story N/A] Run ESLint on new files (scripts/, server/) and fix any violations
- [ ] [TASK-075] [P3] [Story N/A] Run TypeScript type checking on server/ directory and resolve all type errors
- [ ] [TASK-076] [P1] [Story N/A] Create PR checklist in `.github/PULL_REQUEST_TEMPLATE.md` including "Tested npm run dev:fullstack on macOS/Linux/Windows"
- [ ] [TASK-077] [P1] [Story N/A] Final manual testing: Complete all scenarios in research.md "Manual Testing Checklist" (8 items)

---

## Summary

**Total Tasks**: 77
**Blocking Tasks (Phase 2)**: 8 (TASK-008 to TASK-015)
**User Story 1 (P1)**: 8 core tasks + 4 tests = 12 tasks
**User Story 2 (P2)**: 8 core tasks + 2 tests = 10 tasks
**User Story 3 (P3)**: 8 core tasks + 4 tests = 12 tasks
**Cross-Platform & Edge Cases**: 9 tasks
**Testing & Documentation**: 16 tasks
**Final Polish**: 11 tasks

**Estimated Effort**: 3-5 days for experienced developer
**Critical Path**: Phase 2 (foundational) → Phase 3 (P1 functionality) → Phase 6 (cross-platform) → Phase 8 (final validation)

**Dependencies**:
- All user story phases depend on Phase 2 (foundational infrastructure)
- Phase 6 (cross-platform) can run in parallel with Phase 4 and 5
- Phase 7 (testing) should run after core implementation (Phase 3-5) is complete
- Phase 8 (final polish) requires all previous phases to be complete

**Success Validation**:
- All 8 success criteria (SC-001 to SC-008) from spec.md must be verified and passing
- All 8 manual testing checklist items from research.md must pass
- Zero orphaned processes across all test scenarios
- 100% test pass rate for unit and E2E tests

---

**Task Breakdown Status**: ✅ Complete
**Ready for Implementation**: ✅ Yes
**Next Step**: Run `/speckit.analyze` to validate consistency across spec, plan, and tasks
