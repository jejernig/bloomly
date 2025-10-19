import { NextRequest, NextResponse } from 'next/server'
import { generateImage } from '@/lib/openai-client'
import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/supabase'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { prompt, size = '1024x1024', quality = 'standard', style = 'vivid', userId, projectId } = body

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

    // Generate image using DALL-E 3
    const result = await generateImage({
      prompt,
      size: size as '1024x1024' | '1792x1024' | '1024x1792',
      quality: quality as 'standard' | 'hd',
      style: style as 'vivid' | 'natural',
    })

    // Track AI usage for billing (optional - requires Supabase setup)
    try {
      const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey)
      await supabase.from('ai_generations').insert({
        user_id: userId,
        project_id: projectId || null,
        generation_type: 'image',
        model: result.model,
        tokens_used: 0, // DALL-E doesn't use tokens
        generation_time_ms: result.generationTime,
        created_at: new Date().toISOString(),
      })
    } catch (trackingError) {
      // Log but don't fail the request if tracking fails
      console.error('Failed to track AI usage:', trackingError)
    }

    return NextResponse.json({
      success: true,
      imageUrl: result.imageUrl,
      revisedPrompt: result.revisedPrompt,
      model: result.model,
      generationTime: result.generationTime,
    })
  } catch (error: any) {
    console.error('Image generation error:', error)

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

    if (error.message?.includes('content policy')) {
      return NextResponse.json(
        { error: 'Image prompt violates content policy. Please try a different description.' },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Failed to generate image. Please try again.' },
      { status: 500 }
    )
  }
}
