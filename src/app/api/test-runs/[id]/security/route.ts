/**
 * Security Findings API
 * GET /api/test-runs/[id]/security - Get security findings for a test run
 */

import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

type RouteParams = {
  params: {
    id: string
  }
}

/**
 * GET /api/test-runs/[id]/security
 * Get security findings for a test run with summary statistics
 * Supports filtering by severity and status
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
    const severity = searchParams.get('severity')
    const status = searchParams.get('status')

    // Build query
    let query = supabase
      .from('security_findings')
      .select('*')
      .eq('test_run_id', id)

    // Apply filters
    if (severity) {
      const validSeverities = ['critical', 'high', 'medium', 'low', 'info']
      if (!validSeverities.includes(severity)) {
        return NextResponse.json(
          {
            error: 'Bad Request',
            message: `Invalid severity. Must be one of: ${validSeverities.join(', ')}`,
          },
          { status: 400 }
        )
      }
      query = query.eq('severity', severity)
    }

    if (status) {
      const validStatuses = [
        'open',
        'in_progress',
        'fixed',
        'accepted_risk',
        'false_positive',
      ]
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

    query = query.order('created_at', { ascending: true })

    // Execute query
    const { data, error } = await query

    if (error) {
      console.error('Error fetching security findings:', error)
      return NextResponse.json(
        { error: 'Internal Server Error', message: error.message },
        { status: 500 }
      )
    }

    // Calculate summary statistics
    // Note: Type assertion needed until security_findings table exists in database
    const findings = (data || []) as Array<{ severity: string; [key: string]: any }>
    const totalFindings = findings.length
    const criticalCount = findings.filter((f) => f.severity === 'critical').length
    const highCount = findings.filter((f) => f.severity === 'high').length
    const mediumCount = findings.filter((f) => f.severity === 'medium').length
    const lowCount = findings.filter((f) => f.severity === 'low').length

    return NextResponse.json({
      data: findings,
      summary: {
        totalFindings,
        criticalCount,
        highCount,
        mediumCount,
        lowCount,
      },
    })
  } catch (error) {
    console.error('Error in GET /api/test-runs/[id]/security:', error)
    return NextResponse.json(
      { error: 'Internal Server Error', message: 'An unexpected error occurred' },
      { status: 500 }
    )
  }
}
