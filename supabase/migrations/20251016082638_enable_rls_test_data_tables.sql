-- Migration: Enable Row Level Security for Test Data Tables
-- Created: 2025-01-16
-- Description: Enables RLS and creates policies for secure access to test data tables
--              - Authenticated users can read test data
--              - Service role (CI/CD) can write test data

-- Enable Row Level Security (RLS) on all test data tables
ALTER TABLE test_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE performance_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE accessibility_violations ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_findings ENABLE ROW LEVEL SECURITY;
ALTER TABLE code_coverage ENABLE ROW LEVEL SECURITY;

-- Allow read access for authenticated users (admin/developer role)
-- These policies allow any authenticated user to SELECT from test data tables
CREATE POLICY test_runs_read_policy ON test_runs
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY test_results_read_policy ON test_results
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY test_metrics_read_policy ON test_metrics
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY performance_metrics_read_policy ON performance_metrics
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY accessibility_violations_read_policy ON accessibility_violations
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY security_findings_read_policy ON security_findings
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY code_coverage_read_policy ON code_coverage
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- Allow write access for service role (CI/CD pipelines)
-- These policies allow service role to INSERT test data from automated test runs
CREATE POLICY test_runs_write_policy ON test_runs
  FOR INSERT
  USING (auth.role() = 'service_role');

CREATE POLICY test_results_write_policy ON test_results
  FOR INSERT
  USING (auth.role() = 'service_role');

CREATE POLICY test_metrics_write_policy ON test_metrics
  FOR INSERT
  USING (auth.role() = 'service_role');

CREATE POLICY performance_metrics_write_policy ON performance_metrics
  FOR INSERT
  USING (auth.role() = 'service_role');

CREATE POLICY accessibility_violations_write_policy ON accessibility_violations
  FOR INSERT
  USING (auth.role() = 'service_role');

CREATE POLICY security_findings_write_policy ON security_findings
  FOR INSERT
  USING (auth.role() = 'service_role');

CREATE POLICY code_coverage_write_policy ON code_coverage
  FOR INSERT
  USING (auth.role() = 'service_role');

-- Allow service role to UPDATE test run status (for completion/cancellation)
CREATE POLICY test_runs_update_policy ON test_runs
  FOR UPDATE
  USING (auth.role() = 'service_role');

-- Allow service role to UPDATE accessibility violations status (for marking as fixed)
CREATE POLICY accessibility_violations_update_policy ON accessibility_violations
  FOR UPDATE
  USING (auth.role() = 'service_role');

-- Allow service role to UPDATE security findings status (for marking as fixed)
CREATE POLICY security_findings_update_policy ON security_findings
  FOR UPDATE
  USING (auth.role() = 'service_role');

-- Comments for documentation
COMMENT ON POLICY test_runs_read_policy ON test_runs IS 'Authenticated users can view all test runs';
COMMENT ON POLICY test_runs_write_policy ON test_runs IS 'Service role (CI/CD) can create test runs';
COMMENT ON POLICY test_runs_update_policy ON test_runs IS 'Service role can update test run status';
