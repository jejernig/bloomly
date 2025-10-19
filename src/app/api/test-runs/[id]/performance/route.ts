/**
 * Performance Metrics API
 * GET /api/test-runs/[id]/performance - Get performance metrics for a test run
 */

import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

type RouteParams = {
  params: {
    id: string
  }
}

/**
 * GET /api/test-runs/[id]/performance
 * Get performance metrics for a test run with summary statistics
 * Supports filtering by metric_type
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
    const metric_type = searchParams.get('metric_type')

    // Build query
    let query = supabase
      .from('performance_metrics')
      .select('*')
      .eq('test_run_id', id)

    // Apply filter
    if (metric_type) {
      const validMetricTypes = [
        'lcp',
        'fid',
        'cls',
        'ttfb',
        'inp',
        'page_load',
        'canvas_load',
        'api_response',
      ]
      if (!validMetricTypes.includes(metric_type)) {
        return NextResponse.json(
          {
            error: 'Bad Request',
            message: `Invalid metric_type. Must be one of: ${validMetricTypes.join(', ')}`,
          },
          { status: 400 }
        )
      }
      query = query.eq('metric_type', metric_type)
    }

    query = query.order('recorded_at', { ascending: true })

    // Execute query
    const { data, error } = await query

    if (error) {
      console.error('Error fetching performance metrics:', error)
      return NextResponse.json(
        { error: 'Internal Server Error', message: error.message },
        { status: 500 }
      )
    }

    // Calculate summary statistics
    // Note: Type assertion needed until performance_metrics table exists in database
    const metrics = (data || []) as Array<{
      metric_type: string;
      value: number;
      passed: boolean;
      [key: string]: any;
    }>
    const lcpMetrics = metrics.filter((m) => m.metric_type === 'lcp')
    const fidMetrics = metrics.filter((m) => m.metric_type === 'fid')
    const clsMetrics = metrics.filter((m) => m.metric_type === 'cls')

    const avgLCP =
      lcpMetrics.length > 0
        ? lcpMetrics.reduce((sum, m) => sum + m.value, 0) / lcpMetrics.length
        : null

    const avgFID =
      fidMetrics.length > 0
        ? fidMetrics.reduce((sum, m) => sum + m.value, 0) / fidMetrics.length
        : null

    const avgCLS =
      clsMetrics.length > 0
        ? clsMetrics.reduce((sum, m) => sum + m.value, 0) / clsMetrics.length
        : null

    const passedCount = metrics.filter((m) => m.passed).length
    const passRate = metrics.length > 0 ? passedCount / metrics.length : 0

    return NextResponse.json({
      data: metrics,
      summary: {
        avgLCP,
        avgFID,
        avgCLS,
        passRate,
      },
    })
  } catch (error) {
    console.error('Error in GET /api/test-runs/[id]/performance:', error)
    return NextResponse.json(
      { error: 'Internal Server Error', message: 'An unexpected error occurred' },
      { status: 500 }
    )
  }
}
