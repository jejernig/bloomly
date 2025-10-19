import { NextRequest, NextResponse } from 'next/server'
import { generateCaption } from '@/lib/openai-client'
import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/supabase'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { prompt, tone = 'professional', length = 'medium', userId, projectId } = body

    // Validate required parameters
    if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
      return NextResponse.json(
        { error: 'Prompt is required and must be a non-empty string' },
        { status: 400 }
      )
    }

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required for AI usage tracking' },
        { status: 401 }
      )
    }

    // Generate caption using GPT-4
    const result = await generateCaption({
      prompt,
      tone: tone as 'professional' | 'casual' | 'enthusiastic' | 'friendly' | 'luxury',
      length: length as 'short' | 'medium' | 'long',
    })

    // Track AI usage for billing (optional - requires Supabase setup)
    try {
      const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey)
      await supabase.from('ai_generations').insert({
        user_id: userId,
        project_id: projectId || null,
        generation_type: 'caption',
        model: result.model,
        tokens_used: result.tokensUsed,
        generation_time_ms: result.generationTime,
        created_at: new Date().toISOString(),
      })
    } catch (trackingError) {
      // Log but don't fail the request if tracking fails
      console.error('Failed to track AI usage:', trackingError)
    }

    return NextResponse.json({
      success: true,
      caption: result.caption,
      model: result.model,
      tokensUsed: result.tokensUsed,
      generationTime: result.generationTime,
    })
  } catch (error: any) {
    console.error('Caption generation error:', error)

    // Handle specific OpenAI errors
    if (error.message?.includes('rate limit')) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again in a few moments.' },
        { status: 429 }
      )
    }

    if (error.message?.includes('authentication') || error.message?.includes('API key')) {
      return NextResponse.json(
        { error: 'AI service configuration error. Please contact support.' },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Failed to generate caption. Please try again.' },
      { status: 500 }
    )
  }
}
