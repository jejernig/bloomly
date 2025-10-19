/**
 * Test Runs API
 * POST /api/test-runs - Create test run (service role only)
 * GET /api/test-runs - List test runs with filtering
 */

import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { supabaseAdmin } from '@/lib/supabase-admin'

/**
 * POST /api/test-runs
 * Create a new test run record (CI/CD only)
 * Requires service_role authorization
 */
export async function POST(request: NextRequest) {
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

    // Parse request body
    const body = await request.json()

    // Validate required fields
    const { run_id, branch, commit_sha, environment, test_type } = body
    if (!run_id || !branch || !commit_sha || !environment || !test_type) {
      return NextResponse.json(
        {
          error: 'Bad Request',
          message: 'Missing required fields: run_id, branch, commit_sha, environment, test_type',
        },
        { status: 400 }
      )
    }

    // Validate commit_sha format (40 hex characters)
    if (!/^[a-f0-9]{40}$/.test(commit_sha)) {
      return NextResponse.json(
        {
          error: 'Bad Request',
          message: 'Invalid commit_sha format (must be 40 hex characters)',
        },
        { status: 400 }
      )
    }

    // Validate enum fields
    const validEnvironments = ['development', 'staging', 'production']
    const validTestTypes = ['unit', 'e2e', 'integration', 'full_suite']

    if (!validEnvironments.includes(environment)) {
      return NextResponse.json(
        {
          error: 'Bad Request',
          message: `Invalid environment. Must be one of: ${validEnvironments.join(', ')}`,
        },
        { status: 400 }
      )
    }

    if (!validTestTypes.includes(test_type)) {
      return NextResponse.json(
        {
          error: 'Bad Request',
          message: `Invalid test_type. Must be one of: ${validTestTypes.join(', ')}`,
        },
        { status: 400 }
      )
    }

    // Create test run
    // Note: Type assertion needed until test_runs table exists in database
    const { data, error } = await supabaseAdmin
      .from('test_runs')
      .insert({
        run_id,
        branch,
        commit_sha,
        environment,
        test_type,
        started_at: new Date().toISOString(),
        status: 'running',
        total_tests: 0,
        passed_tests: 0,
        failed_tests: 0,
        skipped_tests: 0,
        triggered_by: body.triggered_by || null,
        metadata: body.metadata || {},
      } as any)
      .select()
      .single()

    if (error) {
      console.error('Error creating test run:', error)
      return NextResponse.json(
        { error: 'Internal Server Error', message: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    console.error('Error in POST /api/test-runs:', error)
    return NextResponse.json(
      { error: 'Internal Server Error', message: 'An unexpected error occurred' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/test-runs
 * List test runs with pagination and filtering
 * Requires authentication
 */
export async function GET(request: NextRequest) {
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

    // Parse query parameters
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100)
    const status = searchParams.get('status')
    const branch = searchParams.get('branch')
    const test_type = searchParams.get('test_type')
    const date_from = searchParams.get('date_from')
    const date_to = searchParams.get('date_to')

    // Validate pagination
    if (page < 1 || pageSize < 1) {
      return NextResponse.json(
        { error: 'Bad Request', message: 'Invalid pagination parameters' },
        { status: 400 }
      )
    }

    // Build query
    let query = supabase.from('test_runs').select('*', { count: 'exact' })

    // Apply filters
    if (status) {
      const validStatuses = ['running', 'passed', 'failed', 'cancelled']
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

    if (branch) {
      query = query.eq('branch', branch)
    }

    if (test_type) {
      const validTestTypes = ['unit', 'e2e', 'integration', 'full_suite']
      if (!validTestTypes.includes(test_type)) {
        return NextResponse.json(
          {
            error: 'Bad Request',
            message: `Invalid test_type. Must be one of: ${validTestTypes.join(', ')}`,
          },
          { status: 400 }
        )
      }
      query = query.eq('test_type', test_type)
    }

    if (date_from) {
      query = query.gte('started_at', date_from)
    }

    if (date_to) {
      query = query.lte('started_at', date_to)
    }

    // Apply pagination
    const start = (page - 1) * pageSize
    const end = start + pageSize - 1
    query = query.range(start, end).order('started_at', { ascending: false })

    // Execute query
    const { data, error, count } = await query

    if (error) {
      console.error('Error fetching test runs:', error)
      return NextResponse.json(
        { error: 'Internal Server Error', message: error.message },
        { status: 500 }
      )
    }

    // Calculate total pages
    const totalPages = count ? Math.ceil(count / pageSize) : 0

    return NextResponse.json({
      data: data || [],
      pagination: {
        page,
        pageSize,
        totalCount: count || 0,
        totalPages,
      },
    })
  } catch (error) {
    console.error('Error in GET /api/test-runs:', error)
    return NextResponse.json(
      { error: 'Internal Server Error', message: 'An unexpected error occurred' },
      { status: 500 }
    )
  }
}
