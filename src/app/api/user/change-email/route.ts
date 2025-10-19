import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import type { Database } from '@/types/supabase'
import { getAPIUser } from '@/lib/auth-helpers'

/**
 * POST /api/user/change-email - Change user email address
 *
 * Initiates email change process by sending verification emails to both
 * the current and new email addresses. User must verify both to complete the change.
 * Requires authentication.
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createServerClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll() {
            // No-op for API routes
          },
        },
      }
    )

    // Get authenticated user
    const { user, error: authError } = await getAPIUser(request)
    if (authError || !user) {
      return NextResponse.json({ error: authError || 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { newEmail } = body

    // Validation
    if (!newEmail || typeof newEmail !== 'string') {
      return NextResponse.json(
        { error: 'New email is required' },
        { status: 400 }
      )
    }

    const trimmedEmail = newEmail.trim()

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(trimmedEmail)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      )
    }

    if (trimmedEmail.toLowerCase() === user.email.toLowerCase()) {
      return NextResponse.json(
        { error: 'New email must be different from current email' },
        { status: 400 }
      )
    }

    // Update email - Supabase will send verification emails to both addresses
    const { error: updateError } = await supabase.auth.updateUser({
      email: trimmedEmail,
    })

    if (updateError) {
      console.error('Email update error:', updateError)

      // Handle specific error cases
      if (updateError.message.includes('already registered')) {
        return NextResponse.json(
          { error: 'This email is already registered to another account' },
          { status: 400 }
        )
      }

      return NextResponse.json(
        { error: 'Failed to update email' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Verification emails sent. Please check both your current and new email addresses to complete the change.'
    })

  } catch (error) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
