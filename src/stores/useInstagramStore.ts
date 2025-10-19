/**
 * Instagram Store
 *
 * Zustand store for managing Instagram account connections and publishing.
 *
 * Features:
 * - Multiple Instagram account management
 * - OAuth connection flow
 * - Publishing posts with status tracking
 * - State persistence with localStorage
 * - Error handling and validation
 *
 * Covers: FR-044, FR-045, FR-046, FR-047, FR-048, FR-049, FR-050
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  connectInstagramAccount as connectInstagramAccountAPI,
  disconnectInstagramAccount as disconnectInstagramAccountAPI,
  publishToInstagram as publishToInstagramAPI,
  type InstagramAccount,
  type PublishParams,
  type PublishResult,
} from '@/lib/instagram-client'
import { logger } from '@/lib/logger'

/**
 * Publishing Status
 */
export type PublishingStatus = 'uploading' | 'processing' | 'publishing' | 'success' | 'error' | null

/**
 * Connected Instagram Account (store representation)
 */
export interface ConnectedInstagramAccount {
  id: string
  username: string
  profilePictureUrl?: string
  followersCount?: number
  accountType: 'business' | 'creator'
  accessToken?: string // Optional - may not be exposed to UI
  expiresAt?: number // Unix timestamp
}

/**
 * Store State
 */
interface InstagramStoreState {
  // Connected accounts
  connectedAccounts: ConnectedInstagramAccount[]

  // Connection state
  isConnecting: boolean

  // Publishing state
  isPublishing: boolean
  publishingStatus: PublishingStatus
  lastPublishedPost: PublishResult | null

  // Error state
  lastError: string | null
}

/**
 * Store Actions
 */
interface InstagramStoreActions {
  // Account management
  connectAccount: (code: string) => Promise<void>
  disconnectAccount: (accountId: string) => Promise<void>
  getAccount: (accountId: string) => ConnectedInstagramAccount | null
  isAccountConnected: (accountId: string) => boolean

  // Publishing
  publishPost: (params: Omit<PublishParams, 'accessToken'>) => Promise<void>
  setPublishingStatus: (status: PublishingStatus) => void

  // Utilities
  clearError: () => void
  reset: () => void

  // Computed properties
  accountCount: number
}

/**
 * Combined store type
 */
type InstagramStore = InstagramStoreState & InstagramStoreActions

/**
 * Initial state
 */
const initialState: InstagramStoreState = {
  connectedAccounts: [],
  isConnecting: false,
  isPublishing: false,
  publishingStatus: null,
  lastPublishedPost: null,
  lastError: null,
}

/**
 * Instagram Store
 *
 * @example
 * ```typescript
 * const { connectAccount, connectedAccounts, isConnecting } = useInstagramStore()
 *
 * // Connect Instagram account
 * await connectAccount('oauth-authorization-code')
 *
 * // Publish post
 * await publishPost({
 *   accountId: 'ig-account-id',
 *   imageUrl: 'https://example.com/design.jpg',
 *   caption: 'Check out our new collection! 🌸 #fashion'
 * })
 * ```
 */
