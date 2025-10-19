/**
 * Test Run Detail API
 * GET /api/test-runs/[id] - Get test run details with results and metrics
 * PATCH /api/test-runs/[id] - Update test run status
 * DELETE /api/test-runs/[id] - Delete test run
 */

import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { supabaseAdmin } from '@/lib/supabase-admin'

type RouteParams = {
  params: {
    id: string
  }
}

/**
 * GET /api/test-runs/[id]
 * Get detailed test run information with results and metrics
 * Requires authentication
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Check authentication
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'Missing authorization header' },
        { status: 401 }
      )
    }

    const token = authHeader.substring(7)

    // Verify JWT token with Supabase
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token)

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'Invalid token' },
        { status: 401 }
      )
    }

    const { id } = params

    // Validate UUID format
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        id
      )
    ) {
      return NextResponse.json(
        { error: 'Bad Request', message: 'Invalid test run ID format' },
        { status: 400 }
      )
    }

    // Fetch test run
    const { data: testRun, error: testRunError } = await supabase
      .from('test_runs')
      .select('*')
      .eq('id', id)
      .single()

    if (testRunError || !testRun) {
      return NextResponse.json(
        { error: 'Not Found', message: 'Test run not found' },
        { status: 404 }
      )
    }

    // Fetch test results
    const { data: results } = await supabase
      .from('test_results')
      .select('*')
      .eq('test_run_id', id)
      .order('created_at', { ascending: true })

    // Fetch test metrics (aggregated by page and category)
    const { data: metrics } = await supabase
      .from('test_metrics')
      .select('*')
      .eq('test_run_id', id)

    // Note: Type assertion needed until test_runs table exists in database
    return NextResponse.json({
      data: {
        ...(testRun as any),
        results: results || [],
        metrics: metrics || [],
      },
    })
  } catch (error) {
    console.error('Error in GET /api/test-runs/[id]:', error)
    return NextResponse.json(
      { error: 'Internal Server Error', message: 'An unexpected error occurred' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/test-runs/[id]
 * Update test run status and completion data
 * Requires service_role authorization
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    // Check authorization (service role required)
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'Missing authorization header' },
        { status: 401 }
      )
    }

    const token = authHeader.substring(7)
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (token !== serviceRoleKey) {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'Invalid service role key' },
        { status: 401 }
      )
    }

    const { id } = params

    // Validate UUID format
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        id
      )
    ) {
      return NextResponse.json(
        { error: 'Bad Request', message: 'Invalid test run ID format' },
        { status: 400 }
      )
    }

    // Parse request body
    const body = await request.json()
    const updateData: any = {}

    // Validate and build update object
    if (body.status) {
      const validStatuses = ['running', 'passed', 'failed', 'cancelled']
      if (!validStatuses.includes(body.status)) {
        return NextResponse.json(
          {
            error: 'Bad Request',
            message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
          },
          { status: 400 }
        )
      }
      updateData.status = body.status
    }

    if (body.completed_at) {
      updateData.completed_at = body.completed_at
    }

    if (typeof body.total_tests === 'number' && body.total_tests >= 0) {
      updateData.total_tests = body.total_tests
    }

    if (typeof body.passed_tests === 'number' && body.passed_tests >= 0) {
      updateData.passed_tests = body.passed_tests
    }

    if (typeof body.failed_tests === 'number' && body.failed_tests >= 0) {
      updateData.failed_tests = body.failed_tests
    }

    if (typeof body.skipped_tests === 'number' && body.skipped_tests >= 0) {
      updateData.skipped_tests = body.skipped_tests
    }

    if (typeof body.duration_ms === 'number' && body.duration_ms >= 0) {
      updateData.duration_ms = body.duration_ms
    }

    // Check if test run exists
    const { data: existingRun } = await supabaseAdmin
      .from('test_runs')
      .select('id')
      .eq('id', id)
      .single()

    if (!existingRun) {
      return NextResponse.json(
        { error: 'Not Found', message: 'Test run not found' },
        { status: 404 }
      )
    }

    // Update test run
    // Note: Type assertion needed until test_runs table exists in database
    const { data, error } = await (supabaseAdmin
      .from('test_runs') as any)
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Error updating test run:', error)
      return NextResponse.json(
        { error: 'Internal Server Error', message: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error('Error in PATCH /api/test-runs/[id]:', error)
    return NextResponse.json(
      { error: 'Internal Server Error', message: 'An unexpected error occurred' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/test-runs/[id]
 * Delete test run and all associated data
 * Requires service_role authorization
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    // Check authorization (service role required)
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'Missing authorization header' },
        { status: 401 }
      )
    }

    const token = authHeader.substring(7)
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (token !== serviceRoleKey) {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'Invalid service role key' },
        { status: 401 }
      )
    }

    const { id } = params

    // Validate UUID format
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        id
      )
    ) {
      return NextResponse.json(
        { error: 'Bad Request', message: 'Invalid test run ID format' },
        { status: 400 }
      )
    }

    // Check if test run exists
    const { data: existingRun } = await supabaseAdmin
      .from('test_runs')
      .select('id')
      .eq('id', id)
      .single()

    if (!existingRun) {
      return NextResponse.json(
        { error: 'Not Found', message: 'Test run not found' },
        { status: 404 }
      )
    }

    // Delete test run (cascade will delete related records)
    const { error } = await supabaseAdmin.from('test_runs').delete().eq('id', id)

    if (error) {
      console.error('Error deleting test run:', error)
      return NextResponse.json(
        { error: 'Internal Server Error', message: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({ message: 'Test run deleted successfully' })
  } catch (error) {
    console.error('Error in DELETE /api/test-runs/[id]:', error)
    return NextResponse.json(
      { error: 'Internal Server Error', message: 'An unexpected error occurred' },
      { status: 500 }
    )
  }
}
