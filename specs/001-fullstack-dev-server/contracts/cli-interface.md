# CLI Interface Contract: Fullstack Development Server

**Feature**: [spec.md](../spec.md) | [plan.md](../plan.md)

## Overview

This document defines the command-line interface contract for the fullstack development server. All interactions happen through npm scripts and process signals.

---

## Commands

### Primary Command

#### `npm run dev:fullstack`

Starts both frontend (Next.js) and backend (Express) development servers with a single command.

**Usage**:
```bash
npm run dev:fullstack
```

**Environment Variables** (optional):
- `BACKEND_PORT_RANGE_START` - First port to try for backend (default: 3401)
- `BACKEND_PORT_RANGE_END` - Last port to try for backend (default: 3410)
- `FRONTEND_PORT` - Port for Next.js frontend (default: 3060, **should not be changed**)
- `LOG_LEVEL` - Logging verbosity: DEBUG | INFO | WARN | ERROR (default: INFO)
- `ENABLE_TYPE_CHECKING` - Run tsc --watch in parallel: true | false (default: false)

**Exit Codes**:
- `0` - Clean shutdown (user pressed Ctrl+C or normal termination)
- `1` - One or more services failed to start or crashed
- `2` - Configuration error (invalid environment variables, missing dependencies)
- `130` - Terminated by SIGINT (Ctrl+C) [Unix convention]

**Expected Output**:
```
[NEXT] ▲ Next.js 14.0.0
[NEXT] - Local:        http://localhost:3060
[API]  🔍 Found available port: 3401
[API]  🚀 Backend listening on http://localhost:3401
[TYPES] Starting compilation in watch mode... (if ENABLE_TYPE_CHECKING=true)
```

**Error Output** (stderr):
```
[API]  ❌ Failed to start: EADDRINUSE - All ports in range 3401-3410 are in use
[NEXT] ❌ Failed to bind port 3060: Address already in use
```

---

### Supporting Commands

#### `npm run dev:frontend`

Starts only the Next.js frontend development server.

**Usage**:
```bash
npm run dev:frontend
```

**Port**: 3060 (fixed)

**Exit Codes**: Same as Next.js dev server

---

#### `npm run dev:backend`

Starts only the Express backend development server with automatic port detection.

**Usage**:
```bash
npm run dev:backend
```

**Port**: Auto-detected from range 3401-3410

**Exit Codes**:
- `0` - Clean shutdown
- `1` - Failed to start (all ports in range are in use, or other error)

**Expected Output**:
```
🔍 Found available port: 3401
🚀 Backend listening on http://localhost:3401
```

---

#### `npm run type-check`

Runs TypeScript type checking once (for CI/CD).

**Usage**:
```bash
npm run type-check
```

**Exit Codes**:
- `0` - No type errors
- `1` - Type errors found

---

#### `npm run type-check:watch`

Runs TypeScript type checking in watch mode (for development).

**Usage**:
```bash
npm run type-check:watch
```

**Port**: N/A (no network service)

**Exit Codes**: Same as tsc

---

## Signal Handling

### SIGINT (Ctrl+C)

Triggers graceful shutdown of all processes.

**Behavior**:
1. Stop accepting new requests
2. Wait for in-flight requests to complete (up to 5 seconds)
3. Close all child processes
4. Exit with code 0

**Expected Output**:
```
^C
[API]  📦 Received SIGINT, shutting down backend...
[API]  📦 Backend received SIGINT, closing connections...
[API]  ✅ Backend closed cleanly
[NEXT] ▲ Gracefully shutting down...
[NEXT] ▲ Shutdown complete
```

---

### SIGTERM (Kill Command)

Triggers graceful shutdown (same behavior as SIGINT).

**Behavior**: Identical to SIGINT

**Platforms**: macOS, Linux (Windows uses SIGINT only)

---

### SIGHUP (Terminal Closed)

Triggers graceful shutdown (Unix only).

**Behavior**: Identical to SIGINT

**Platforms**: macOS, Linux only

---

## Process Architecture

```
┌─────────────────────────────────────────┐
│     npm run dev:fullstack               │
│                                         │
│  ┌─────────────────────────────────┐   │
│  │      concurrently               │   │
│  │                                 │   │
│  │  ┌──────────────┐               │   │
│  │  │   Frontend   │               │   │
│  │  │   Process    │               │   │
│  │  │  (Next.js)   │               │   │
│  │  │  Port: 3060  │               │   │
│  │  └──────────────┘               │   │
│  │                                 │   │
│  │  ┌──────────────┐               │   │
│  │  │   Backend    │               │   │
│  │  │   Process    │               │   │
│  │  │ (Express +   │               │   │
│  │  │  tsx watch)  │               │   │
│  │  │ Port: 3401-  │               │   │
│  │  │      3410    │               │   │
│  │  └──────────────┘               │   │
│  │                                 │   │
│  │  ┌──────────────┐               │   │
│  │  │ Type Check   │ (optional)    │   │
│  │  │  (tsc watch) │               │   │
│  │  └──────────────┘               │   │
│  └─────────────────────────────────┘   │
└─────────────────────────────────────────┘
```

