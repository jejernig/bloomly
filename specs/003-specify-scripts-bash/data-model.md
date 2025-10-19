# Data Model: Testing & QA System

**Branch**: `003-specify-scripts-bash` | **Date**: January 2025

## Overview

This data model defines the entities, relationships, and state management for the comprehensive testing and quality assurance system. The model integrates with existing Bloomly.io database schema while adding test-specific tracking and reporting entities.

## Core Entities

### Test Execution

#### TestRun
Represents a single execution of the test suite.

**Fields**:
- `id` (UUID): Primary key
- `run_id` (string): Unique identifier for CI/CD correlation (e.g., GitHub Actions run ID)
- `branch` (string): Git branch name
- `commit_sha` (string): Git commit hash
- `environment` (enum): `development`, `staging`, `production`
- `test_type` (enum): `unit`, `e2e`, `integration`, `full_suite`
- `started_at` (timestamp): Test run start time
- `completed_at` (timestamp): Test run completion time
- `status` (enum): `running`, `passed`, `failed`, `cancelled`
- `total_tests` (integer): Total number of tests executed
- `passed_tests` (integer): Number of passed tests
- `failed_tests` (integer): Number of failed tests
- `skipped_tests` (integer): Number of skipped tests
- `duration_ms` (integer): Total execution duration in milliseconds
- `triggered_by` (string): User or system that triggered the run
- `metadata` (JSONB): Additional run context (CI environment vars, configuration)

**Relationships**:
- Has many `TestResult` records
- Has many `TestMetrics` records

**Validation**:
- `commit_sha` must be 40-character hexadecimal
- `started_at` < `completed_at`
- `total_tests` = `passed_tests` + `failed_tests` + `skipped_tests`

**State Transitions**:
```
[Created] → running → {passed, failed, cancelled}
```

#### TestResult
Represents the outcome of a single test case within a TestRun.

**Fields**:
- `id` (UUID): Primary key
- `test_run_id` (UUID): Foreign key to TestRun
- `test_file` (string): File path of test (e.g., `tests/e2e/auth.spec.ts`)
- `test_name` (string): Full test name with describe blocks
- `test_category` (string): Category tag (`@smoke`, `@critical`, `@a11y`, etc.)
- `status` (enum): `passed`, `failed`, `skipped`, `flaky`
- `duration_ms` (integer): Test execution duration
- `error_message` (text): Error message if failed
- `error_stack` (text): Stack trace if failed
- `retry_count` (integer): Number of retries attempted
- `screenshots` (string[]): Array of screenshot URLs
- `traces` (string[]): Array of Playwright trace URLs
- `browser` (string): Browser name (for E2E tests)
- `viewport` (string): Viewport size (for E2E tests)
- `created_at` (timestamp): Record creation time

**Relationships**:
- Belongs to `TestRun`

**Validation**:
- `retry_count` >= 0 and <= 3
- `screenshots` and `traces` are valid URLs or file paths
- `duration_ms` > 0

#### TestMetrics
Aggregated metrics for a specific test category or page.

**Fields**:
- `id` (UUID): Primary key
- `test_run_id` (UUID): Foreign key to TestRun
- `page` (string): Page name (e.g., `landing`, `auth/signin`, `editor`)
- `category` (enum): `green_path`, `edge_cases`, `navigation`, `rbac`, `ui_validation`, `backend_integration`, `performance`, `security`, `data_validation`
- `total_tests` (integer): Tests in this category
- `passed_tests` (integer): Passed tests
- `failed_tests` (integer): Failed tests
- `coverage_percentage` (decimal): Code coverage for this category
- `avg_duration_ms` (integer): Average test duration
- `p95_duration_ms` (integer): 95th percentile duration
- `created_at` (timestamp): Record creation time

**Relationships**:
- Belongs to `TestRun`

**Validation**:
- `coverage_percentage` >= 0 and <= 100
- `avg_duration_ms` <= `p95_duration_ms`

### Performance Monitoring

#### PerformanceMetric
Tracks Core Web Vitals and performance metrics from tests.

**Fields**:
- `id` (UUID): Primary key
- `test_result_id` (UUID): Foreign key to TestResult
- `page_url` (string): Full URL tested
- `metric_type` (enum): `lcp`, `fid`, `cls`, `ttfb`, `inp`, `page_load`, `canvas_load`, `api_response`
- `value` (decimal): Metric value
- `unit` (string): Unit of measurement (`ms`, `score`, `bytes`)
- `threshold` (decimal): Target threshold from spec
- `passed` (boolean): Whether metric met threshold
- `device_type` (enum): `desktop`, `mobile`, `tablet`
- `connection_type` (enum): `fast_3g`, `slow_3g`, `4g`, `wifi`
- `recorded_at` (timestamp): Measurement timestamp

