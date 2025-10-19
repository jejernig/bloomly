/**
 * OpenAI API Client
 *
 * Handles AI-powered caption and image generation using OpenAI's GPT-4 and DALL-E 3.
 *
 * Features:
 * - Caption generation with tone and length control
 * - Image generation with quality and size options
 * - Timeout handling and error recovery
 * - Input validation and user-friendly error messages
 *
 * @see https://platform.openai.com/docs/api-reference
 */

import OpenAI from 'openai'
import { logger } from './logger'

// Environment variables
const OPENAI_API_KEY = process.env.OPENAI_API_KEY
const OPENAI_ORG_ID = process.env.OPENAI_ORG_ID

// Lazy-initialized OpenAI client
let openai: OpenAI | null = null

/**
 * Get or create OpenAI client instance
 */
function getClient(): OpenAI {
  if (!openai) {
    if (!OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY environment variable is required')
    }

    openai = new OpenAI({
      apiKey: OPENAI_API_KEY,
      organization: OPENAI_ORG_ID,
    })
  }

  return openai
}

// API Configuration
const CAPTION_MODEL = 'gpt-4'
const IMAGE_MODEL = 'dall-e-3'

/**
 * Caption Generation Parameters
 */
export interface CaptionGenerationParams {
  prompt: string
  tone: 'professional' | 'casual' | 'enthusiastic' | 'friendly' | 'luxury'
  length: 'short' | 'medium' | 'long'
}

/**
 * Caption Generation Result
 */
export interface CaptionGenerationResult {
  caption: string
  model: string
  tokensUsed: number
  generationTime: number
}

/**
 * Image Generation Parameters
 */
export interface ImageGenerationParams {
  prompt: string
  size: '1024x1024' | '1792x1024' | '1024x1792'
  quality: 'standard' | 'hd'
  style?: 'vivid' | 'natural'
}

/**
 * Image Generation Result
 */
export interface ImageGenerationResult {
  imageUrl: string
  revisedPrompt?: string
  generationTime: number
}

/**
 * Get tone instruction for caption generation
 */
function getToneInstruction(tone: CaptionGenerationParams['tone']): string {
  const toneInstructions = {
    professional: 'Use a professional, polished tone suitable for business communication.',
    casual: 'Use a casual, relaxed tone as if talking to a friend.',
    enthusiastic: 'Use an enthusiastic, energetic tone with emojis and excitement.',
    friendly: 'Use a warm, friendly tone that feels approachable and welcoming.',
    luxury: 'Use a luxury, elegant, sophisticated tone that conveys exclusivity and refinement.',
  }
  return toneInstructions[tone]
}

/**
 * Get length instruction for caption generation
 */
function getLengthInstruction(length: CaptionGenerationParams['length']): string {
  const lengthInstructions = {
    short: 'Keep it brief - 50-100 characters maximum.',
    medium: 'Use 2-3 sentences - 100-150 characters.',
    long: 'Write 3-5 sentences with more detail - 150-200 characters.',
  }
  return lengthInstructions[length]
}

/**
 * Validate caption generation parameters
 */
function validateCaptionParams(params: CaptionGenerationParams): void {
  if (!params.prompt || params.prompt.trim() === '') {
    throw new Error('Prompt is required for caption generation')
  }
}

/**
 * Validate image generation parameters
 */
function validateImageParams(params: ImageGenerationParams): void {
  if (!params.prompt || params.prompt.trim() === '') {
    throw new Error('Prompt is required for image generation')
  }

  const validSizes = ['1024x1024', '1792x1024', '1024x1792']
  if (!validSizes.includes(params.size)) {
    throw new Error(`Invalid size. Supported sizes: ${validSizes.join(', ')}`)
  }

  const validQualities = ['standard', 'hd']
  if (!validQualities.includes(params.quality)) {
    throw new Error(`Invalid quality. Supported qualities: ${validQualities.join(', ')}`)
  }
}

