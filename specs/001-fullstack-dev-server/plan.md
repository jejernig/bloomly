# Implementation Plan: Fullstack Development Server

**Branch**: `001-fullstack-dev-server` | **Date**: 2025-10-15 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-fullstack-dev-server/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Create a unified development environment that allows developers to start both the Next.js frontend (port 3060) and a custom Node.js/Express backend (ports 3401-3410) with a single `npm run dev:fullstack` command. The system will manage process orchestration, provide clear status visibility, handle graceful shutdowns, and support hot reload for both services across platforms (macOS, Linux, Windows).

## Technical Context

**Language/Version**: Node.js 20.0.0+ (existing project requirement)
**Primary Dependencies**: concurrently (process orchestration), tsx (backend auto-restart), Next.js 14 (existing), Express (backend framework)
**Storage**: N/A (development tooling, no persistent storage)
**Testing**: Jest (unit tests for orchestration logic), Playwright (E2E tests for full stack startup)
**Target Platform**: Cross-platform (macOS, Linux, Windows) - developer workstations
**Project Type**: Web application (frontend + backend)
**Performance Goals**:
- Complete startup in <60 seconds
- Frontend hot reload <2 seconds
- Backend restart <5 seconds
- Port detection <1 second

**Constraints**:
- Must work across platforms without platform-specific shell scripts
- Zero orphaned processes on shutdown
- Frontend port fixed at 3060 (existing configuration)
- Backend port range 3401-3410 (auto-select first available)
- Must integrate with existing Next.js dev server

**Scale/Scope**: Single developer workstation, 2 concurrent processes (frontend + backend), 10 available backend ports

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

**Initial Check (Pre-Phase 0)**: ✅ PASSED
- Constitution template not yet filled in for this project
- Proceeding with standard best practices:
  - ✅ Test-driven approach (unit tests for port detection, integration tests for full stack startup)
  - ✅ Simplicity-first (using established tools like concurrently rather than custom solutions)
  - ✅ Cross-platform compatibility (Node.js built-ins, no shell-specific commands)
  - ✅ Clear interfaces (npm script command with environment variable configuration)

**Post-Phase 1 Re-check**: ✅ PASSED

Design adheres to software engineering best practices:
- ✅ **Modularity**: Separate scripts for orchestration, port detection, and process management
- ✅ **Testability**: Unit tests for utilities, integration tests for full stack, E2E tests for user workflows
- ✅ **Simplicity**: Using industry-standard tools (concurrently, get-port, tsx) rather than custom implementations
- ✅ **Cross-Platform**: Node.js built-in modules, no platform-specific shell commands
- ✅ **Maintainability**: Clear separation of concerns (scripts/, server/, src/)
- ✅ **Documentation**: Comprehensive contracts, data models, and quickstart guides
- ✅ **Error Handling**: Graceful shutdown, timeout mechanisms, clear error messages
- ✅ **Performance**: Fast restarts (tsx), minimal overhead, efficient port detection

## Project Structure

### Documentation (this feature)

```
specs/001-fullstack-dev-server/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```
# Web application structure (frontend + backend)

# Frontend (existing)
src/app/                 # Next.js 14 App Router (existing)
src/components/          # React components (existing)
src/lib/                 # Utilities (existing)

# Backend (NEW)
server/
├── src/
│   ├── index.ts         # Main Express server entry point
│   ├── routes/          # API route handlers
│   ├── middleware/      # Express middleware
│   └── config/          # Configuration (port selection, env vars)
└── tests/
    ├── unit/            # Unit tests for utilities
    └── integration/     # API integration tests

# Development tooling (NEW)
scripts/
├── dev-server.js        # Process orchestrator for fullstack dev
├── find-port.js         # Port availability detection utility
└── health-check.js      # Service readiness detection

# Tests (enhanced)
tests/
├── e2e/
│   └── fullstack-dev.spec.ts  # E2E tests for dev:fullstack command
├── unit/
│   ├── dev-server.test.js     # Unit tests for orchestrator
│   └── find-port.test.js      # Unit tests for port detection
└── integration/               # Existing

# Configuration
package.json             # Add dev:fullstack script and dependencies
.env.local               # Add BACKEND_PORT_RANGE configuration
```

**Structure Decision**: Using web application structure with separate `server/` directory for the new Express backend. Development tooling in `scripts/` directory to keep orchestration logic separate from application code. Existing Next.js frontend structure remains unchanged in `src/`.

## Complexity Tracking

*Fill ONLY if Constitution Check has violations that must be justified*

No violations identified. Approach uses standard development tooling patterns and avoids unnecessary complexity.