**Relationships**:
- Belongs to `TestResult`

**Validation**:
- `value` >= 0
- `threshold` >= 0
- For `cls`, `value` should be < 1.0 (cumulative score)

**Known Thresholds** (from spec):
- LCP: < 2500ms
- FID: < 100ms
- CLS: < 0.1
- Page Load (desktop): < 2000ms
- Page Load (mobile): < 3000ms
- Canvas Load (mobile): < 2000ms
- API Response (p95): < 500ms

#### AccessibilityViolation
Tracks WCAG accessibility violations discovered during testing.

**Fields**:
- `id` (UUID): Primary key
- `test_result_id` (UUID): Foreign key to TestResult
- `page_url` (string): URL where violation found
- `violation_type` (enum): `color_contrast`, `missing_label`, `keyboard_nav`, `aria_invalid`, `heading_order`, `touch_target_size`, `other`
- `wcag_criterion` (string): WCAG criterion (e.g., `1.4.3`, `2.1.1`, `2.5.5`)
- `wcag_level` (enum): `A`, `AA`, `AAA`
- `severity` (enum): `critical`, `serious`, `moderate`, `minor`
- `element_selector` (string): CSS selector or accessibility tree path
- `description` (text): Human-readable violation description
- `help_url` (string): Link to remediation guidance
- `screenshot_url` (string): Screenshot showing violation
- `status` (enum): `open`, `fixed`, `wont_fix`, `false_positive`
- `created_at` (timestamp): Discovery timestamp
- `resolved_at` (timestamp): Resolution timestamp

**Relationships**:
- Belongs to `TestResult`

**Validation**:
- `wcag_level` must be `AA` or stricter (per spec requirement)
- `resolved_at` >= `created_at`

#### SecurityFinding
Tracks security vulnerabilities discovered during testing.

**Fields**:
- `id` (UUID): Primary key
- `test_result_id` (UUID): Foreign key to TestResult
- `finding_type` (enum): `xss`, `csrf`, `sql_injection`, `insecure_headers`, `session_vulnerability`, `rate_limit_bypass`, `privilege_escalation`, `other`
- `owasp_category` (enum): `A01_broken_access`, `A02_crypto_failures`, `A03_injection`, `A04_insecure_design`, `A05_security_misconfig`, `A06_vulnerable_components`, `A07_auth_failures`, `A08_integrity_failures`, `A09_logging_failures`, `A10_ssrf`
- `severity` (enum): `critical`, `high`, `medium`, `low`, `info`
- `page_url` (string): URL where finding discovered
- `description` (text): Detailed finding description
- `reproduction_steps` (text): Steps to reproduce
- `remediation` (text): Recommended fix
- `cvss_score` (decimal): CVSS v3.1 score (0-10)
- `status` (enum): `open`, `in_progress`, `fixed`, `accepted_risk`, `false_positive`
- `created_at` (timestamp): Discovery timestamp
- `resolved_at` (timestamp): Resolution timestamp

**Relationships**:
- Belongs to `TestResult`

**Validation**:
- `cvss_score` >= 0 and <= 10
- `critical` severity must have `cvss_score` >= 9.0
- `high` severity must have `cvss_score` >= 7.0

### Test Coverage

#### CodeCoverage
Tracks code coverage metrics per test run.

**Fields**:
- `id` (UUID): Primary key
- `test_run_id` (UUID): Foreign key to TestRun
- `file_path` (string): Source file path
- `lines_total` (integer): Total lines in file
- `lines_covered` (integer): Lines covered by tests
- `branches_total` (integer): Total conditional branches
- `branches_covered` (integer): Branches covered
- `functions_total` (integer): Total functions
- `functions_covered` (integer): Functions covered
- `coverage_percentage` (decimal): Overall coverage percentage
- `uncovered_lines` (integer[]): Array of line numbers not covered

**Relationships**:
- Belongs to `TestRun`

**Validation**:
- `lines_covered` <= `lines_total`
- `branches_covered` <= `branches_total`
- `functions_covered` <= `functions_total`
- `coverage_percentage` = (`lines_covered` + `branches_covered` + `functions_covered`) / (`lines_total` + `branches_total` + `functions_total`) * 100

## Integration with Existing Entities

