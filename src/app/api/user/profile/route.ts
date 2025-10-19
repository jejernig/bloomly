import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import type { Database } from '@/types/supabase'
import { getAPIUser } from '@/lib/auth-helpers'

/**
 * PUT /api/user/profile - Update user profile
 *
 * Updates user profile information including full name.
 * Validates authentication and ensures users can only update their own profile.
 */
export async function PUT(request: NextRequest) {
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
    const { fullName, avatarUrl } = body

    // Validation
    if (fullName !== undefined && typeof fullName !== 'string') {
      return NextResponse.json(
        { error: 'Full name must be a string' },
        { status: 400 }
      )
    }

    if (fullName && fullName.trim().length === 0) {
      return NextResponse.json(
        { error: 'Full name cannot be empty' },
        { status: 400 }
      )
    }

    if (fullName && fullName.trim().length > 100) {
      return NextResponse.json(
        { error: 'Full name must be 100 characters or less' },
        { status: 400 }
      )
    }

    if (avatarUrl !== undefined && typeof avatarUrl !== 'string') {
      return NextResponse.json(
        { error: 'Avatar URL must be a string' },
        { status: 400 }
      )
    }

    if (avatarUrl && avatarUrl.trim().length > 500) {
      return NextResponse.json(
        { error: 'Avatar URL must be 500 characters or less' },
        { status: 400 }
      )
    }

    // Build update object
    const updateData: any = {}

    if (fullName !== undefined) {
      updateData.full_name = fullName.trim()
    }

    if (avatarUrl !== undefined) {
      updateData.avatar_url = avatarUrl.trim()
    }

    // Update user profile
    const { data: profile, error } = await supabase
      .from('users')
      // @ts-ignore - Database type may have incomplete Update type for users table
      .update(updateData)
      .eq('id', user.id)
      .select('id, email, full_name, avatar_url, subscription_tier')
      .single()

    if (error) {
      console.error('Database error:', error)
      return NextResponse.json(
        { error: 'Failed to update profile' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        id: profile.id,
        email: profile.email,
        fullName: profile.full_name || undefined,
        avatarUrl: profile.avatar_url || undefined,
        subscriptionTier: profile.subscription_tier as 'free' | 'professional' | 'enterprise'
      },
      message: 'Profile updated successfully'
    })

  } catch (error) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}