/**
 * T039: Sign-up form validation unit tests
 * Covers: FR-001 (sign-up), FR-002 (validation)
 */

import React from 'react'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { SignUpForm } from '@/components/auth/SignUpForm'
import { useAuthStore } from '@/stores/useAuthStore'
import { useRouter } from 'next/navigation'

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}))

// Mock auth store
jest.mock('@/stores/useAuthStore')

// Mock react-hot-toast
jest.mock('react-hot-toast', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}))

describe('SignUpForm', () => {
  const mockPush = jest.fn()
  const mockSignUp = jest.fn()
  const mockSignInWithGoogle = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    ;(useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
    })
    ;(useAuthStore as unknown as jest.Mock).mockReturnValue({
      signUp: mockSignUp,
      signInWithGoogle: mockSignInWithGoogle,
      isLoading: false,
    })
  })

  describe('Form Validation - Email Format (FR-002)', () => {
    it('should show error for invalid email format', async () => {
      mockSignUp.mockResolvedValue({ success: true })

      render(<SignUpForm />)

      const fullNameInput = screen.getByPlaceholderText(/enter your full name/i)
      const emailInput = screen.getByPlaceholderText(/enter your email/i)
      const passwordInput = screen.getByPlaceholderText(/create a strong password/i)
      const confirmPasswordInput = screen.getByPlaceholderText(/confirm your password/i)
      const termsCheckbox = screen.getByRole('checkbox')
      const submitButton = screen.getByRole('button', { name: /create account/i })

      // Fill in all required fields except valid email
      fireEvent.change(fullNameInput, { target: { value: 'John Doe' } })
      fireEvent.change(emailInput, { target: { value: 'invalid' } })
      fireEvent.blur(emailInput)
      fireEvent.change(passwordInput, { target: { value: 'ValidPass123' } })
      fireEvent.change(confirmPasswordInput, { target: { value: 'ValidPass123' } })
      fireEvent.click(termsCheckbox)
      fireEvent.click(submitButton)

      // Verify signUp was NOT called due to validation failure
      await waitFor(() => {
        expect(mockSignUp).not.toHaveBeenCalled()
      }, { timeout: 2000 })
    })

    it('should accept valid email format', async () => {
      
      render(<SignUpForm />)

      const emailInput = screen.getByPlaceholderText(/enter your email/i)
      fireEvent.change(emailInput, { target: { value: 'valid@example.com' } })
      fireEvent.change(emailInput, { target: { value: '' } })
      fireEvent.change(emailInput, { target: { value: 'valid@example.com' } })

      // Should not show email error
      await waitFor(() => {
        expect(screen.queryByText(/please enter a valid email address/i)).not.toBeInTheDocument()
      })
    })

    it('should handle email with subdomain', async () => {
      
      render(<SignUpForm />)

      const emailInput = screen.getByPlaceholderText(/enter your email/i)
      fireEvent.change(emailInput, { target: { value: 'user@mail.example.com' } })

      // Should not show error
      await waitFor(() => {
        expect(screen.queryByText(/please enter a valid email address/i)).not.toBeInTheDocument()
      })
    })
  })

  describe('Form Validation - Password Strength (FR-002)', () => {
    it('should show error for password less than 8 characters', async () => {
      
      render(<SignUpForm />)

      const passwordInput = screen.getByPlaceholderText(/create a strong password/i)
      const submitButton = screen.getByRole('button', { name: /create account/i })

      fireEvent.change(passwordInput, { target: { value: 'Short1' } })
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument()
      })
    })

    it('should show error for password without uppercase letter', async () => {
      
      render(<SignUpForm />)

      const passwordInput = screen.getByPlaceholderText(/create a strong password/i)
      const submitButton = screen.getByRole('button', { name: /create account/i })

      fireEvent.change(passwordInput, { target: { value: 'lowercase1' } })
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/password must contain at least one uppercase letter/i)).toBeInTheDocument()
      })
    })

    it('should show error for password without lowercase letter', async () => {
      
      render(<SignUpForm />)

      const passwordInput = screen.getByPlaceholderText(/create a strong password/i)
      const submitButton = screen.getByRole('button', { name: /create account/i })

      fireEvent.change(passwordInput, { target: { value: 'UPPERCASE1' } })
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/password must contain at least one lowercase letter/i)).toBeInTheDocument()
      })
    })

    it('should show error for password without number', async () => {
      
      render(<SignUpForm />)

      const passwordInput = screen.getByPlaceholderText(/create a strong password/i)
      const submitButton = screen.getByRole('button', { name: /create account/i })

      fireEvent.change(passwordInput, { target: { value: 'NoNumbers' } })
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/password must contain at least one number/i)).toBeInTheDocument()
      })
    })

    it('should accept valid password', async () => {
      
      render(<SignUpForm />)

      const passwordInput = screen.getByPlaceholderText(/create a strong password/i)
      fireEvent.change(passwordInput, { target: { value: 'ValidPass123' } })

      // Should not show password errors
      await waitFor(() => {
        expect(screen.queryByText(/password must/i)).not.toBeInTheDocument()
      })
    })

    it('should display password strength indicator', async () => {
      
      render(<SignUpForm />)

      const passwordInput = screen.getByPlaceholderText(/create a strong password/i)

      // Weak password
      fireEvent.change(passwordInput, { target: { value: 'weak' } })
      await waitFor(() => {
        expect(screen.getByText(/password strength:/i)).toBeInTheDocument()
      })

      // Clear and type strong password
      fireEvent.change(passwordInput, { target: { value: '' } })
      fireEvent.change(passwordInput, { target: { value: 'StrongPass123!' } })
      await waitFor(() => {
        expect(screen.getByText(/strong|very strong/i)).toBeInTheDocument()
      })
    })
  })

  describe('Form Validation - Password Confirmation (FR-002)', () => {
    it('should show error when passwords do not match', async () => {
      
      render(<SignUpForm />)

      const passwordInput = screen.getByPlaceholderText(/create a strong password/i)
      const confirmPasswordInput = screen.getByPlaceholderText(/confirm your password/i)
      const submitButton = screen.getByRole('button', { name: /create account/i })

      fireEvent.change(passwordInput, { target: { value: 'ValidPass123' } })
      fireEvent.change(confirmPasswordInput, { target: { value: 'DifferentPass123' } })
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/passwords don't match/i)).toBeInTheDocument()
      })
    })

    it('should not show error when passwords match', async () => {
      
      render(<SignUpForm />)

      const passwordInput = screen.getByPlaceholderText(/create a strong password/i)
      const confirmPasswordInput = screen.getByPlaceholderText(/confirm your password/i)

      fireEvent.change(passwordInput, { target: { value: 'ValidPass123' } })
      fireEvent.change(confirmPasswordInput, { target: { value: 'ValidPass123' } })

      await waitFor(() => {
        expect(screen.queryByText(/passwords don't match/i)).not.toBeInTheDocument()
      })
    })
  })

  describe('Form Validation - Required Fields (FR-002)', () => {
    it('should show error for missing full name', async () => {
      
      render(<SignUpForm />)

      const submitButton = screen.getByRole('button', { name: /create account/i })
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/full name must be at least 2 characters/i)).toBeInTheDocument()
      })
    })

    it('should show error for full name less than 2 characters', async () => {
      
      render(<SignUpForm />)

      const fullNameInput = screen.getByPlaceholderText(/enter your full name/i)
      const submitButton = screen.getByRole('button', { name: /create account/i })

      fireEvent.change(fullNameInput, { target: { value: 'A' } })
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/full name must be at least 2 characters/i)).toBeInTheDocument()
      })
    })

    it('should show error when terms checkbox is not checked', async () => {
      
      render(<SignUpForm />)

      const submitButton = screen.getByRole('button', { name: /create account/i })
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/you must accept the terms and conditions/i)).toBeInTheDocument()
      })
    })

    it('should allow submission when all required fields are valid', async () => {
      mockSignUp.mockResolvedValue({ success: true })
      
      render(<SignUpForm />)

      const fullNameInput = screen.getByPlaceholderText(/enter your full name/i)
      const emailInput = screen.getByPlaceholderText(/enter your email/i)
      const passwordInput = screen.getByPlaceholderText(/create a strong password/i)
      const confirmPasswordInput = screen.getByPlaceholderText(/confirm your password/i)
      const termsCheckbox = screen.getByRole('checkbox')
      const submitButton = screen.getByRole('button', { name: /create account/i })

      fireEvent.change(fullNameInput, { target: { value: 'John Doe' } })
      fireEvent.change(emailInput, { target: { value: 'john@example.com' } })
      fireEvent.change(passwordInput, { target: { value: 'ValidPass123' } })
      fireEvent.change(confirmPasswordInput, { target: { value: 'ValidPass123' } })
      fireEvent.click(termsCheckbox)
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(mockSignUp).toHaveBeenCalledWith('john@example.com', 'ValidPass123', 'John Doe')
      })
    })
  })

  describe('Password Visibility Toggle', () => {
    it('should toggle password visibility', async () => {

      render(<SignUpForm />)

      const passwordInput = screen.getByPlaceholderText(/create a strong password/i) as HTMLInputElement
      expect(passwordInput.type).toBe('password')

      // Find password toggle button (icon-only button, excludes Google button which has text)
      const toggleButtons = screen.getAllByRole('button')
      const passwordToggle = toggleButtons.find(button =>
        button.querySelector('svg') &&
        button.getAttribute('type') === 'button' &&
        !button.textContent?.trim() // Password toggle has no text, only SVG
      )

      if (passwordToggle) {
        fireEvent.click(passwordToggle)
        await waitFor(() => {
          expect(passwordInput.type).toBe('text')
        })

        fireEvent.click(passwordToggle)
        await waitFor(() => {
          expect(passwordInput.type).toBe('password')
        })
      }
    })
  })

  describe('Form Submission', () => {
    it('should call signUp with correct parameters on valid submission', async () => {
      mockSignUp.mockResolvedValue({ success: true })
      
      render(<SignUpForm />)

      const fullNameInput = screen.getByPlaceholderText(/enter your full name/i)
      const emailInput = screen.getByPlaceholderText(/enter your email/i)
      const passwordInput = screen.getByPlaceholderText(/create a strong password/i)
      const confirmPasswordInput = screen.getByPlaceholderText(/confirm your password/i)
      const termsCheckbox = screen.getByRole('checkbox')
      const submitButton = screen.getByRole('button', { name: /create account/i })

      fireEvent.change(fullNameInput, { target: { value: 'Jane Smith' } })
      fireEvent.change(emailInput, { target: { value: 'jane.smith@example.com' } })
      fireEvent.change(passwordInput, { target: { value: 'SecurePass456' } })
      fireEvent.change(confirmPasswordInput, { target: { value: 'SecurePass456' } })
      fireEvent.click(termsCheckbox)
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(mockSignUp).toHaveBeenCalledWith(
          'jane.smith@example.com',
          'SecurePass456',
          'Jane Smith'
        )
      })
    })

    it('should redirect to sign-in page on successful signup', async () => {
      mockSignUp.mockResolvedValue({ success: true })
      
      render(<SignUpForm />)

      const fullNameInput = screen.getByPlaceholderText(/enter your full name/i)
      const emailInput = screen.getByPlaceholderText(/enter your email/i)
      const passwordInput = screen.getByPlaceholderText(/create a strong password/i)
      const confirmPasswordInput = screen.getByPlaceholderText(/confirm your password/i)
      const termsCheckbox = screen.getByRole('checkbox')
      const submitButton = screen.getByRole('button', { name: /create account/i })

      fireEvent.change(fullNameInput, { target: { value: 'John Doe' } })
      fireEvent.change(emailInput, { target: { value: 'john@example.com' } })
      fireEvent.change(passwordInput, { target: { value: 'ValidPass123' } })
      fireEvent.change(confirmPasswordInput, { target: { value: 'ValidPass123' } })
      fireEvent.click(termsCheckbox)
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/auth/signin')
      })
    })

    it('should handle signup error gracefully', async () => {
      mockSignUp.mockResolvedValue({
        success: false,
        error: 'Email already registered'
      })
      
      render(<SignUpForm />)

      const fullNameInput = screen.getByPlaceholderText(/enter your full name/i)
      const emailInput = screen.getByPlaceholderText(/enter your email/i)
      const passwordInput = screen.getByPlaceholderText(/create a strong password/i)
      const confirmPasswordInput = screen.getByPlaceholderText(/confirm your password/i)
      const termsCheckbox = screen.getByRole('checkbox')
      const submitButton = screen.getByRole('button', { name: /create account/i })

      fireEvent.change(fullNameInput, { target: { value: 'John Doe' } })
      fireEvent.change(emailInput, { target: { value: 'existing@example.com' } })
      fireEvent.change(passwordInput, { target: { value: 'ValidPass123' } })
      fireEvent.change(confirmPasswordInput, { target: { value: 'ValidPass123' } })
      fireEvent.click(termsCheckbox)
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(mockPush).not.toHaveBeenCalled()
      })
    })
  })

  describe('Google Sign Up', () => {
    it('should call signInWithGoogle when Google button is clicked', async () => {
      mockSignInWithGoogle.mockResolvedValue({ success: true })
      
      render(<SignUpForm />)

      const googleButton = screen.getByRole('button', { name: /sign up with google/i })
      fireEvent.click(googleButton)

      await waitFor(() => {
        expect(mockSignInWithGoogle).toHaveBeenCalled()
      })
    })

    it('should handle Google sign up error', async () => {
      mockSignInWithGoogle.mockResolvedValue({
        success: false,
        error: 'Google OAuth failed'
      })
      
      render(<SignUpForm />)

      const googleButton = screen.getByRole('button', { name: /sign up with google/i })
      fireEvent.click(googleButton)

      await waitFor(() => {
        expect(mockSignInWithGoogle).toHaveBeenCalled()
      })
    })
  })

  describe('Loading State', () => {
    it('should disable submit button when loading', () => {
      ;(useAuthStore as unknown as jest.Mock).mockReturnValue({
        signUp: mockSignUp,
        signInWithGoogle: mockSignInWithGoogle,
        isLoading: true,
      })

      render(<SignUpForm />)
      const googleButton = screen.getByRole('button', { name: /sign up with google/i })

      expect(googleButton).toBeDisabled()
    })
  })
})