### User Account (existing)
Tests require authenticated users with subscription tiers.

**Testing Extensions**:
- Test users should be clearly identified (email pattern: `test-*@example.com`)
- Test users should be automatically cleaned up after test runs
- Test users should not count toward quota limits

**New Relationships**:
- Can have many `TestRun` records (for tracking which user triggered tests)

### Project (existing)
Tests validate project CRUD operations and tier limits.

**Testing Extensions**:
- Test projects should be prefixed with `TEST-` for identification
- Test projects should be automatically cleaned up
- Test projects should not count toward tier limits

### Subscription (existing)
Tests validate tier-based access control.

**Testing Extensions**:
- Test subscriptions should be flagged as `is_test: true` in metadata
- Test subscriptions should not generate billing events

## State Management (Zustand)

### useTestRunStore
Client-side state for displaying test results dashboard (if built).

**State**:
```typescript
interface TestRunState {
  currentRun: TestRun | null
  runs: TestRun[]
  results: TestResult[]
  metrics: TestMetrics[]
  filters: {
    status: string[]
    category: string[]
    dateRange: [Date, Date]
  }
  loading: boolean
  error: string | null
}
```

**Actions**:
- `fetchTestRuns(filters)`: Load test runs with filters
- `fetchTestResults(runId)`: Load results for specific run
- `retryFailedTests(runId)`: Trigger retry of failed tests
- `exportResults(runId)`: Export results as JSON/CSV

## Database Schema (PostgreSQL via Supabase)

