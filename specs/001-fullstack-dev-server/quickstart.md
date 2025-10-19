# Quick Start Guide: Fullstack Development Server

**Feature**: [spec.md](./spec.md) | [plan.md](./plan.md) | [research.md](./research.md)

---

## Prerequisites

Before you begin, ensure you have:

- **Node.js 20.0.0+** installed (`node --version` to check)
- **npm 9.0.0+** installed (`npm --version` to check)
- **Git** installed (for cloning the repository)
- **Port 3060 available** (required for frontend)
- **At least one port in range 3401-3410 available** (required for backend)

---

## Installation

### 1. Clone and Install Dependencies

```bash
# Clone the repository (if not already done)
git clone https://github.com/jejernig/bloomly.git
cd bloomly

# Checkout the feature branch
git checkout 001-fullstack-dev-server

# Install all dependencies
npm install
```

**New Dependencies Added**:
- `concurrently` - Process orchestration
- `get-port` - Port detection
- `tsx` - Fast TypeScript execution
- `express` - Backend web framework (if not already installed)
- `@types/express` - TypeScript types for Express

---

### 2. Verify Installation

```bash
# Check that new scripts are available
npm run --silent | grep dev:fullstack

# Expected output:
#   dev:fullstack
#   dev:frontend
#   dev:backend
```

---

## Basic Usage

### Start Full Stack Development Environment

```bash
npm run dev:fullstack
```

**What happens**:
1. ✅ Backend finds first available port in range 3401-3410
2. ✅ Frontend starts on port 3060
3. ✅ Both services start in parallel
4. ✅ Auto-restart enabled for both (hot reload)
5. ✅ Logs are prefixed and color-coded

**Expected Output**:
```
[API]  🔍 Found available port: 3401
[API]  🚀 Backend listening on http://localhost:3401
[NEXT] ▲ Next.js 14.0.0
[NEXT] - Local:        http://localhost:3060
[NEXT] ✓ Ready in 2.5s
```

**Access Your Application**:
- **Frontend**: http://localhost:3060
- **Backend API**: http://localhost:3401
- **Backend Health Check**: http://localhost:3401/health

---

### Stop the Development Environment

**Press `Ctrl+C`** in the terminal where `npm run dev:fullstack` is running.

**What happens**:
1. ✅ Both processes receive SIGINT signal
2. ✅ Each process closes connections gracefully
3. ✅ Processes terminate cleanly (no orphans)
4. ✅ Exit code 0 (success)

**Expected Output**:
```
^C
[API]  📦 Received SIGINT, shutting down backend...
[API]  ✅ Backend stopped
[NEXT] ▲ Gracefully shutting down...
[NEXT] ✓ Shutdown complete
```

---

## Common Workflows

### Workflow 1: Full Stack Development

**Use Case**: Working on features that span frontend and backend

```bash
# Terminal 1: Start full stack
npm run dev:fullstack

# Work on your code...
# - Edit React components → Frontend auto-reloads
# - Edit backend routes → Backend auto-restarts

# When done, press Ctrl+C
```

---

### Workflow 2: Frontend-Only Development

**Use Case**: Working on UI components that don't need backend

```bash
# Terminal 1: Start frontend only
npm run dev:frontend

# Access at http://localhost:3060
```

---

### Workflow 3: Backend-Only Development

**Use Case**: Working on API endpoints without frontend

```bash
# Terminal 1: Start backend only
npm run dev:backend

# Access at http://localhost:3401
# Test with: curl http://localhost:3401/health
```

---

### Workflow 4: Full Stack + Type Checking

**Use Case**: Development with continuous type checking feedback

```bash
# Option A: Enable in environment variable
ENABLE_TYPE_CHECKING=true npm run dev:fullstack

# Option B: Run type checker in separate terminal
# Terminal 1: Full stack
npm run dev:fullstack

# Terminal 2: Type checking
npm run type-check:watch
```

---

## Testing Your Setup

### 1. Test Backend Health

```bash
# In a separate terminal (while dev:fullstack is running)
curl http://localhost:3401/health
```

**Expected Response**:
```json
{
  "status": "ok",
  "port": 3401,
  "uptime": 12345,
  "timestamp": "2025-10-15T10:30:00.000Z"
}
```

---

### 2. Test Frontend

```bash
# Open in browser
open http://localhost:3060

# Or use curl
curl http://localhost:3060
```

**Expected**: HTML page loads successfully

---

### 3. Test Hot Reload (Frontend)

```bash
# 1. Start full stack
npm run dev:fullstack

# 2. Edit a React component (e.g., src/app/page.tsx)
# 3. Save the file
# 4. Check browser - page should auto-reload within 2 seconds
```

---

### 4. Test Auto-Restart (Backend)

```bash
# 1. Start full stack
npm run dev:fullstack

# 2. Edit backend file (e.g., src/server.ts)
# 3. Save the file
# 4. Check terminal - backend should restart within 5 seconds

# Expected output:
# [API]  📦 File changed: src/server.ts
# [API]  🔄 Restarting...
# [API]  🚀 Backend listening on http://localhost:3401
```

---

### 5. Test Port Conflict Handling

