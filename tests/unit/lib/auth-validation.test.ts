/**
 * T041: Auth API utility unit tests
 * Covers: FR-001 (sign-up), FR-002 (validation)
 */

import {
  isValidEmail,
  isValidPassword,
  getPasswordStrength,
  isValidFullName,
  sanitizeAuthError,
  doPasswordsMatch,
  isDisposableEmail,
  isValidResetToken,
} from '@/lib/auth-validation'

describe('Auth Validation Utilities', () => {
  describe('isValidEmail (FR-002)', () => {
    it('should validate correct email formats', () => {
      expect(isValidEmail('user@example.com')).toBe(true)
      expect(isValidEmail('user.name@example.com')).toBe(true)
      expect(isValidEmail('user+tag@example.co.uk')).toBe(true)
      expect(isValidEmail('user_123@sub.example.com')).toBe(true)
    })

    it('should reject invalid email formats', () => {
      expect(isValidEmail('invalid')).toBe(false)
      expect(isValidEmail('invalid@')).toBe(false)
      expect(isValidEmail('@example.com')).toBe(false)
      expect(isValidEmail('user@')).toBe(false)
      expect(isValidEmail('user example@test.com')).toBe(false)
      expect(isValidEmail('')).toBe(false)
    })

    it('should handle email with multiple dots in domain', () => {
      expect(isValidEmail('user@mail.example.com')).toBe(true)
      expect(isValidEmail('user@mail.sub.example.com')).toBe(true)
    })

    it('should reject email without domain extension', () => {
      expect(isValidEmail('user@localhost')).toBe(false) // Requires TLD (.com, .org, etc)
      expect(isValidEmail('user@')).toBe(false)
    })
  })

  describe('isValidPassword (FR-002)', () => {
    it('should validate password meeting all requirements', () => {
      const result = isValidPassword('ValidPass123')
      expect(result.valid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    it('should reject password shorter than 8 characters', () => {
      const result = isValidPassword('Short1A')
      expect(result.valid).toBe(false)
      expect(result.errors).toContain('Password must be at least 8 characters')
    })

    it('should reject password without uppercase letter', () => {
      const result = isValidPassword('lowercase123')
      expect(result.valid).toBe(false)
      expect(result.errors).toContain('Password must contain at least one uppercase letter')
    })

    it('should reject password without lowercase letter', () => {
      const result = isValidPassword('UPPERCASE123')
      expect(result.valid).toBe(false)
      expect(result.errors).toContain('Password must contain at least one lowercase letter')
    })

    it('should reject password without number', () => {
      const result = isValidPassword('NoNumbers')
      expect(result.valid).toBe(false)
      expect(result.errors).toContain('Password must contain at least one number')
    })

    it('should return multiple errors for very weak password', () => {
      const result = isValidPassword('weak')
      expect(result.valid).toBe(false)
      expect(result.errors.length).toBeGreaterThan(1)
    })

    it('should accept password with special characters', () => {
      const result = isValidPassword('ValidPass123!')
      expect(result.valid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })
  })

  describe('getPasswordStrength (FR-002)', () => {
    it('should return Very Weak for empty password', () => {
      const result = getPasswordStrength('')
      expect(result.score).toBe(0)
      expect(result.label).toBe('Very Weak')
    })

    it('should return Weak for short password', () => {
      const result = getPasswordStrength('abc')
      expect(result.score).toBeLessThanOrEqual(2)
      expect(['Very Weak', 'Weak', 'Fair']).toContain(result.label)
    })

    it('should return Strong for moderately strong password', () => {
      const result = getPasswordStrength('Password1')
      expect(result.score).toBe(4) // length + uppercase + lowercase + number = 4
      expect(result.label).toBe('Strong')
    })

    it('should return Strong for strong password', () => {
      const result = getPasswordStrength('StrongPass123')
      expect(result.score).toBe(4)
      expect(result.label).toBe('Strong')
    })

    it('should return Very Strong for password with all character types', () => {
      const result = getPasswordStrength('VeryStr0ng!Pass')
      expect(result.score).toBe(5)
      expect(result.label).toBe('Very Strong')
    })

    it('should calculate correct score for each criterion', () => {
      // Length only
      expect(getPasswordStrength('abcdefgh').score).toBeGreaterThanOrEqual(1)

      // Length + uppercase
      expect(getPasswordStrength('Abcdefgh').score).toBeGreaterThanOrEqual(2)

      // Length + uppercase + number
      expect(getPasswordStrength('Abcdefgh1').score).toBeGreaterThanOrEqual(3)

      // Length + uppercase + number + special
      expect(getPasswordStrength('Abcdefgh1!').score).toBeGreaterThanOrEqual(4)
    })
  })

  describe('isValidFullName (FR-002)', () => {
    it('should accept valid full names', () => {
      expect(isValidFullName('John Doe')).toBe(true)
      expect(isValidFullName('Jane')).toBe(true)
      expect(isValidFullName('O\'Brien')).toBe(true)
      expect(isValidFullName('María García')).toBe(true)
    })

    it('should reject names shorter than 2 characters', () => {
      expect(isValidFullName('A')).toBe(false)
      expect(isValidFullName('')).toBe(false)
      expect(isValidFullName(' ')).toBe(false)
    })

    it('should trim whitespace before validation', () => {
      expect(isValidFullName('  John  ')).toBe(true)
      expect(isValidFullName('  A  ')).toBe(false)
    })

    it('should accept names with exactly 2 characters', () => {
      expect(isValidFullName('Li')).toBe(true)
    })
  })

  describe('sanitizeAuthError (FR-002)', () => {
    it('should map known Supabase errors to user-friendly messages', () => {
      expect(sanitizeAuthError('User already registered')).toBe(
        'An account with this email already exists'
      )
      expect(sanitizeAuthError('Invalid login credentials')).toBe(
        'Invalid email or password'
      )
      expect(sanitizeAuthError('Email not confirmed')).toBe(
        'Please verify your email address before signing in'
      )
      expect(sanitizeAuthError('Invalid Refresh Token')).toBe(
        'Your session has expired. Please sign in again'
      )
      expect(sanitizeAuthError('User not found')).toBe(
        'No account found with this email address'
      )
    })

    it('should return original message for unknown errors', () => {
      const unknownError = 'Some unknown error'
      expect(sanitizeAuthError(unknownError)).toBe(unknownError)
    })

    it('should handle empty error messages', () => {
      expect(sanitizeAuthError('')).toBe('')
    })
  })

  describe('doPasswordsMatch (FR-002)', () => {
    it('should return true when passwords match', () => {
      expect(doPasswordsMatch('password123', 'password123')).toBe(true)
      expect(doPasswordsMatch('ComplexPass!456', 'ComplexPass!456')).toBe(true)
    })

    it('should return false when passwords do not match', () => {
      expect(doPasswordsMatch('password123', 'password456')).toBe(false)
      expect(doPasswordsMatch('Password', 'password')).toBe(false) // Case sensitive
    })

    it('should return false for empty passwords', () => {
      expect(doPasswordsMatch('', '')).toBe(false)
    })

    it('should be case sensitive', () => {
      expect(doPasswordsMatch('Password', 'PASSWORD')).toBe(false)
    })
  })

  describe('isDisposableEmail (FR-002)', () => {
    it('should detect known disposable email domains', () => {
      expect(isDisposableEmail('user@tempmail.com')).toBe(true)
      expect(isDisposableEmail('test@10minutemail.com')).toBe(true)
      expect(isDisposableEmail('spam@guerrillamail.com')).toBe(true)
      expect(isDisposableEmail('fake@mailinator.com')).toBe(true)
      expect(isDisposableEmail('tmp@throwaway.email')).toBe(true)
    })

    it('should allow legitimate email domains', () => {
      expect(isDisposableEmail('user@gmail.com')).toBe(false)
      expect(isDisposableEmail('contact@company.com')).toBe(false)
      expect(isDisposableEmail('admin@example.org')).toBe(false)
    })

    it('should be case insensitive', () => {
      expect(isDisposableEmail('USER@TEMPMAIL.COM')).toBe(true)
      expect(isDisposableEmail('Test@TempMail.Com')).toBe(true)
    })

    it('should handle malformed emails gracefully', () => {
      expect(isDisposableEmail('invalid')).toBe(false)
      expect(isDisposableEmail('@tempmail.com')).toBe(false)
    })
  })

  describe('isValidResetToken (FR-005)', () => {
    it('should validate JWT-like token format', () => {
      const validToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U'
      expect(isValidResetToken(validToken)).toBe(true)
    })

    it('should reject token with incorrect number of parts', () => {
      expect(isValidResetToken('invalid')).toBe(false)
      expect(isValidResetToken('part1.part2')).toBe(false)
      expect(isValidResetToken('part1.part2.part3.part4')).toBe(false)
    })

    it('should reject token with empty parts', () => {
      expect(isValidResetToken('...')).toBe(false)
      expect(isValidResetToken('.part2.part3')).toBe(false)
      expect(isValidResetToken('part1..part3')).toBe(false)
    })

    it('should reject empty token', () => {
      expect(isValidResetToken('')).toBe(false)
    })
  })
})
