import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import type { Database } from '@/types/supabase'
import { getAPIUser } from '@/lib/auth-helpers'

/**
 * POST /api/projects/[id]/restore - Restore soft-deleted project
 *
 * Restores a project that was soft-deleted within the grace period.
 * Sets deleted_at back to null to make the project active again.
 */
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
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
    const projectId = params.id

    // Get authenticated user
    const { user, error: authError } = await getAPIUser(request)
    if (authError || !user) {
      return NextResponse.json({ error: authError || 'Unauthorized' }, { status: 401 })
    }

    // Restore project by setting deleted_at back to null
    const { data: project, error } = await supabase
      .from('projects')
      // @ts-ignore - Database type has incomplete Update type for projects table
      .update({
        deleted_at: null,
        updatedAt: new Date().toISOString(),
      })
      .eq('id', projectId)
      .eq('user_id', user.id)
      .not('deleted_at', 'is', null) // Only restore if currently deleted
      .select()
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Project not found or not deleted' }, { status: 404 })
      }
      console.error('Database error:', error)
      return NextResponse.json({ error: 'Failed to restore project' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Project restored successfully',
      data: project,
    })

  } catch (error) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
