/**
 * AI Store
 *
 * Zustand store for managing AI-powered content generation with OpenAI.
 *
 * Features:
 * - Caption generation with GPT-4
 * - Image generation with DALL-E 3
 * - Usage quota management by subscription tier
 * - Regeneration without quota penalty (within 5 minutes)
 * - Error handling with user-friendly messages
 * - State persistence with localStorage
 *
 * Covers: AI content generation, quota tracking, usage analytics
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  generateCaption as generateCaptionAPI,
  generateImage as generateImageAPI,
  type CaptionGenerationParams,
  type ImageGenerationParams,
} from '@/lib/openai-client'
import { logger } from '@/lib/logger'

/**
 * Subscription Tier
 */
export type SubscriptionTier = 'free' | 'professional' | 'enterprise'

/**
 * Generation Type
 */
export type GenerationType = 'caption' | 'image'

/**
 * Last Generation Record
 */
export interface LastGeneration {
  type: GenerationType
  result: string
  timestamp: number
}

/**
 * Store State
 */
interface AIStoreState {
  // Subscription and quota
  tier: SubscriptionTier
  totalQuota: number
  remainingQuota: number
  usageCount: number

  // Generation state
  isGenerating: boolean
  lastGeneration: LastGeneration | null
  lastGenerationParams: (CaptionGenerationParams | ImageGenerationParams) | null
  error: string | null
}

/**
 * Store Actions
 */
interface AIStoreActions {
  // Caption generation
  generateCaption: (params: CaptionGenerationParams) => Promise<string>
  regenerateCaption: () => Promise<string>

  // Image generation
  generateImage: (params: ImageGenerationParams) => Promise<string>
  regenerateImage: () => Promise<string>

  // Quota management
  initializeQuota: (tier: SubscriptionTier) => void
  getRemainingQuotaMessage: () => string

  // Error handling
  getUserFriendlyError: (error: unknown) => string

  // Utilities
  resetStore: () => void
}

/**
 * Combined store type
 */
type AIStore = AIStoreState & AIStoreActions

/**
 * Get quota limits by subscription tier
 */
function getQuotaLimits(tier: SubscriptionTier): number {
  const quotaLimits = {
    free: 5,
    professional: 100,
    enterprise: Infinity,
  }
  return quotaLimits[tier]
}

/**
 * Initial state
 */
const initialState: AIStoreState = {
  tier: 'free',
  totalQuota: 5,
  remainingQuota: 5,
  usageCount: 0,
  isGenerating: false,
  lastGeneration: null,
  lastGenerationParams: null,
  error: null,
}

/**
 * Regeneration time window (5 minutes)
 */
const REGENERATION_WINDOW = 5 * 60 * 1000 // 5 minutes in milliseconds

/**
 * AI Store
 *
 * @example
 * ```typescript
 * const { generateCaption, remainingQuota } = useAIStore()
 *
 * // Generate caption
 * const caption = await generateCaption({
 *   prompt: 'Summer fashion collection with floral dresses',
 *   tone: 'enthusiastic',
 *   length: 'medium'
 * })
 *
 * // Check remaining quota
 * console.log(`Remaining: ${remainingQuota}`)
 * ```
 */
