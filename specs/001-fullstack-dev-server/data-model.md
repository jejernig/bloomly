# Data Model: Fullstack Development Server

**Feature**: [spec.md](./spec.md) | [plan.md](./plan.md) | [research.md](./research.md)

## Overview

This feature is primarily infrastructure-focused and does not introduce persistent data entities. However, it does involve runtime state management for process orchestration and configuration.

## Runtime State Entities

### 1. ProcessState

Represents the runtime state of a managed development process (frontend or backend).

**Properties**:
- `name`: string - Process identifier ("frontend" or "backend")
- `command`: string - Shell command being executed
- `port`: number - Port number the service is running on
- `pid`: number | null - Process ID if running
- `status`: ProcessStatus - Current process state
- `startTime`: Date | null - When the process was started
- `lastRestartTime`: Date | null - Last time the process was restarted
- `restartCount`: number - Number of restarts since initial start

**ProcessStatus Enum**:
- `STARTING` - Process is initializing
- `READY` - Process is running and accepting connections
- `RESTARTING` - Process is being restarted (file change detected)
- `STOPPING` - Graceful shutdown in progress
- `STOPPED` - Process has terminated
- `FAILED` - Process failed to start or crashed

**Relationships**:
- Managed by OrchestratorState
- Contains reference to child Node.js process

**Validation Rules**:
- `port` must be in valid range (3060 for frontend, 3401-3410 for backend)
- `status` transitions must follow valid state machine:
  - `STARTING` → `READY` | `FAILED`
  - `READY` → `RESTARTING` | `STOPPING` | `FAILED`
  - `RESTARTING` → `READY` | `FAILED`
  - `STOPPING` → `STOPPED`
  - `FAILED` → `STARTING` (manual restart only)

---

### 2. OrchestratorState

Represents the global state of the development environment orchestrator.

**Properties**:
- `processes`: Map<string, ProcessState> - Registry of managed processes (keyed by name)
- `isShuttingDown`: boolean - Flag indicating graceful shutdown in progress
- `shutdownTimeoutMs`: number - Maximum time to wait for graceful shutdown (default: 5000ms)
- `startTime`: Date - When the orchestrator was initialized
- `healthCheckIntervalMs`: number - How often to check process health (default: 30000ms)

**Relationships**:
- Owns multiple ProcessState instances
- Coordinates signal handling across all processes

**Validation Rules**:
- Must have at least 2 processes (frontend and backend)
- `shutdownTimeoutMs` must be between 1000ms and 30000ms
- `healthCheckIntervalMs` must be between 10000ms and 300000ms

---

### 3. PortConfiguration

Represents port assignment and availability tracking.

**Properties**:
- `frontendPort`: number - Fixed port for Next.js frontend (3060)
- `backendPortRange`: [number, number] - Tuple representing backend port range [3401, 3410]
- `assignedBackendPort`: number | null - Currently assigned backend port
- `blockedPorts`: Set<number> - Ports known to be unavailable
- `lastPortScanTime`: Date | null - When ports were last checked

**Relationships**:
- Referenced by ProcessState for port assignment
- Used by port detection utility

**Validation Rules**:
- `frontendPort` must be exactly 3060 (project requirement)
- `backendPortRange[0]` must equal 3401
- `backendPortRange[1]` must equal 3410
- `assignedBackendPort` must be within `backendPortRange` or null
- `blockedPorts` cannot contain `frontendPort`

---

### 4. SignalEvent

Represents a system signal that triggers shutdown behavior.

**Properties**:
- `signal`: string - Signal name ("SIGINT", "SIGTERM", "SIGHUP")
- `timestamp`: Date - When signal was received
- `source`: string - Which process received the signal ("parent" or process name)
- `handled`: boolean - Whether signal has been processed

**Relationships**:
- Triggers state transitions in ProcessState
- Captured by OrchestratorState

**Validation Rules**:
- `signal` must be one of: "SIGINT", "SIGTERM", "SIGHUP"
- `handled` can only transition from false to true

---

## Configuration Entities

### 5. DevServerConfiguration

Environment and runtime configuration for the development server.

**Properties**:
- `frontendCommand`: string - Command to start frontend (default: "next dev --port 3060")
- `backendCommand`: string - Command to start backend (default: "node scripts/start-backend.js")
- `enableTypeChecking`: boolean - Whether to run tsc --watch in parallel (default: false)
- `logLevel`: LogLevel - Verbosity of output (default: "INFO")
- `enableColorOutput`: boolean - Whether to use colored log prefixes (default: true)
- `killOthersOnFail`: boolean - Whether to stop all processes if one fails (default: true)

**LogLevel Enum**:
- `DEBUG` - All messages including debug info
- `INFO` - Standard operational messages
- `WARN` - Warning messages only
- `ERROR` - Error messages only

**Validation Rules**:
- `frontendCommand` must reference Next.js dev server
- `backendCommand` must be executable
- `logLevel` must be valid enum value

---

## State Machine Diagrams

### Process Lifecycle

```
                    ┌──────────┐
                    │ STARTING │
                    └────┬─────┘
                         │
              ┌──────────┴──────────┐
              │                     │
              ▼                     ▼
         ┌────────┐            ┌────────┐
         │ READY  │            │ FAILED │
         └───┬────┘            └────────┘
             │                      ▲
    ┌────────┼────────┐            │
    │        │        │            │
    ▼        ▼        ▼            │
┌──────┐ ┌─────────┐ ┌─────────┐  │
│STOP  │ │RESTART  │ │ FAILED  │──┘
│PING  │ │  ING    │ │         │
└──┬───┘ └────┬────┘ └─────────┘
   │          │
   ▼          ▼
┌────────┐ ┌────────┐
│STOPPED │ │ READY  │
└────────┘ └────────┘
```

### Shutdown Flow

```
User presses Ctrl+C
        │
        ▼
┌──────────────┐
│   SIGINT     │
│   Received   │
└───────┬──────┘
        │
        ▼
┌──────────────────┐
│ Set isShutting   │
│ Down = true      │
└────────┬─────────┘
         │
    ┌────┴─────────────────────┬─────────────────┐
    ▼                          ▼                 ▼
┌─────────┐             ┌─────────┐      ┌─────────┐
│Frontend │             │Backend  │      │TypeCheck│
│STOPPING │             │STOPPING │      │STOPPING │
└────┬────┘             └────┬────┘      └────┬────┘
     │                       │                │
     │ Wait up to 5s         │                │
     │                       │                │
     ▼                       ▼                ▼
┌─────────┐             ┌─────────┐      ┌─────────┐
│Frontend │             │Backend  │      │TypeCheck│
│STOPPED  │             │STOPPED  │      │STOPPED  │
└────┬────┘             └────┬────┘      └────┬────┘
     │                       │                │
     └───────────┬───────────┴────────────────┘
                 │
                 ▼
          ┌────────────┐
          │ Exit Clean │
          │ (code 0)   │
          └────────────┘
```

---

## Notes

- **No Persistent Storage**: All state is in-memory and lost when processes stop
- **Configuration**: Stored in package.json scripts and environment variables
- **Port Assignment**: Ephemeral, determined at runtime based on availability
- **Process Management**: Handled by Node.js child_process module and concurrently
- **State Inspection**: Available via process logs, no database or API endpoints

---

**Data Model Status**: ✅ Complete
**Next**: API Contracts (contracts/) and Developer Quickstart (quickstart.md)