```sql
-- Test Runs
CREATE TABLE test_runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  run_id TEXT UNIQUE NOT NULL,
  branch TEXT NOT NULL,
  commit_sha TEXT NOT NULL CHECK (commit_sha ~ '^[a-f0-9]{40}$'),
  environment TEXT NOT NULL CHECK (environment IN ('development', 'staging', 'production')),
  test_type TEXT NOT NULL CHECK (test_type IN ('unit', 'e2e', 'integration', 'full_suite')),
  started_at TIMESTAMP NOT NULL,
  completed_at TIMESTAMP,
  status TEXT NOT NULL CHECK (status IN ('running', 'passed', 'failed', 'cancelled')),
  total_tests INTEGER NOT NULL DEFAULT 0,
  passed_tests INTEGER NOT NULL DEFAULT 0,
  failed_tests INTEGER NOT NULL DEFAULT 0,
  skipped_tests INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER,
  triggered_by TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW(),
  CONSTRAINT valid_test_counts CHECK (total_tests = passed_tests + failed_tests + skipped_tests),
  CONSTRAINT valid_timestamps CHECK (completed_at IS NULL OR completed_at >= started_at)
);

-- Test Results
CREATE TABLE test_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  test_run_id UUID NOT NULL REFERENCES test_runs(id) ON DELETE CASCADE,
  test_file TEXT NOT NULL,
  test_name TEXT NOT NULL,
  test_category TEXT,
  status TEXT NOT NULL CHECK (status IN ('passed', 'failed', 'skipped', 'flaky')),
  duration_ms INTEGER NOT NULL CHECK (duration_ms > 0),
  error_message TEXT,
  error_stack TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0 CHECK (retry_count >= 0 AND retry_count <= 3),
  screenshots TEXT[] DEFAULT '{}',
  traces TEXT[] DEFAULT '{}',
  browser TEXT,
  viewport TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Test Metrics
CREATE TABLE test_metrics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  test_run_id UUID NOT NULL REFERENCES test_runs(id) ON DELETE CASCADE,
  page TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('green_path', 'edge_cases', 'navigation', 'rbac', 'ui_validation', 'backend_integration', 'performance', 'security', 'data_validation')),
  total_tests INTEGER NOT NULL DEFAULT 0,
  passed_tests INTEGER NOT NULL DEFAULT 0,
  failed_tests INTEGER NOT NULL DEFAULT 0,
  coverage_percentage DECIMAL(5,2) CHECK (coverage_percentage >= 0 AND coverage_percentage <= 100),
  avg_duration_ms INTEGER,
  p95_duration_ms INTEGER,
  created_at TIMESTAMP DEFAULT NOW(),
  CONSTRAINT valid_duration_percentiles CHECK (p95_duration_ms IS NULL OR avg_duration_ms IS NULL OR avg_duration_ms <= p95_duration_ms)
);

-- Performance Metrics
CREATE TABLE performance_metrics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  test_result_id UUID NOT NULL REFERENCES test_results(id) ON DELETE CASCADE,
  page_url TEXT NOT NULL,
  metric_type TEXT NOT NULL CHECK (metric_type IN ('lcp', 'fid', 'cls', 'ttfb', 'inp', 'page_load', 'canvas_load', 'api_response')),
  value DECIMAL(10,2) NOT NULL CHECK (value >= 0),
  unit TEXT NOT NULL,
  threshold DECIMAL(10,2) CHECK (threshold >= 0),
  passed BOOLEAN NOT NULL,
  device_type TEXT NOT NULL CHECK (device_type IN ('desktop', 'mobile', 'tablet')),
  connection_type TEXT CHECK (connection_type IN ('fast_3g', 'slow_3g', '4g', 'wifi')),
  recorded_at TIMESTAMP NOT NULL
);

-- Accessibility Violations
CREATE TABLE accessibility_violations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  test_result_id UUID NOT NULL REFERENCES test_results(id) ON DELETE CASCADE,
  page_url TEXT NOT NULL,
  violation_type TEXT NOT NULL,
  wcag_criterion TEXT NOT NULL,
  wcag_level TEXT NOT NULL CHECK (wcag_level IN ('A', 'AA', 'AAA')),
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'serious', 'moderate', 'minor')),
  element_selector TEXT,
  description TEXT NOT NULL,
  help_url TEXT,
  screenshot_url TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'fixed', 'wont_fix', 'false_positive')),
  created_at TIMESTAMP DEFAULT NOW(),
  resolved_at TIMESTAMP,
  CONSTRAINT valid_resolution CHECK (resolved_at IS NULL OR resolved_at >= created_at)
);

-- Security Findings
CREATE TABLE security_findings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  test_result_id UUID NOT NULL REFERENCES test_results(id) ON DELETE CASCADE,
  finding_type TEXT NOT NULL,
  owasp_category TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low', 'info')),
  page_url TEXT NOT NULL,
  description TEXT NOT NULL,
  reproduction_steps TEXT,
  remediation TEXT,
  cvss_score DECIMAL(3,1) CHECK (cvss_score >= 0 AND cvss_score <= 10),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'fixed', 'accepted_risk', 'false_positive')),
  created_at TIMESTAMP DEFAULT NOW(),
  resolved_at TIMESTAMP,
  CONSTRAINT valid_resolution CHECK (resolved_at IS NULL OR resolved_at >= created_at)
);

-- Code Coverage
CREATE TABLE code_coverage (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  test_run_id UUID NOT NULL REFERENCES test_runs(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  lines_total INTEGER NOT NULL CHECK (lines_total >= 0),
  lines_covered INTEGER NOT NULL CHECK (lines_covered >= 0 AND lines_covered <= lines_total),
  branches_total INTEGER NOT NULL CHECK (branches_total >= 0),
  branches_covered INTEGER NOT NULL CHECK (branches_covered >= 0 AND branches_covered <= branches_total),
  functions_total INTEGER NOT NULL CHECK (functions_total >= 0),
  functions_covered INTEGER NOT NULL CHECK (functions_covered >= 0 AND functions_covered <= functions_total),
  coverage_percentage DECIMAL(5,2) CHECK (coverage_percentage >= 0 AND coverage_percentage <= 100),
  uncovered_lines INTEGER[] DEFAULT '{}'
);

-- Indexes for performance
CREATE INDEX idx_test_runs_status ON test_runs(status);
CREATE INDEX idx_test_runs_branch ON test_runs(branch);
CREATE INDEX idx_test_runs_started_at ON test_runs(started_at DESC);
CREATE INDEX idx_test_results_run_id ON test_results(test_run_id);
CREATE INDEX idx_test_results_status ON test_results(status);
CREATE INDEX idx_test_results_category ON test_results(test_category);
CREATE INDEX idx_test_metrics_run_id ON test_metrics(test_run_id);
CREATE INDEX idx_test_metrics_page ON test_metrics(page);
CREATE INDEX idx_performance_metrics_result_id ON performance_metrics(test_result_id);
CREATE INDEX idx_accessibility_violations_result_id ON accessibility_violations(test_result_id);
CREATE INDEX idx_accessibility_violations_status ON accessibility_violations(status);
CREATE INDEX idx_security_findings_result_id ON security_findings(test_result_id);
CREATE INDEX idx_security_findings_severity ON security_findings(severity);
CREATE INDEX idx_code_coverage_run_id ON code_coverage(test_run_id);

-- Row Level Security (RLS)
ALTER TABLE test_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE performance_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE accessibility_violations ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_findings ENABLE ROW LEVEL SECURITY;
ALTER TABLE code_coverage ENABLE ROW LEVEL SECURITY;

-- Allow read access for authenticated users (admin/developer role)
CREATE POLICY test_data_read_policy ON test_runs FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY test_data_read_policy ON test_results FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY test_data_read_policy ON test_metrics FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY test_data_read_policy ON performance_metrics FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY test_data_read_policy ON accessibility_violations FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY test_data_read_policy ON security_findings FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY test_data_read_policy ON code_coverage FOR SELECT USING (auth.role() = 'authenticated');

-- Allow write access for service role (CI/CD pipelines)
CREATE POLICY test_data_write_policy ON test_runs FOR INSERT USING (auth.role() = 'service_role');
CREATE POLICY test_data_write_policy ON test_results FOR INSERT USING (auth.role() = 'service_role');
CREATE POLICY test_data_write_policy ON test_metrics FOR INSERT USING (auth.role() = 'service_role');
CREATE POLICY test_data_write_policy ON performance_metrics FOR INSERT USING (auth.role() = 'service_role');
CREATE POLICY test_data_write_policy ON accessibility_violations FOR INSERT USING (auth.role() = 'service_role');
CREATE POLICY test_data_write_policy ON security_findings FOR INSERT USING (auth.role() = 'service_role');
CREATE POLICY test_data_write_policy ON code_coverage FOR INSERT USING (auth.role() = 'service_role');
```