```bash
# Terminal 1: Block port 3401
node -e "require('http').createServer().listen(3401, () => console.log('Blocking 3401'))"

# Terminal 2: Start backend (should use 3402)
npm run dev:backend

# Expected output:
# [API]  🔍 Found available port: 3402
# [API]  🚀 Backend listening on http://localhost:3402
```

---

## Configuration

### Environment Variables

Create or edit `.env.local` in the project root:

```bash
# Backend port range (default: 3401-3410)
BACKEND_PORT_RANGE_START=3401
BACKEND_PORT_RANGE_END=3410

# Frontend port (default: 3060)
# WARNING: Changing this may break existing configuration
FRONTEND_PORT=3060

# Log verbosity (default: INFO)
# Options: DEBUG, INFO, WARN, ERROR
LOG_LEVEL=DEBUG

# Enable parallel type checking (default: false)
ENABLE_TYPE_CHECKING=false
```

---

### Custom Port Range

If you need a different backend port range:

```bash
# Option 1: Temporary (current session only)
BACKEND_PORT_RANGE_START=4000 BACKEND_PORT_RANGE_END=4010 npm run dev:fullstack

# Option 2: Permanent (edit .env.local)
echo "BACKEND_PORT_RANGE_START=4000" >> .env.local
echo "BACKEND_PORT_RANGE_END=4010" >> .env.local
npm run dev:fullstack
```

---

## Troubleshooting

### Problem: "Port 3060 already in use"

**Symptoms**:
```
[NEXT] ❌ Failed to bind port 3060: Address already in use
```

**Solution**:
```bash
# Find what's using port 3060
lsof -i :3060   # macOS/Linux
netstat -ano | findstr :3060   # Windows

# Kill the process
kill -9 <PID>   # macOS/Linux
taskkill /PID <PID> /F   # Windows

# Or change frontend port (not recommended)
FRONTEND_PORT=3070 npm run dev:fullstack
```

---

### Problem: "All backend ports in use"

**Symptoms**:
```
[API]  ❌ Failed to start: All ports in range 3401-3410 are in use
```

**Solution**:
```bash
# Option 1: Kill processes using those ports
npx kill-port 3401-3410

# Option 2: Expand the port range
BACKEND_PORT_RANGE_START=3401 BACKEND_PORT_RANGE_END=3420 npm run dev:fullstack
```

---

### Problem: "Backend won't restart on file changes"

**Symptoms**: Edit `src/server.ts` but backend doesn't restart

**Possible Causes & Solutions**:

1. **File is in node_modules**
   ```bash
   # tsx ignores node_modules by default - this is expected
   # Move your code out of node_modules
   ```

2. **tsx version is outdated**
   ```bash
   # Check tsx version
   npx tsx --version

   # Update to 4.19.2 or later
   npm install --save-dev tsx@latest
   ```

3. **File watching broken** (macOS specific)
   ```bash
   # Check if file watching is enabled
   sysctl fs.inotify.max_user_watches

   # Increase limit (Linux)
   echo fs.inotify.max_user_watches=524288 | sudo tee -a /etc/sysctl.conf && sudo sysctl -p
   ```

---

### Problem: "Type errors not showing"

**Symptoms**: Type errors exist but no output in terminal

**Solution**:
```bash
# tsx doesn't type-check by default (for speed)
# Enable separate type checking

# Option 1: Run in separate terminal
npm run type-check:watch

# Option 2: Enable in full stack command
ENABLE_TYPE_CHECKING=true npm run dev:fullstack
```

---

### Problem: "Processes don't stop cleanly"

**Symptoms**: Press Ctrl+C but processes remain running

**Solution**:
```bash
# Check for orphaned processes
ps aux | grep node

# Force kill all Node processes (CAUTION: kills ALL Node processes)
pkill -9 node   # macOS/Linux
taskkill /IM node.exe /F   # Windows

# Better: Find and kill specific process
lsof -ti:3401 | xargs kill -9   # macOS/Linux
```

---

### Problem: "Dependencies missing"

**Symptoms**:
```
[API]  ❌ Cannot find module 'express'
```

**Solution**:
```bash
# Reinstall all dependencies
npm install

# If still failing, clear cache
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

---

## Next Steps

Once your development environment is running:

1. **Explore the codebase**:
   - Frontend: `src/app/` (Next.js App Router)
   - Backend: `server/src/` (Express API)
   - Scripts: `scripts/` (Development tooling)

2. **Review the contracts**:
   - [CLI Interface](./contracts/cli-interface.md) - Command-line interface specification
   - [Data Model](./data-model.md) - Runtime state management

3. **Check the architecture**:
   - [Implementation Plan](./plan.md) - Technical design decisions
   - [Research](./research.md) - Technology choices and rationale

4. **Run tests**:
   ```bash
   # Unit tests
   npm test

   # E2E tests
   npm run test:e2e

   # Full stack E2E tests
   npm run test:e2e tests/e2e/fullstack-dev.spec.ts
   ```

---

## Getting Help

If you encounter issues not covered in this guide:

1. **Check the logs**: Look for error messages with ❌ prefix
2. **Review the troubleshooting section** above
3. **Check the implementation plan**: [plan.md](./plan.md)
4. **Review research decisions**: [research.md](./research.md)
5. **Open an issue**: Include full error output and environment details

---

**Quick Start Status**: ✅ Complete
**Last Updated**: 2025-10-15
**Version**: 1.0.0