export const useInstagramStore = create<InstagramStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      // Computed properties
      get accountCount() {
        return get().connectedAccounts.length
      },

      /**
       * Connect Instagram account via OAuth authorization code
       *
       * @param code - Authorization code from OAuth callback
       */
      connectAccount: async (code: string) => {
        const state = get()

        // Prevent concurrent connections
        if (state.isConnecting) {
          logger.warn('Connection already in progress')
          set({ lastError: 'Connection already in progress' })
          return
        }

        set({ isConnecting: true, lastError: null })

        try {
          logger.info('Connecting Instagram account', { code: code.substring(0, 10) + '...' })

          // Call Instagram API to exchange code for account info
          const account = await connectInstagramAccountAPI(code)

          // Check for duplicate account
          const existingAccount = state.connectedAccounts.find((acc) => acc.id === account.id)
          if (existingAccount) {
            logger.warn('Account already connected', { accountId: account.id })
            set({
              isConnecting: false,
              lastError: `Account @${account.username} is already connected`,
            })
            return
          }

          // Add account to connected accounts
          const newAccount: ConnectedInstagramAccount = {
            id: account.id,
            username: account.username,
            accountType: account.accountType as 'business' | 'creator',
            accessToken: account.accessToken,
            expiresAt: account.expiresAt,
          }

          set({
            connectedAccounts: [...state.connectedAccounts, newAccount],
            isConnecting: false,
          })

          logger.info('Instagram account connected successfully', {
            accountId: account.id,
            username: account.username,
          })
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to connect Instagram account'
          logger.error('Failed to connect Instagram account', { error })

          set({
            isConnecting: false,
            lastError: errorMessage,
          })
        }
      },

      /**
       * Disconnect Instagram account
       *
       * @param accountId - Instagram account ID to disconnect
       */
      disconnectAccount: async (accountId: string) => {
        const state = get()

        set({ lastError: null })

        try {
          logger.info('Disconnecting Instagram account', { accountId })

          // Find account to disconnect
          const account = state.connectedAccounts.find((acc) => acc.id === accountId)
          if (!account) {
            logger.warn('Account not found', { accountId })
            set({ lastError: 'Account not found' })
            return
          }

          // Call Instagram API to revoke access token
          if (account.accessToken) {
            await disconnectInstagramAccountAPI(accountId, account.accessToken)
          }

          // Remove account from connected accounts
          set({
            connectedAccounts: state.connectedAccounts.filter((acc) => acc.id !== accountId),
          })

          logger.info('Instagram account disconnected successfully', { accountId })
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to disconnect Instagram account'
          logger.error('Failed to disconnect Instagram account', { error })

          set({ lastError: errorMessage })
        }
      },

      /**
       * Publish post to Instagram
       *
       * Must complete within 10 seconds (FR-047).
       *
       * @param params - Publishing parameters (accountId, imageUrl, caption)
       */
      publishPost: async (params: Omit<PublishParams, 'accessToken'>) => {
        const state = get()

        // Prevent concurrent publishing
        if (state.isPublishing) {
          logger.warn('Publishing already in progress')
          set({ lastError: 'Publishing already in progress' })
          return
        }

        set({
          isPublishing: true,
          publishingStatus: 'uploading',
          lastError: null,
          lastPublishedPost: null,
        })

        try {
          logger.info('Publishing post to Instagram', {
            accountId: params.accountId,
            captionLength: params.caption.length,
          })

          // Find account with access token
          const account = state.connectedAccounts.find((acc) => acc.id === params.accountId)
          if (!account || !account.accessToken) {
            throw new Error('Account not found or not connected')
          }

          // Publish to Instagram
          const result = await publishToInstagramAPI({
            ...params,
            accessToken: account.accessToken,
          })

          set({
            isPublishing: false,
            publishingStatus: 'success',
            lastPublishedPost: result,
          })

          logger.info('Post published successfully', {
            postId: result.postId,
            permalink: result.permalink,
          })
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to publish post'
          logger.error('Failed to publish post', { error })

          set({
            isPublishing: false,
            publishingStatus: 'error',
            lastError: errorMessage,
            lastPublishedPost: null,
          })
        }
      },

      /**
       * Set publishing status
       *
       * Used by external code to update status during publishing process
       *
       * @param status - Publishing status
       */
      setPublishingStatus: (status: PublishingStatus) => {
        set({ publishingStatus: status })
      },

      /**
       * Get account by ID
       *
       * @param accountId - Instagram account ID
       * @returns Account or null if not found
       */
      getAccount: (accountId: string) => {
        const state = get()
        return state.connectedAccounts.find((acc) => acc.id === accountId) || null
      },

      /**
       * Check if account is connected
       *
       * @param accountId - Instagram account ID
       * @returns True if account is connected
       */
      isAccountConnected: (accountId: string) => {
        const state = get()
        return state.connectedAccounts.some((acc) => acc.id === accountId)
      },

      /**
       * Clear last error
       */
      clearError: () => {
        set({ lastError: null })
      },

      /**
       * Reset store to initial state
       */
      reset: () => {
        set(initialState)
      },
    }),
    {
      name: 'instagram-store',
      partialize: (state) => ({
        // Only persist connected accounts (not transient state)
        connectedAccounts: state.connectedAccounts.map((acc) => ({
          ...acc,
          // Strip sensitive data from persisted state
          accessToken: undefined,
        })),
      }),
    }
  )
)