## API Response Types

```typescript
// GET /api/test-runs
interface TestRunResponse {
  data: TestRun[]
  pagination: {
    page: number
    pageSize: number
    totalCount: number
    totalPages: number
  }
}

// GET /api/test-runs/:id
interface TestRunDetailResponse {
  data: TestRun & {
    results: TestResult[]
    metrics: TestMetrics[]
    coverage: CodeCoverage[]
  }
}

// GET /api/test-runs/:id/performance
interface PerformanceMetricsResponse {
  data: PerformanceMetric[]
  summary: {
    avgLCP: number
    avgFID: number
    avgCLS: number
    passRate: number
  }
}

// GET /api/test-runs/:id/accessibility
interface AccessibilityViolationsResponse {
  data: AccessibilityViolation[]
  summary: {
    totalViolations: number
    criticalCount: number
    seriousCount: number
    moderateCount: number
    minorCount: number
  }
}

// GET /api/test-runs/:id/security
interface SecurityFindingsResponse {
  data: SecurityFinding[]
  summary: {
    totalFindings: number
    criticalCount: number
    highCount: number
    mediumCount: number
    lowCount: number
  }
}
```

## Database Migration Strategy

### Versioning & Change Management

**Migration File Naming**: `YYYYMMDDHHMMSS_descriptive_name.sql`
- Example: `20250115120000_add_test_runs_table.sql`
- Timestamp ensures sequential ordering and prevents conflicts
- Descriptive names improve maintainability

**Migration Types**:
1. **Schema Changes** - DDL operations (CREATE, ALTER, DROP tables/columns)
2. **Data Migrations** - DML operations (INSERT, UPDATE, DELETE for data transformation)
3. **Index Management** - Performance optimization (CREATE/DROP INDEX)
4. **Constraint Changes** - Add/remove foreign keys, checks, unique constraints

**Version Control**:
- All migrations stored in `supabase/migrations/` directory
- Tracked in Git with commit messages describing purpose
- Migration history table: `supabase_migrations.schema_migrations` (managed by Supabase CLI)
- Never modify existing migration files after deployment - create new migrations instead

### Rollback Strategy

**Rollback Approaches**:

1. **Forward Rollback (Preferred)**:
   - Create a new migration that reverses changes
   - Example: If `20250115120000_add_column.sql` adds column, create `20250115130000_remove_column.sql`
   - Maintains complete migration history
   - Works in all environments (development, staging, production)

2. **Backward Rollback (Development Only)**:
   - Reset database to previous migration version
   - Command: `supabase db reset` (development) or `supabase migration repair` (advanced)
   - **WARNING**: Destructive operation - only for local development
   - Never use in staging or production

**Rollback Procedures**:

1. **Non-Breaking Changes** (add column, add table, add index):
   - Low risk - can be rolled back via forward migration
   - No immediate action required
   - Create reverse migration within 24 hours

2. **Breaking Changes** (drop column, rename table, modify constraint):
   - High risk - requires immediate rollback plan
   - Create rollback migration BEFORE deploying breaking change
   - Test rollback in staging environment
   - Deploy with feature flags to enable/disable functionality

