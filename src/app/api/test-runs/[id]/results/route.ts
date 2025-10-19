/**
 * Test Results API
 * GET /api/test-runs/[id]/results - Get test results for a run
 * POST /api/test-runs/[id]/results - Create test result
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
 * GET /api/test-runs/[id]/results
 * Get all test results for a specific test run
 * Supports filtering by status and category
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

    // Check if test run exists
    const { data: testRun } = await supabase
      .from('test_runs')
      .select('id')
      .eq('id', id)
      .single()

    if (!testRun) {
      return NextResponse.json(
        { error: 'Not Found', message: 'Test run not found' },
        { status: 404 }
      )
    }

    // Parse query parameters
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const category = searchParams.get('category')

    // Build query
    let query = supabase
      .from('test_results')
      .select('*')
      .eq('test_run_id', id)

    // Apply filters
    if (status) {
      const validStatuses = ['passed', 'failed', 'skipped', 'flaky']
      if (!validStatuses.includes(status)) {
        return NextResponse.json(
          {
            error: 'Bad Request',
            message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
          },
          { status: 400 }
        )
      }
      query = query.eq('status', status)
    }

    if (category) {
      query = query.eq('test_category', category)
    }

    query = query.order('created_at', { ascending: true })

    // Execute query
    const { data, error } = await query

    if (error) {
      console.error('Error fetching test results:', error)
      return NextResponse.json(
        { error: 'Internal Server Error', message: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({ data: data || [] })
  } catch (error) {
    console.error('Error in GET /api/test-runs/[id]/results:', error)
    return NextResponse.json(
      { error: 'Internal Server Error', message: 'An unexpected error occurred' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/test-runs/[id]/results
 * Create a new test result for a test run
 * Requires service_role authorization
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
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
    const { data: testRun } = await supabaseAdmin
      .from('test_runs')
      .select('id')
      .eq('id', id)
      .single()

    if (!testRun) {
      return NextResponse.json(
        { error: 'Not Found', message: 'Test run not found' },
        { status: 404 }
      )
    }

    // Parse request body
    const body = await request.json()

    // Validate required fields
    const { test_file, test_name, status, duration_ms } = body
    if (!test_file || !test_name || !status || typeof duration_ms !== 'number') {
      return NextResponse.json(
        {
          error: 'Bad Request',
          message:
            'Missing required fields: test_file, test_name, status, duration_ms',
        },
        { status: 400 }
      )
    }

    // Validate status
    const validStatuses = ['passed', 'failed', 'skipped', 'flaky']
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        {
          error: 'Bad Request',
          message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
        },
        { status: 400 }
      )
    }

    // Validate duration_ms
    if (duration_ms < 1) {
      return NextResponse.json(
        { error: 'Bad Request', message: 'duration_ms must be at least 1' },
        { status: 400 }
      )
    }

    // Validate retry_count if provided
    if (
      body.retry_count !== undefined &&
      (body.retry_count < 0 || body.retry_count > 3)
    ) {
      return NextResponse.json(
        { error: 'Bad Request', message: 'retry_count must be between 0 and 3' },
        { status: 400 }
      )
    }

    // Create test result
    // Note: Type assertion needed until test_results table exists in database
    const { data, error } = await supabaseAdmin
      .from('test_results')
      .insert({
        test_run_id: id,
        test_file,
        test_name,
        test_category: body.test_category || null,
        status,
        duration_ms,
        error_message: body.error_message || null,
        error_stack: body.error_stack || null,
        retry_count: body.retry_count || 0,
        screenshots: body.screenshots || [],
        traces: body.traces || [],
        browser: body.browser || null,
        viewport: body.viewport || null,
      } as any)
      .select()
      .single()

    if (error) {
      console.error('Error creating test result:', error)
      return NextResponse.json(
        { error: 'Internal Server Error', message: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    console.error('Error in POST /api/test-runs/[id]/results:', error)
    return NextResponse.json(
      { error: 'Internal Server Error', message: 'An unexpected error occurred' },
      { status: 500 }
    )
  }
}