/**
 * Convert OpenAI errors to user-friendly messages
 */
function getUserFriendlyError(error: any): string {
  if (error.status === 429) {
    return 'Rate limit exceeded. Please try again later or upgrade your plan.'
  }

  if (error.status === 401) {
    return 'Authentication error: Invalid API key'
  }

  if (error.status === 400 && error.error?.code === 'content_policy_violation') {
    return 'Content policy violation: Inappropriate content detected'
  }

  if (error.status >= 500) {
    return 'Server temporarily unavailable. Please try again in a moment.'
  }

  if (error.message?.toLowerCase().includes('network')) {
    return 'Network request failed. Please check your connection.'
  }

  return error.message || 'An unexpected error occurred'
}

/**
 * Generate Instagram caption using GPT-4
 *
 * @param params - Caption generation parameters
 * @returns Caption generation result with metadata
 * @throws Error if generation fails or validation fails
 */
export async function generateCaption(params: CaptionGenerationParams): Promise<CaptionGenerationResult> {
  const startTime = Date.now()

  // Validate parameters
  validateCaptionParams(params)

  logger.info('Generating caption with GPT-4', { prompt: params.prompt.substring(0, 50) + '...', tone: params.tone, length: params.length })

  try {
    const systemPrompt = `You are an expert Instagram caption writer for fashion boutiques. ${getToneInstruction(params.tone)} ${getLengthInstruction(params.length)} Include relevant hashtags at the end.`

    const client = getClient()
    const response = await client.chat.completions.create({
      model: CAPTION_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: params.prompt },
      ],
      temperature: 0.7,
      max_tokens: 300,
    })

    const caption = response.choices[0]?.message?.content?.trim()

    if (!caption) {
      throw new Error('No caption generated by GPT-4')
    }

    const generationTime = Date.now() - startTime
    const tokensUsed = response.usage?.total_tokens || 0

    logger.info('Caption generated successfully', { captionLength: caption.length, tokensUsed, generationTime })

    return {
      caption,
      model: CAPTION_MODEL,
      tokensUsed,
      generationTime,
    }
  } catch (error: any) {
    logger.error('Failed to generate caption', { error })
    const friendlyMessage = getUserFriendlyError(error)
    throw new Error(friendlyMessage)
  }
}

/**
 * Generate image using DALL-E 3
 *
 * @param params - Image generation parameters
 * @returns Image generation result with URL and metadata
 * @throws Error if generation fails or validation fails
 */
export async function generateImage(params: ImageGenerationParams): Promise<ImageGenerationResult> {
  const startTime = Date.now()

  // Validate parameters
  validateImageParams(params)

  logger.info('Generating image with DALL-E 3', { prompt: params.prompt.substring(0, 50) + '...', size: params.size, quality: params.quality })

  try {
    const enhancedPrompt = `Fashion boutique Instagram post: ${params.prompt}. Professional product photography style, clean background, high quality, commercial fashion photography.`

    const client = getClient()
    const response = await client.images.generate({
      model: IMAGE_MODEL,
      prompt: enhancedPrompt,
      n: 1,
      size: params.size,
      quality: params.quality,
      style: params.style,
    })

    if (!response.data || response.data.length === 0) {
      throw new Error('No image data returned from DALL-E 3')
    }

    const imageUrl = response.data[0]?.url

    if (!imageUrl) {
      throw new Error('No image generated by DALL-E 3 - missing image URL in response')
    }

    const generationTime = Date.now() - startTime
    const revisedPrompt = response.data[0]?.revised_prompt

    logger.info('Image generated successfully', { imageUrl: imageUrl.substring(0, 50) + '...', generationTime })

    return {
      imageUrl,
      revisedPrompt,
      generationTime,
    }
  } catch (error: any) {
    logger.error('Failed to generate image', { error })
    const friendlyMessage = getUserFriendlyError(error)
    throw new Error(friendlyMessage)
  }
}