3. **Data Migrations**:
   - Always create backup before data migration
   - Command: `pg_dump` before deployment
   - Rollback via data restoration from backup
   - Retention: 30-day backup retention for production

**Emergency Rollback Process**:
```sql
-- Step 1: Identify problematic migration
SELECT * FROM supabase_migrations.schema_migrations ORDER BY version DESC LIMIT 10;

-- Step 2: Create forward rollback migration
-- File: supabase/migrations/YYYYMMDDHHMMSS_rollback_<original_name>.sql
-- Content: Reverse operations from original migration

-- Step 3: Apply rollback migration
-- Command: supabase db push (applies pending migrations)

-- Step 4: Verify database state
-- Check: Data integrity, foreign key constraints, application functionality
```

### Schema Change Management

**Pre-Deployment Checklist**:
- [ ] Migration tested in local development environment
- [ ] Migration tested in staging environment with production-like data volume
- [ ] Rollback migration created and tested
- [ ] Breaking changes communicated to team 48 hours in advance
- [ ] Database backup created (production only)
- [ ] Migration execution time estimated (<1 minute for production)

**Deployment Windows**:
- **Non-Breaking Changes**: Deploy anytime
- **Breaking Changes**: Deploy during maintenance window (low traffic periods)
- **Large Data Migrations**: Schedule during off-peak hours (2-6 AM UTC)

**Migration Execution Monitoring**:
- Monitor Supabase dashboard during migration
- Alert on migration failures (email/Slack notification)
- Rollback if migration exceeds 5-minute timeout
- Document migration duration in deployment log

**Post-Deployment Verification**:
1. Check migration status in Supabase dashboard
2. Verify schema changes via SQL queries
3. Run smoke tests against affected tables
4. Monitor application logs for database errors (15 minutes)
5. Verify RLS policies still function correctly

### Compatibility & Dependencies

**Backward Compatibility**:
- Avoid renaming columns - use aliases or create new columns
- Avoid dropping columns - mark as deprecated and remove in future release
- Use nullable columns for new fields to avoid breaking existing queries
- Maintain old indexes during transition period

**Migration Dependencies**:
- Document dependencies in migration file comments
- Example: `-- Depends on: 20250115120000_add_test_runs_table.sql`
- Enforce sequential execution via timestamp ordering
- Prevent parallel migration execution (Supabase handles locking)

**Cross-Environment Consistency**:
- Development, staging, and production use identical migration files
- Environment-specific data handled via seed scripts (not migrations)
- Seed scripts: `supabase/seed.sql` (development) vs `scripts/seed-production.ts` (production)

### Testing Requirements

**Local Testing**:
```bash
# Reset local database to clean state
supabase db reset

# Apply migrations incrementally
supabase migration up

# Verify migration applied successfully
supabase db diff --schema public
```

**Staging Testing**:
- Apply migration to staging database
- Run full test suite (unit + E2E)
- Verify application functionality for 24 hours
- Load test with production-like traffic patterns

**Production Deployment**:
```bash
# Create database backup (automatic via Supabase)
# Supabase maintains point-in-time recovery (PITR) for 7 days

# Apply migration
supabase db push --linked

# Monitor migration execution
# Supabase dashboard -> Database -> Migrations tab

# Verify migration
supabase db remote commit
```

### Troubleshooting

**Common Migration Failures**:
1. **Foreign key constraint violation**: Drop foreign key before dropping referenced table
2. **Unique constraint violation**: Check for duplicate data before adding unique constraint
3. **Column type mismatch**: Use explicit CAST in ALTER COLUMN statements
4. **Lock timeout**: Increase statement_timeout or schedule during low-traffic period
5. **RLS policy conflict**: Temporarily disable RLS during migration if necessary

**Recovery Procedures**:
1. **Failed Migration**: Fix error in migration file, create new migration with corrected SQL
2. **Partial Migration**: Manual rollback via `supabase migration repair`, then re-apply
3. **Data Loss**: Restore from backup (PITR for production, `pg_restore` for development)
4. **Schema Drift**: Use `supabase db diff` to identify drift, create corrective migration

## Notes

- All test data tables use CASCADE deletion to maintain referential integrity
- Test runs older than 90 days should be archived to reduce database size
- Screenshots and traces should be stored in Supabase Storage with automatic cleanup after 30 days
- Test metrics aggregation can be performed via PostgreSQL materialized views for dashboard performance
- Consider adding `test_suites` table if test organization needs to track related test groupings
