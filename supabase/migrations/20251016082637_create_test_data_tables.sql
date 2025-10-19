-- Migration: Create Test Data Tables for Testing & QA System
-- Created: 2025-01-16
-- Description: Creates tables for tracking test runs, results, metrics, performance,
--              accessibility violations, security findings, and code coverage

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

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

-- Comments for documentation
COMMENT ON TABLE test_runs IS 'Tracks execution of test suites (unit, e2e, integration)';
COMMENT ON TABLE test_results IS 'Individual test case results within a test run';
COMMENT ON TABLE test_metrics IS 'Aggregated metrics per page and test category';
COMMENT ON TABLE performance_metrics IS 'Core Web Vitals and performance measurements';
COMMENT ON TABLE accessibility_violations IS 'WCAG accessibility violations discovered during testing';
COMMENT ON TABLE security_findings IS 'Security vulnerabilities found during OWASP testing';
COMMENT ON TABLE code_coverage IS 'Code coverage metrics per test run';
