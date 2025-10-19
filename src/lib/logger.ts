/**
 * Security Logging Infrastructure
 * FR-087: Audit event logging
 * FR-088: Log sanitization to prevent sensitive data exposure
 */

import { supabaseAdmin } from './supabase-admin'

/**
 * Security event types for audit logging
 */
export type SecurityEventType =
  | 'failed_login_attempt'
  | 'account_lockout'
  | 'password_reset_requested'
  | 'password_reset_completed'
  | 'session_created'
  | 'session_terminated'
  | 'permission_changed'
  | 'account_deleted'
  | 'unauthorized_access_attempt'
  | 'rate_limit_exceeded'
  | 'suspicious_activity'

/**
 * Security event metadata
 */
export interface SecurityEvent {
  eventType: SecurityEventType
  userId?: string
  email?: string
  ipAddress?: string
  userAgent?: string
  metadata?: Record<string, any>
  severity: 'low' | 'medium' | 'high' | 'critical'
}

/**
 * Sensitive data patterns to sanitize from logs
 */
const SENSITIVE_PATTERNS = {
  // Password patterns
  password: /password['":\s]*['"]\s*[^'"]+['"]/gi,
  pwd: /pwd['":\s]*['"]\s*[^'"]+['"]/gi,
  pass: /pass['":\s]*['"]\s*[^'"]+['"]/gi,

  // Payment information
  creditCard: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
  cvv: /\bcvv['":\s]*['"]?\d{3,4}['"]?/gi,
  cardNumber: /card_?number['":\s]*['"]\s*[^'"]+['"]/gi,

  // OAuth tokens
  accessToken: /access_?token['":\s]*['"]\s*[^'"]+['"]/gi,
  refreshToken: /refresh_?token['":\s]*['"]\s*[^'"]+['"]/gi,
  apiKey: /api_?key['":\s]*['"]\s*[^'"]+['"]/gi,
  secret: /secret['":\s]*['"]\s*[^'"]+['"]/gi,
  bearer: /Bearer\s+[A-Za-z0-9\-._~+/]+=*/g,

  // Instagram OAuth
  instagramToken: /instagram_?token['":\s]*['"]\s*[^'"]+['"]/gi,

  // Email (partial redaction - keep domain)
  email: /([a-zA-Z0-9._-]+)@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,

  // IP address (partial redaction - keep first two octets)
  ipAddress: /\b(\d{1,3}\.\d{1,3})\.\d{1,3}\.\d{1,3}\b/g,
}

/**
 * Sanitize sensitive data from log messages
 * FR-088: Prevent logging passwords, payment info, OAuth tokens
 */
export function sanitizeLogData(data: any): any {
  if (typeof data === 'string') {
    let sanitized = data

    // Replace passwords
    sanitized = sanitized.replace(SENSITIVE_PATTERNS.password, 'password: "[REDACTED]"')
    sanitized = sanitized.replace(SENSITIVE_PATTERNS.pwd, 'pwd: "[REDACTED]"')
    sanitized = sanitized.replace(SENSITIVE_PATTERNS.pass, 'pass: "[REDACTED]"')

    // Replace payment information
    sanitized = sanitized.replace(SENSITIVE_PATTERNS.creditCard, '[CARD_REDACTED]')
    sanitized = sanitized.replace(SENSITIVE_PATTERNS.cvv, 'cvv: "[REDACTED]"')
    sanitized = sanitized.replace(SENSITIVE_PATTERNS.cardNumber, 'card_number: "[REDACTED]"')

    // Replace OAuth tokens
    sanitized = sanitized.replace(SENSITIVE_PATTERNS.accessToken, 'access_token: "[REDACTED]"')
    sanitized = sanitized.replace(SENSITIVE_PATTERNS.refreshToken, 'refresh_token: "[REDACTED]"')
    sanitized = sanitized.replace(SENSITIVE_PATTERNS.apiKey, 'api_key: "[REDACTED]"')
    sanitized = sanitized.replace(SENSITIVE_PATTERNS.secret, 'secret: "[REDACTED]"')
    sanitized = sanitized.replace(SENSITIVE_PATTERNS.bearer, 'Bearer [REDACTED]')
    sanitized = sanitized.replace(SENSITIVE_PATTERNS.instagramToken, 'instagram_token: "[REDACTED]"')

    // Partial email redaction (keep domain for debugging)
    sanitized = sanitized.replace(SENSITIVE_PATTERNS.email, (match, username, domain) => {
      const redactedUsername = username.substring(0, 2) + '***'
      return `${redactedUsername}@${domain}`
    })

    // Partial IP redaction (keep first two octets for geolocation)
    sanitized = sanitized.replace(SENSITIVE_PATTERNS.ipAddress, (match, firstTwoOctets) => {
      return `${firstTwoOctets}.xxx.xxx`
    })

    return sanitized
  }

  if (Array.isArray(data)) {
    return data.map(sanitizeLogData)
  }

  if (typeof data === 'object' && data !== null) {
    const sanitized: Record<string, any> = {}
    for (const [key, value] of Object.entries(data)) {
      // Redact entire value for known sensitive keys
      const lowerKey = key.toLowerCase()
      if (
        lowerKey.includes('password') ||
        lowerKey.includes('pwd') ||
        lowerKey.includes('pass') ||
        lowerKey.includes('token') ||
        lowerKey.includes('secret') ||
        lowerKey.includes('key') ||
        lowerKey.includes('cvv') ||
        lowerKey.includes('card')
      ) {
        sanitized[key] = '[REDACTED]'
      } else {
        sanitized[key] = sanitizeLogData(value)
      }
    }
    return sanitized
  }

  return data
}

/**
 * Log security audit event
 * FR-087: Audit logging with ISO 8601 timestamps, event type, user ID, IP, user agent
 */
export async function logSecurityEvent(event: SecurityEvent): Promise<void> {
  try {
    // Sanitize metadata to prevent sensitive data leaks
    const sanitizedMetadata = event.metadata
      ? sanitizeLogData(event.metadata)
      : null

    // Sanitize IP address (partial redaction)
    const sanitizedIpAddress = event.ipAddress
      ? sanitizeLogData(event.ipAddress)
      : null

    const logEntry = {
      event_type: event.eventType,
      user_id: event.userId || null,
      email: event.email || null,
      ip_address: sanitizedIpAddress,
      user_agent: event.userAgent || null,
      metadata: sanitizedMetadata,
      severity: event.severity,
      timestamp: new Date().toISOString(), // ISO 8601 format
    }

    // Log to Supabase audit table
    // Note: Type assertion needed until audit_logs table exists in database
    const { error } = await supabaseAdmin
      .from('audit_logs')
      .insert([logEntry] as any)

    if (error) {
      // Fallback to console logging if database write fails
      console.error('[AUDIT_LOG_ERROR]', sanitizeLogData(error))
      console.log('[AUDIT_LOG_FALLBACK]', JSON.stringify(logEntry, null, 2))
    }

    // Also log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log(
        `[SECURITY_EVENT] ${event.eventType} | Severity: ${event.severity}`,
        logEntry
      )
    }
  } catch (error) {
    // Never fail the application due to logging errors
    console.error('[AUDIT_LOG_CRITICAL_ERROR]', sanitizeLogData(error))
  }
}

/**
 * Convenience functions for common security events
 */
export const securityLogger = {
  /**
   * Log failed login attempt (FR-087)
   */
  failedLogin: (userId: string | undefined, email: string, ipAddress: string, userAgent: string) =>
    logSecurityEvent({
      eventType: 'failed_login_attempt',
      userId,
      email,
      ipAddress,
      userAgent,
      severity: 'medium',
      metadata: { timestamp: new Date().toISOString() },
    }),

  /**
   * Log account lockout after repeated failures (FR-087)
   */
  accountLockout: (userId: string, email: string, ipAddress: string, attemptCount: number) =>
    logSecurityEvent({
      eventType: 'account_lockout',
      userId,
      email,
      ipAddress,
      severity: 'high',
      metadata: {
        attemptCount,
        lockoutDuration: '30 minutes',
        timestamp: new Date().toISOString(),
      },
    }),

  /**
   * Log password reset request (FR-087)
   */
  passwordResetRequested: (email: string, ipAddress: string) =>
    logSecurityEvent({
      eventType: 'password_reset_requested',
      email,
      ipAddress,
      severity: 'low',
      metadata: { timestamp: new Date().toISOString() },
    }),

  /**
   * Log completed password reset (FR-087)
   */
  passwordResetCompleted: (userId: string, email: string, ipAddress: string) =>
    logSecurityEvent({
      eventType: 'password_reset_completed',
      userId,
      email,
      ipAddress,
      severity: 'medium',
      metadata: { timestamp: new Date().toISOString() },
    }),

  /**
   * Log session creation (FR-087)
   */
  sessionCreated: (userId: string, email: string, ipAddress: string, userAgent: string) =>
    logSecurityEvent({
      eventType: 'session_created',
      userId,
      email,
      ipAddress,
      userAgent,
      severity: 'low',
      metadata: { timestamp: new Date().toISOString() },
    }),

  /**
   * Log session termination (FR-087)
   */
  sessionTerminated: (userId: string, email: string, reason: 'logout' | 'timeout' | 'forced') =>
    logSecurityEvent({
      eventType: 'session_terminated',
      userId,
      email,
      severity: reason === 'forced' ? 'high' : 'low',
      metadata: { reason, timestamp: new Date().toISOString() },
    }),

  /**
   * Log permission/tier changes (FR-087)
   */
  permissionChanged: (
    userId: string,
    email: string,
    oldTier: string,
    newTier: string,
    changedBy: string
  ) =>
    logSecurityEvent({
      eventType: 'permission_changed',
      userId,
      email,
      severity: 'high',
      metadata: {
        oldTier,
        newTier,
        changedBy,
        timestamp: new Date().toISOString(),
      },
    }),

  /**
   * Log account deletion (FR-087)
   */
  accountDeleted: (userId: string, email: string, ipAddress: string, reason?: string) =>
    logSecurityEvent({
      eventType: 'account_deleted',
      userId,
      email,
      ipAddress,
      severity: 'critical',
      metadata: {
        reason: reason || 'User requested',
        timestamp: new Date().toISOString(),
      },
    }),

  /**
   * Log unauthorized access attempt
   */
  unauthorizedAccess: (
    userId: string | undefined,
    email: string | undefined,
    ipAddress: string,
    resource: string
  ) =>
    logSecurityEvent({
      eventType: 'unauthorized_access_attempt',
      userId,
      email,
      ipAddress,
      severity: 'high',
      metadata: { resource, timestamp: new Date().toISOString() },
    }),

  /**
   * Log rate limit exceeded
   */
  rateLimitExceeded: (ipAddress: string, endpoint: string, requestCount: number) =>
    logSecurityEvent({
      eventType: 'rate_limit_exceeded',
      ipAddress,
      severity: 'medium',
      metadata: {
        endpoint,
        requestCount,
        timestamp: new Date().toISOString(),
      },
    }),

  /**
   * Log suspicious activity
   */
  suspiciousActivity: (
    userId: string | undefined,
    ipAddress: string,
    activityDescription: string
  ) =>
    logSecurityEvent({
      eventType: 'suspicious_activity',
      userId,
      ipAddress,
      severity: 'high',
      metadata: {
        description: activityDescription,
        timestamp: new Date().toISOString(),
      },
    }),
}

/**
 * Application logger with automatic sanitization
 */
export const logger = {
  /**
   * Log info message with sanitization
   */
  info: (message: string, data?: any) => {
    const sanitizedMessage = sanitizeLogData(message)
    const sanitizedData = data ? sanitizeLogData(data) : undefined
    console.log(`[INFO] ${sanitizedMessage}`, sanitizedData || '')
  },

  /**
   * Log warning message with sanitization
   */
  warn: (message: string, data?: any) => {
    const sanitizedMessage = sanitizeLogData(message)
    const sanitizedData = data ? sanitizeLogData(data) : undefined
    console.warn(`[WARN] ${sanitizedMessage}`, sanitizedData || '')
  },

  /**
   * Log error message with sanitization
   */
  error: (message: string, error?: any) => {
    const sanitizedMessage = sanitizeLogData(message)
    const sanitizedError = error ? sanitizeLogData(error) : undefined
    console.error(`[ERROR] ${sanitizedMessage}`, sanitizedError || '')
  },

  /**
   * Log debug message with sanitization (development only)
   */
  debug: (message: string, data?: any) => {
    if (process.env.NODE_ENV === 'development') {
      const sanitizedMessage = sanitizeLogData(message)
      const sanitizedData = data ? sanitizeLogData(data) : undefined
      console.debug(`[DEBUG] ${sanitizedMessage}`, sanitizedData || '')
    }
  },
}