export const useAIStore = create<AIStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      /**
       * Initialize quota based on subscription tier and custom quota amount
       *
       * @param tier - Subscription tier
       * @param customQuota - Custom quota amount (optional, uses tier defaults if not provided)
       */
      initializeQuota: (tier: SubscriptionTier, customQuota?: number) => {
        const totalQuota = customQuota !== undefined ? customQuota : getQuotaLimits(tier)
        logger.info('Initializing AI quota', { tier, totalQuota })

        set({
          tier,
          totalQuota,
          remainingQuota: totalQuota,
          usageCount: 0,
        })
      },

      /**
       * Check if regeneration is allowed without quota deduction
       *
       * @param type - Generation type to check
       * @returns True if regeneration is allowed
       */
      isRegenerationAllowed: (type: GenerationType): boolean => {
        const { lastGeneration } = get()

        if (!lastGeneration || lastGeneration.type !== type) {
          return false
        }

        const timeSinceGeneration = Date.now() - lastGeneration.timestamp
        return timeSinceGeneration < REGENERATION_WINDOW
      },

      /**
       * Deduct quota after successful generation
       *
       * @returns True if quota was deducted, false if no quota available
       */
      deductQuota: (): boolean => {
        const { remainingQuota, tier, usageCount } = get()

        // Enterprise has unlimited quota
        if (tier === 'enterprise') {
          set({ usageCount: usageCount + 1 })
          return true
        }

        // Check if quota available
        if (remainingQuota <= 0) {
          set({ error: 'Generation quota exhausted. Please upgrade your plan or wait for quota reset.' })
          return false
        }

        // Deduct quota
        set({
          remainingQuota: remainingQuota - 1,
          usageCount: usageCount + 1,
        })

        logger.info('Quota deducted', { remainingQuota: remainingQuota - 1, usageCount: usageCount + 1 })

        return true
      },

      /**
       * Generate Instagram caption using GPT-4
       *
       * @param params - Caption generation parameters
       * @returns Generated caption text
       */
      generateCaption: async (params: CaptionGenerationParams) => {
        const state = get()

        // Prevent concurrent generation
        if (state.isGenerating) {
          logger.warn('Generation already in progress')
          throw new Error('Generation already in progress')
        }

        // Check quota
        if (state.remainingQuota <= 0 && state.tier !== 'enterprise') {
          const errorMessage = 'Generation quota exhausted. Please upgrade your plan or wait for quota reset.'
          set({ error: errorMessage })
          throw new Error(errorMessage)
        }

        set({ isGenerating: true, error: null })

        try {
          logger.info('Generating caption', { params })

          // Generate caption
          const result = await generateCaptionAPI(params)
          const caption = result.caption

          // Deduct quota
          const quotaDeducted = (get() as any).deductQuota()
          if (!quotaDeducted) {
            throw new Error('Failed to deduct quota')
          }

          // Update last generation
          set({
            isGenerating: false,
            lastGeneration: {
              type: 'caption',
              result: caption,
              timestamp: Date.now(),
            },
            lastGenerationParams: params,
          })

          logger.info('Caption generated successfully', { captionLength: caption.length })

          return caption
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to generate caption'
          logger.error('Failed to generate caption', { error })

          set({
            isGenerating: false,
            error: errorMessage,
          })

          throw error
        }
      },

      /**
       * Regenerate last caption without deducting quota
       *
       * Only allowed within 5 minutes of last generation.
       *
       * @returns Regenerated caption text
       */
      regenerateCaption: async () => {
        const state = get()

        // Verify regeneration is allowed
        if (!(get() as any).isRegenerationAllowed('caption')) {
          throw new Error('Regeneration not allowed. Generate a new caption instead.')
        }

        if (!state.lastGenerationParams) {
          throw new Error('No previous caption generation found')
        }

        set({ isGenerating: true, error: null })

        try {
          logger.info('Regenerating caption without quota deduction')

          // Regenerate using same parameters
          const result = await generateCaptionAPI(state.lastGenerationParams as CaptionGenerationParams)
          const caption = result.caption

          // Update last generation (no quota deduction)
          set({
            isGenerating: false,
            lastGeneration: {
              type: 'caption',
              result: caption,
              timestamp: Date.now(),
            },
            // Keep the same params for further regenerations
          })

          logger.info('Caption regenerated successfully')

          return caption
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to regenerate caption'
          logger.error('Failed to regenerate caption', { error })

          set({
            isGenerating: false,
            error: errorMessage,
          })

          throw error
        }
      },

      /**
       * Generate image using DALL-E 3
       *
       * @param params - Image generation parameters
       * @returns URL of generated image
       */
      generateImage: async (params: ImageGenerationParams) => {
        const state = get()

        // Prevent concurrent generation
        if (state.isGenerating) {
          logger.warn('Generation already in progress')
          throw new Error('Generation already in progress')
        }

        // Check quota
        if (state.remainingQuota <= 0 && state.tier !== 'enterprise') {
          const errorMessage = 'Generation quota exhausted. Please upgrade your plan or wait for quota reset.'
          set({ error: errorMessage })
          throw new Error(errorMessage)
        }

        set({ isGenerating: true, error: null })

        try {
          logger.info('Generating image', { params })

          // Generate image
          const result = await generateImageAPI(params)
          const imageUrl = result.imageUrl

          // Deduct quota
          const quotaDeducted = (get() as any).deductQuota()
          if (!quotaDeducted) {
            throw new Error('Failed to deduct quota')
          }

          // Update last generation
          set({
            isGenerating: false,
            lastGeneration: {
              type: 'image',
              result: imageUrl,
              timestamp: Date.now(),
            },
            lastGenerationParams: params,
          })

          logger.info('Image generated successfully', { imageUrl: imageUrl.substring(0, 50) + '...' })

          return imageUrl
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to generate image'
          logger.error('Failed to generate image', { error })

          set({
            isGenerating: false,
            error: errorMessage,
          })

          throw error
        }
      },

      /**
       * Regenerate last image without deducting quota
       *
       * Only allowed within 5 minutes of last generation.
       *
       * @returns URL of regenerated image
       */
      regenerateImage: async () => {
        const state = get()

        // Verify regeneration is allowed
        if (!(get() as any).isRegenerationAllowed('image')) {
          throw new Error('Regeneration not allowed. Generate a new image instead.')
        }

        if (!state.lastGenerationParams) {
          throw new Error('No previous image generation found')
        }

        set({ isGenerating: true, error: null })

        try {
          logger.info('Regenerating image without quota deduction')

          // Regenerate using same parameters
          const result = await generateImageAPI(state.lastGenerationParams as ImageGenerationParams)
          const imageUrl = result.imageUrl

          // Update last generation (no quota deduction)
          set({
            isGenerating: false,
            lastGeneration: {
              type: 'image',
              result: imageUrl,
              timestamp: Date.now(),
            },
            // Keep the same params for further regenerations
          })

          logger.info('Image regenerated successfully')

          return imageUrl
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to regenerate image'
          logger.error('Failed to regenerate image', { error })

          set({
            isGenerating: false,
            error: errorMessage,
          })

          throw error
        }
      },

      /**
       * Get remaining quota message for UI display
       *
       * @returns User-friendly quota message
       */
      getRemainingQuotaMessage: () => {
        const { tier, remainingQuota, totalQuota } = get()

        if (tier === 'enterprise') {
          return 'Unlimited AI generations'
        }

        return `${remainingQuota} of ${totalQuota} AI generations remaining this month`
      },

      /**
       * Get user-friendly error message from current store error
       *
       * @returns User-friendly error message
       */
      getUserFriendlyError: () => {
        const { error } = get()

        if (!error) {
          return ''
        }

        const message = error.toLowerCase()

        // API key errors
        if (message.includes('api key') || message.includes('unauthorized')) {
          return 'API configuration error. Please contact support.'
        }

        // Rate limit errors
        if (message.includes('rate limit') || message.includes('quota')) {
          return 'Generation limit reached. Please try again later or upgrade your plan.'
        }

        // Timeout errors
        if (message.includes('timeout')) {
          return 'Generation took too long. Please try again.'
        }

        // Network errors
        if (message.includes('network') || message.includes('fetch')) {
          return 'Network error. Please check your connection and try again.'
        }

        // Content policy errors
        if (message.includes('content policy') || message.includes('safety')) {
          return 'Content violates safety guidelines. Please modify your prompt.'
        }

        // Return original message if no match
        return error
      },

      /**
       * Reset store to initial state
       */
      resetStore: () => {
        logger.info('Resetting AI store')
        set(initialState)
      },
    }),
    {
      name: 'ai-store',
      partialize: (state) => ({
        // Persist quota and usage data
        tier: state.tier,
        totalQuota: state.totalQuota,
        remainingQuota: state.remainingQuota,
        usageCount: state.usageCount,
        lastGeneration: state.lastGeneration,
        // Don't persist transient state
        // isGenerating and error are not persisted
      }),
    }
  )
)
