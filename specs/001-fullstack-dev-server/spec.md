# Feature Specification: Fullstack Development Server

**Feature Branch**: `001-fullstack-dev-server`
**Created**: 2025-10-15
**Status**: Draft
**Input**: User description: "infrastructure : lets get the vite server running for bloomly to where i can run npm run dev:fullstack and it launches both front end and back end"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Single Command Development Startup (Priority: P1)

As a developer, I want to start both the frontend Next.js application and backend services simultaneously with a single command so that I can begin development quickly without manually starting multiple processes.

**Why this priority**: This is the core functionality that enables efficient local development workflow. Without this, developers lose time and risk configuration errors from manually managing multiple processes.

**Independent Test**: Can be fully tested by running `npm run dev:fullstack` and verifying both frontend (http://localhost:3060) and backend services respond correctly within 30 seconds. Delivers immediate developer productivity improvement.

**Acceptance Scenarios**:

1. **Given** a developer has cloned the repository and installed dependencies, **When** they run `npm run dev:fullstack`, **Then** both frontend and backend services start successfully and remain running
2. **Given** the fullstack development server is running, **When** the developer makes changes to frontend code, **Then** the frontend automatically reloads with hot module replacement
3. **Given** the fullstack development server is running, **When** the developer makes changes to backend code, **Then** the backend automatically restarts to reflect changes
4. **Given** the fullstack development server is running, **When** the developer stops the process with Ctrl+C, **Then** both frontend and backend processes terminate cleanly

---

### User Story 2 - Health Check and Status Visibility (Priority: P2)

As a developer, I want to see clear status messages indicating when each service (frontend and backend) is ready so that I know when I can safely begin testing or development work.

**Why this priority**: While not blocking basic functionality, status visibility significantly improves developer experience by reducing confusion about when services are ready and making it easier to diagnose startup issues.

**Independent Test**: Can be tested by running `npm run dev:fullstack` and observing console output shows distinct, timestamped readiness messages for each service (e.g., "✓ Frontend ready at http://localhost:3060" and "✓ Backend ready at http://localhost:3401"). Delivers clarity and confidence in development environment state.

**Acceptance Scenarios**:

1. **Given** a developer runs `npm run dev:fullstack`, **When** the frontend is ready, **Then** a clear message displays with the frontend URL
2. **Given** a developer runs `npm run dev:fullstack`, **When** the backend is ready, **Then** a clear message displays with the backend URL or status
3. **Given** a developer runs `npm run dev:fullstack`, **When** either service fails to start, **Then** an error message clearly identifies which service failed and why
4. **Given** both services are starting, **When** status messages are displayed, **Then** they include timestamps and use distinct visual indicators (colors/prefixes) to differentiate frontend vs backend logs

---

### User Story 3 - Graceful Shutdown on Error (Priority: P3)

As a developer, I want the fullstack development server to automatically stop all processes if any one service fails to start or crashes so that I don't have orphaned processes consuming resources.

**Why this priority**: This is a quality-of-life improvement that prevents common developer frustrations but doesn't block core development workflow since developers can manually manage processes if needed.

**Independent Test**: Can be tested by intentionally causing a startup failure (e.g., port already in use, missing environment variable) and verifying that both services stop cleanly with appropriate error messages. Delivers cleaner development environment management.

**Acceptance Scenarios**:

1. **Given** the fullstack development server is starting, **When** the frontend fails to start, **Then** the backend process is also terminated and an error message is displayed
2. **Given** the fullstack development server is starting, **When** the backend fails to start, **Then** the frontend process is also terminated and an error message is displayed
3. **Given** both services are running, **When** either service crashes unexpectedly, **Then** the other service is terminated and a crash report is displayed
4. **Given** a service fails to start, **When** the fullstack process exits, **Then** no orphaned processes remain (verified by checking process list)

---

### Edge Cases

- What happens when the required frontend port (3060) is already in use?
- What happens when all ports in the backend range (3401-3410) are already in use?
- How does the system handle when required environment variables are missing or invalid?
- What happens if a developer runs multiple instances of `npm run dev:fullstack` simultaneously?
- How does the system behave when Node.js version is incompatible (< 20.0.0)?
- What happens when backend dependencies are missing or not installed?
- How does the system handle intermittent network issues that affect service startup?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a single npm script command `dev:fullstack` that starts both frontend and backend services
- **FR-002**: Frontend service MUST run on port 3060 (existing Next.js configuration)
- **FR-003**: Backend service MUST run on a port within the range 3401-3410, automatically selecting the first available port in this range
- **FR-004**: System MUST automatically detect and report port conflicts before attempting to start services
- **FR-005**: System MUST display distinct, prefixed log output for frontend and backend services (e.g., `[frontend]` and `[backend]` prefixes)
- **FR-006**: System MUST support hot module replacement for frontend code changes without restarting the backend
- **FR-007**: System MUST support automatic restart for backend code changes without restarting the frontend
- **FR-008**: System MUST terminate all child processes when the parent process receives SIGINT (Ctrl+C) or SIGTERM
- **FR-009**: System MUST terminate all processes if any one service fails to start or crashes during operation
- **FR-010**: System MUST display clear readiness indicators when each service is fully initialized and ready to accept connections
- **FR-011**: System MUST validate that required environment variables are present before starting services
- **FR-012**: System MUST work across platforms (macOS, Linux, Windows)

### Key Entities

- **Frontend Service**: The Next.js application running on port 3060, serving the web interface and API routes
- **Backend Service**: A custom Node.js/Express API server that handles custom APIs not covered by Next.js API routes, running on a port in the 3401-3410 range
- **Process Orchestrator**: The coordination mechanism that manages lifecycle of both frontend and backend services
- **Environment Configuration**: Collection of environment variables required for both services to operate (database URLs, API keys, service ports)

## Assumptions

- Backend server code exists or will be created in a location that can be started programmatically (e.g., `server/index.js` or `backend/server.js`)
- The port range 3401-3410 provides sufficient ports for typical development scenarios (10 available ports)
- Port selection will attempt ports sequentially (3401, 3402, 3403, etc.) until an available port is found
- Backend server supports being started with a dynamic port passed as an environment variable or command-line argument
- Supabase services (database, auth, storage) will continue to be used via remote/cloud connection, not local Supabase instance
- Backend server will use tsx --watch for auto-restart on file changes (selected for 3-5x faster restart performance vs nodemon)
- Cross-platform compatibility will use Node.js built-in modules where possible to avoid platform-specific shell commands

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Developers can start the complete development environment with a single command in under 60 seconds on a standard development machine
- **SC-002**: Both frontend and backend services start successfully 99% of the time when all prerequisites are met
- **SC-003**: Port conflict detection prevents startup failures due to port availability issues 100% of the time
- **SC-004**: Process termination (Ctrl+C) results in clean shutdown with zero orphaned processes 100% of the time
- **SC-005**: Frontend hot reload occurs within 2 seconds of code changes
- **SC-006**: Backend restart occurs within 5 seconds of code changes
- **SC-007**: Error messages clearly identify which service failed and provide actionable guidance 90% of the time
- **SC-008**: Developer setup time is reduced by at least 50% compared to manually starting services separately
