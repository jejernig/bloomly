import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { Project, CanvasState } from '@/types'
import type { Database } from '@/types/supabase'
import { getAPIUser, getUserUsage } from '@/lib/auth-helpers'
import { canPerformAction } from '@/lib/rbac'

// GET /api/projects - List user projects
export async function GET(request: NextRequest) {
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

    // Fetch user projects (exclude soft-deleted projects)
    const { data: projects, error } = await supabase
      .from('projects')
      .select('*')
      .eq('user_id', user.id)
      .is('deleted_at', null) // Only show active projects
      .order('updated_at', { ascending: false })

    if (error) {
      console.error('Database error:', error)
      return NextResponse.json({ error: 'Failed to fetch projects' }, { status: 500 })
    }

    return NextResponse.json({ 
      success: true, 
      data: projects,
      message: `Found ${projects?.length || 0} projects`
    })

  } catch (error) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' }, 
      { status: 500 }
    )
  }
}

// POST /api/projects - Create new project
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

    // Get authenticated user with subscription tier
    const { user, error: authError } = await getAPIUser(request)
    if (authError || !user) {
      return NextResponse.json({ error: authError || 'Unauthorized' }, { status: 401 })
    }

    // Get current usage
    const usage = await getUserUsage(user.id)

    // Check if user can create project based on tier limits
    const { allowed, reason, limit } = canPerformAction(
      user.subscriptionTier,
      'create_project',
      { projectsCount: usage.projectsCount }
    )

    if (!allowed) {
      return NextResponse.json(
        {
          error: reason || 'Project limit reached',
          limit,
          currentUsage: usage.projectsCount,
          subscriptionTier: user.subscriptionTier,
          upgradeRequired: true
        },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { title, description, canvasData, thumbnailUrl, tags = [] } = body

    // Validation
    if (!title || !canvasData) {
      return NextResponse.json(
        { error: 'Title and canvas data are required' },
        { status: 400 }
      )
    }

    // Create new project
    const projectData: Omit<Project, 'id' | 'createdAt' | 'updatedAt'> = {
      userId: user.id,
      title: title.trim(),
      description: description?.trim() || undefined,
      canvasData,
      thumbnailUrl: thumbnailUrl || undefined,
      templateId: undefined,
      isTemplate: false,
      tags: Array.isArray(tags) ? tags : []
    }

    const { data: project, error } = await supabase
      .from('projects')
      .insert(projectData as any)
      .select()
      .single()

    if (error) {
      console.error('Database error:', error)
      return NextResponse.json(
        { error: 'Failed to create project' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: project,
      message: 'Project created successfully'
    }, { status: 201 })

  } catch (error) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}