---

## Log Output Format

### Standard Format

All log output follows this format:

```
[PREFIX] Message
```

**Prefixes**:
- `[NEXT]` - Frontend (Next.js) messages (blue color)
- `[API]` - Backend (Express) messages (green color)
- `[TYPES]` - Type checking messages (yellow color)

### Message Types

**Info Messages**:
```
[API]  🔍 Found available port: 3401
[API]  🚀 Backend listening on http://localhost:3401
[NEXT] ▲ Next.js 14.0.0
```

**Warning Messages**:
```
[API]  ⚠️  Port 3401 is in use, trying 3402...
[TYPES] ⚠️  Type checking taking longer than usual
```

**Error Messages**:
```
[API]  ❌ Failed to start: EADDRINUSE
[NEXT] ❌ Compilation error in src/app/page.tsx
```

**Shutdown Messages**:
```
[API]  📦 Received SIGINT, shutting down backend...
[API]  ✅ Backend stopped
[NEXT] ▲ Gracefully shutting down...
```

---

## Configuration Files

### package.json

Required scripts section:

```json
{
  "scripts": {
    "dev:fullstack": "concurrently --kill-others --names \"NEXT,API\" --prefix-colors \"blue,green\" \"npm:dev:frontend\" \"npm:dev:backend\"",
    "dev:frontend": "next dev --port 3060",
    "dev:backend": "node scripts/start-backend.js",
    "type-check": "tsc --noEmit",
    "type-check:watch": "tsc --noEmit --watch --preserveWatchOutput"
  }
}
```

### .env.local

Optional environment variable overrides:

```bash
# Backend port range (defaults: 3401-3410)
BACKEND_PORT_RANGE_START=3401
BACKEND_PORT_RANGE_END=3410

# Frontend port (default: 3060, should not be changed)
FRONTEND_PORT=3060

# Log verbosity (default: INFO)
LOG_LEVEL=DEBUG

# Enable parallel type checking (default: false)
ENABLE_TYPE_CHECKING=true
```

---

## Health Check Endpoints

### Backend Health

**Endpoint**: `GET /health`

**Response**:
```json
{
  "status": "ok",
  "port": 3401,
  "uptime": 12345,
  "timestamp": "2025-10-15T10:30:00.000Z"
}
```

**Status Codes**:
- `200` - Service is healthy
- `503` - Service is starting or shutting down

---

### Frontend Health

**Endpoint**: `GET /` (Next.js root)

**Response**: HTML page

**Status Codes**:
- `200` - Service is healthy
- `500` - Compilation error or service issue

---

## Testing the Interface

### Manual Testing

```bash
# Test full stack startup
npm run dev:fullstack

# Expected output:
# [NEXT] ▲ Next.js 14.0.0
# [NEXT] - Local:        http://localhost:3060
# [API]  🔍 Found available port: 3401
# [API]  🚀 Backend listening on http://localhost:3401

# Test backend health (in another terminal)
curl http://localhost:3401/health
# Expected: {"status":"ok","port":3401,...}

# Test graceful shutdown
# Press Ctrl+C in the dev:fullstack terminal
# Expected: Clean shutdown messages, exit code 0
```

### Automated Testing

```bash
# E2E test for fullstack startup
npm run test:e2e tests/e2e/fullstack-dev.spec.ts

# Unit test for port detection
npm test tests/unit/find-port.test.js
```

---

## Error Scenarios

### Port Conflict (Backend)

**Cause**: All ports in range 3401-3410 are in use

**Output**:
```
[API]  ❌ Failed to start: All ports in range 3401-3410 are in use
[API]  💡 Try stopping other services or expanding the port range
```

**Exit Code**: 1

**Solution**: Stop conflicting services or change `BACKEND_PORT_RANGE_START/END`

---

### Port Conflict (Frontend)

**Cause**: Port 3060 is already in use

**Output**:
```
[NEXT] ❌ Failed to bind port 3060: Address already in use
[NEXT] 💡 Stop the service using port 3060 or change FRONTEND_PORT
```

**Exit Code**: 1

**Solution**: Stop conflicting service (check with `lsof -i :3060` on macOS/Linux)

---

### Missing Dependencies

**Cause**: Required npm packages not installed

**Output**:
```
[API]  ❌ Cannot find module 'express'
[API]  💡 Run 'npm install' to install dependencies
```

**Exit Code**: 1

**Solution**: Run `npm install`

---

### TypeScript Compilation Error

**Cause**: Type errors in source code

**Output** (if ENABLE_TYPE_CHECKING=true):
```
[TYPES] ❌ src/server.ts(42,10): error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'
```

**Exit Code**: 0 (dev server continues running, type check fails separately)

**Solution**: Fix type errors in code

---

**Contract Status**: ✅ Complete
**Version**: 1.0.0
**Last Updated**: 2025-10-15
