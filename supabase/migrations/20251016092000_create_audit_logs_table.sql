-- Create audit_logs table for security event tracking (FR-087)
-- Supports security logging infrastructure in src/lib/logger.ts

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL CHECK (event_type IN (
    'failed_login_attempt',
    'account_lockout',
    'password_reset_requested',
    'password_reset_completed',
    'session_created',
    'session_terminated',
    'permission_changed',
    'account_deleted',
    'unauthorized_access_attempt',
    'rate_limit_exceeded',
    'suspicious_activity'
  )),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  email TEXT,
  ip_address TEXT,
  user_agent TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for common query patterns
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_event_type ON audit_logs(event_type);
CREATE INDEX idx_audit_logs_severity ON audit_logs(severity);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
CREATE INDEX idx_audit_logs_email ON audit_logs(email);
CREATE INDEX idx_audit_logs_ip_address ON audit_logs(ip_address);

-- Create composite index for common filtering
CREATE INDEX idx_audit_logs_user_event ON audit_logs(user_id, event_type, timestamp DESC);

-- Enable Row Level Security
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Only service role can insert audit logs
CREATE POLICY "Service role can insert audit logs"
ON audit_logs
FOR INSERT
TO service_role
WITH CHECK (true);

-- RLS Policy: Service role can read all audit logs
CREATE POLICY "Service role can read all audit logs"
ON audit_logs
FOR SELECT
TO service_role
USING (true);

-- RLS Policy: Authenticated users can read their own audit logs
CREATE POLICY "Users can read own audit logs"
ON audit_logs
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- No update or delete policies - audit logs are immutable

-- Add comment to table
COMMENT ON TABLE audit_logs IS 'Security audit log for tracking authentication events, permission changes, and account activities (FR-087)';

-- Add comments to columns
COMMENT ON COLUMN audit_logs.event_type IS 'Type of security event being logged';
COMMENT ON COLUMN audit_logs.user_id IS 'User ID associated with the event (nullable for pre-auth events)';
COMMENT ON COLUMN audit_logs.email IS 'Email address associated with the event';
COMMENT ON COLUMN audit_logs.ip_address IS 'Sanitized IP address (first two octets retained)';
COMMENT ON COLUMN audit_logs.user_agent IS 'Browser user agent string';
COMMENT ON COLUMN audit_logs.metadata IS 'Additional event-specific data (sanitized)';
COMMENT ON COLUMN audit_logs.severity IS 'Event severity level: low, medium, high, critical';
COMMENT ON COLUMN audit_logs.timestamp IS 'ISO 8601 timestamp of the event';
