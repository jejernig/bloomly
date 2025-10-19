/**
 * Authentication Validation Utilities
 * FR-001: Sign-up validation
 * FR-002: Input validation
 */

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * Validate password strength requirements
 * - At least 8 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one number
 */
export function isValidPassword(password: string): {
  valid: boolean
  errors: string[]
} {
  const errors: string[] = []

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters')
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter')
  }

  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter')
  }

  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Calculate password strength score (0-5)
 */
export function getPasswordStrength(password: string): {
  score: number
  label: string
} {
  if (!password) {
    return { score: 0, label: 'Very Weak' }
  }

  let score = 0

  // Length
  if (password.length >= 8) {
    score++
  }

  // Uppercase
  if (/[A-Z]/.test(password)) {
    score++
  }

  // Lowercase
  if (/[a-z]/.test(password)) {
    score++
  }

  // Numbers
  if (/[0-9]/.test(password)) {
    score++
  }

  // Special characters
  if (/[^A-Za-z0-9]/.test(password)) {
    score++
  }

  const labels: Record<number, string> = {
    0: 'Very Weak',
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
    5: 'Very Strong',
  }

  return {
    score,
    label: labels[score] || 'Very Weak',
  }
}

/**
 * Validate full name (minimum 2 characters)
 */
export function isValidFullName(fullName: string): boolean {
  return fullName.trim().length >= 2
}

/**
 * Sanitize authentication error messages for user display
 */
export function sanitizeAuthError(error: string): string {
  // Map common Supabase error messages to user-friendly messages
  const errorMap: Record<string, string> = {
    'User already registered': 'An account with this email already exists',
    'Invalid login credentials': 'Invalid email or password',
    'Email not confirmed': 'Please verify your email address before signing in',
    'Invalid Refresh Token': 'Your session has expired. Please sign in again',
    'User not found': 'No account found with this email address',
  }

  return errorMap[error] || error
}

/**
 * Validate password match
 */
export function doPasswordsMatch(password: string, confirmPassword: string): boolean {
  return password === confirmPassword && password.length > 0
}

/**
 * Check if email is from a disposable email provider
 * (Basic implementation - can be expanded with more comprehensive list)
 */
export function isDisposableEmail(email: string): boolean {
  // First check if email format is valid
  if (!isValidEmail(email)) {
    return false
  }

  const disposableDomains = [
    'tempmail.com',
    '10minutemail.com',
    'guerrillamail.com',
    'mailinator.com',
    'throwaway.email',
  ]

  const domain = email.split('@')[1]?.toLowerCase()
  return disposableDomains.includes(domain)
}

/**
 * Validate password reset token format (JWT-like)
 */
export function isValidResetToken(token: string): boolean {
  // Basic JWT format validation (3 parts separated by dots)
  const parts = token.split('.')
  return parts.length === 3 && parts.every(part => part.length > 0)
}
