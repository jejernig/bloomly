/**
 * Instagram Graph API Client
 *
 * Handles OAuth authentication, publishing, and account management
 * for Instagram Business and Creator accounts.
 *
 * Features:
 * - OAuth 2.0 authorization with long-lived tokens
 * - Container-based publishing workflow
 * - Exponential backoff retry logic
 * - Account type validation (Business/Creator only)
 * - <10s publishing SLO (FR-047)
 * - >98% success rate target (FR-051)
 *
 * @see https://developers.facebook.com/docs/instagram-api
 */

import { logger } from './logger'

const INSTAGRAM_GRAPH_API_URL = 'https://graph.instagram.com'
const INSTAGRAM_API_VERSION = 'v18.0'
const FACEBOOK_GRAPH_API_URL = `https://graph.facebook.com/${INSTAGRAM_API_VERSION}`

// Environment variables
const INSTAGRAM_APP_ID = process.env.NEXT_PUBLIC_INSTAGRAM_APP_ID || process.env.INSTAGRAM_APP_ID
const INSTAGRAM_APP_SECRET = process.env.INSTAGRAM_APP_SECRET
const REDIRECT_URI = `${process.env.NEXT_PUBLIC_APP_URL}/auth/instagram/callback`

// Timeouts
const PUBLISHING_TIMEOUT = 10000 // 10 seconds (FR-047)
const REQUEST_TIMEOUT = 30000 // 30 seconds for general requests

// Retry configuration
const MAX_RETRIES = 3
const INITIAL_RETRY_DELAY = 1000 // 1 second
const RETRY_MULTIPLIER = 2 // Exponential backoff

/**
 * Instagram Graph API Error
 */
interface InstagramAPIError {
  error: {
    message: string
    type: string
    code: number
    error_subcode?: number
    fbtrace_id?: string
  }
}

/**
 * Instagram Account Type
 */
export type InstagramAccountType = 'business' | 'creator' | 'personal'

/**
 * Connected Instagram Account
 */
export interface InstagramAccount {
  id: string
  username: string
  accountType: InstagramAccountType
  accessToken: string
  expiresAt: number // Unix timestamp
}

/**
 * Instagram Account Info
 */
export interface InstagramAccountInfo {
  id: string
  username: string
  name?: string
  biography?: string
  website?: string
  profilePictureUrl?: string
  followersCount?: number
  mediaCount?: number
}

/**
 * Publishing Parameters
 */
export interface PublishParams {
  accountId: string
  accessToken: string
  imageUrl: string
  caption: string
}

/**
 * Publishing Result
 */
export interface PublishResult {
  postId: string
  permalink: string
  publishedAt: string
}

/**
 * Create a timeout promise that rejects after specified milliseconds
 */
function createTimeout(ms: number, message: string): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error(message)), ms)
  })
}

/**
 * Race a promise against a timeout
 */
async function withTimeout<T>(promise: Promise<T>, timeout: number, timeoutMessage: string): Promise<T> {
  return Promise.race([promise, createTimeout(timeout, timeoutMessage)])
}

/**
 * Parse Instagram API error response
 */
function parseInstagramError(error: InstagramAPIError): string {
  return error.error.message || 'Unknown Instagram API error'
}

/**
 * Custom error class with status code
 */
class HTTPError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message)
    this.name = 'HTTPError'
  }
}

/**
 * Handle fetch response and throw on error
 */
async function handleFetchResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorData = (await response.json()) as InstagramAPIError
    const errorMessage = parseInstagramError(errorData)
    logger.error('Instagram API error', { status: response.status, error: errorData })
    throw new HTTPError(errorMessage, response.status)
  }

  const data = await response.json()
  return data as T
}

/**
 * Check if error is retryable (5xx or network error)
 */
function isRetryableError(error: unknown): boolean {
  // Extract status code from HTTPError
  if (error instanceof HTTPError) {
    // Don't retry on 4xx client errors
    if (error.status >= 400 && error.status < 500) {
      return false
    }
    // Retry on 5xx server errors
    if (error.status >= 500 && error.status < 600) {
      return true
    }
  }

  // Retry on network errors
  if (error instanceof Error) {
    const message = error.message.toLowerCase()
    return (
      message.includes('network') ||
      message.includes('timeout') ||
      message.includes('econnreset') ||
      message.includes('enotfound')
    )
  }

  return false
}

/**
 * Exponential backoff sleep
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Retry a function with exponential backoff
 *
 * @param fn - Function to retry
 * @param maxRetries - Maximum number of retries (default: 3)
 * @returns Promise resolving to function result
 */
export async function retryPublishing<T>(fn: () => Promise<T>, maxRetries: number = MAX_RETRIES): Promise<T> {
  let lastError: unknown

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error

      // Check if error is retryable
      if (!isRetryableError(error)) {
        logger.warn('Non-retryable error, not retrying', {
          error: error instanceof Error ? error.message : 'Unknown error',
          attempt: attempt + 1,
          status: error instanceof HTTPError ? error.status : undefined,
        })
        throw error
      }

      // If this was the last attempt, don't wait - just throw
      if (attempt === maxRetries - 1) {
        break
      }

      // Calculate exponential backoff delay
      const delay = INITIAL_RETRY_DELAY * Math.pow(RETRY_MULTIPLIER, attempt)

      logger.info('Retrying request', {
        attempt: attempt + 1,
        maxRetries,
        delay,
        error: error instanceof Error ? error.message : 'Unknown error',
      })

      await sleep(delay)
    }
  }

  // All retries exhausted
  logger.error('Max retries exhausted', { maxRetries, lastError })
  throw lastError
}

/**
 * Exchange authorization code for long-lived access token
 * and retrieve account information.
 *
 * Rejects PERSONAL accounts (FR-044).
 *
 * @param code - Authorization code from OAuth callback
 * @returns Connected Instagram account with access token
 * @throws Error if code is invalid or account is PERSONAL
 */
export async function connectInstagramAccount(code: string): Promise<InstagramAccount> {
  logger.info('Connecting Instagram account', { code: code.substring(0, 10) + '...' })

  // Step 1: Exchange code for access token
  const tokenUrl = `${FACEBOOK_GRAPH_API_URL}/oauth/access_token`
  const tokenParams = new URLSearchParams({
    client_id: INSTAGRAM_APP_ID!,
    client_secret: INSTAGRAM_APP_SECRET!,
    grant_type: 'authorization_code',
    redirect_uri: REDIRECT_URI,
    code,
  })

  const tokenResponse = await fetch(`${tokenUrl}?${tokenParams.toString()}`, {
    method: 'POST',
  })

  const tokenData = await handleFetchResponse<{
    access_token: string
    token_type: string
    expires_in: number
  }>(tokenResponse)

  const { access_token, expires_in } = tokenData
  const expiresAt = Date.now() + expires_in * 1000

  logger.info('Access token obtained', { expiresIn: expires_in })

  // Step 2: Get account information
  const accountUrl = `${INSTAGRAM_GRAPH_API_URL}/me`
  const accountParams = new URLSearchParams({
    fields: 'id,username,account_type,media_count',
    access_token,
  })

  const accountResponse = await fetch(`${accountUrl}?${accountParams.toString()}`)
  const accountData = await handleFetchResponse<{
    id: string
    username: string
    account_type: 'BUSINESS' | 'CREATOR' | 'PERSONAL'
    media_count: number
  }>(accountResponse)

  // Step 3: Validate account type (FR-044)
  if (accountData.account_type === 'PERSONAL') {
    logger.warn('Personal account rejected', { username: accountData.username })
    throw new Error('Personal accounts are not supported. Please use a Business or Creator account.')
  }

  const accountType: InstagramAccountType = accountData.account_type.toLowerCase() as InstagramAccountType

  logger.info('Instagram account connected', {
    id: accountData.id,
    username: accountData.username,
    accountType,
  })

  return {
    id: accountData.id,
    username: accountData.username,
    accountType,
    accessToken: access_token,
    expiresAt,
  }
}

/**
 * Disconnect Instagram account by revoking access token
 *
 * @param accountId - Instagram account ID
 * @param accessToken - Access token to revoke
 * @throws Error if revocation fails
 */
export async function disconnectInstagramAccount(accountId: string, accessToken: string): Promise<void> {
  logger.info('Disconnecting Instagram account', { accountId })

  const revokeUrl = `${FACEBOOK_GRAPH_API_URL}/${accountId}/revoke`
  const revokeParams = new URLSearchParams({
    access_token: accessToken,
  })

  const response = await fetch(`${revokeUrl}?${revokeParams.toString()}`, {
    method: 'POST',
  })

  await handleFetchResponse<{ success: boolean }>(response)

  logger.info('Instagram account disconnected', { accountId })
}

/**
 * Validate access token
 *
 * @param accessToken - Access token to validate
 * @returns True if token is valid, false otherwise
 */
export async function validateAccessToken(accessToken: string): Promise<boolean> {
  try {
    const debugUrl = `${FACEBOOK_GRAPH_API_URL}/debug_token`
    const debugParams = new URLSearchParams({
      input_token: accessToken,
      access_token: `${INSTAGRAM_APP_ID}|${INSTAGRAM_APP_SECRET}`,
    })

    const response = await fetch(`${debugUrl}?${debugParams.toString()}`)
    const data = await handleFetchResponse<{
      data: {
        app_id?: string
        type?: string
        application?: string
        expires_at?: number
        is_valid: boolean
        error?: {
          message: string
          code: number
        }
      }
    }>(response)

    return data.data.is_valid
  } catch (error) {
    logger.error('Error validating access token', { error })
    return false
  }
}

/**
 * Get Instagram account information
 *
 * @param accountId - Instagram account ID
 * @param accessToken - Access token
 * @returns Account information
 * @throws Error if account not found
 */
export async function getAccountInfo(accountId: string, accessToken: string): Promise<InstagramAccountInfo> {
  logger.info('Getting account info', { accountId })

  const accountUrl = `${INSTAGRAM_GRAPH_API_URL}/${accountId}`
  const accountParams = new URLSearchParams({
    fields: 'id,username,name,biography,website,profile_picture_url,followers_count,media_count',
    access_token: accessToken,
  })

  const response = await fetch(`${accountUrl}?${accountParams.toString()}`)
  const data = await handleFetchResponse<{
    id: string
    username: string
    name?: string
    biography?: string
    website?: string
    profile_picture_url?: string
    followers_count?: number
    media_count?: number
  }>(response)

  return {
    id: data.id,
    username: data.username,
    name: data.name,
    biography: data.biography,
    website: data.website,
    profilePictureUrl: data.profile_picture_url,
    followersCount: data.followers_count,
    mediaCount: data.media_count,
  }
}

/**
 * Publish post to Instagram using container-based workflow
 *
 * Must complete within 10 seconds (FR-047).
 * Target >98% success rate (FR-051).
 *
 * Steps:
 * 1. Create media container with image and caption
 * 2. Publish container to Instagram
 * 3. Retrieve permalink
 *
 * @param params - Publishing parameters
 * @returns Publishing result with post ID and permalink
 * @throws Error if publishing fails or times out
 */
export async function publishToInstagram(params: PublishParams): Promise<PublishResult> {
  const { accountId, accessToken, imageUrl, caption } = params

  logger.info('Publishing to Instagram', { accountId, imageUrl: imageUrl.substring(0, 50) + '...' })

  const publishingPromise = async (): Promise<PublishResult> => {
    // Step 1: Create media container
    const createContainerUrl = `${INSTAGRAM_GRAPH_API_URL}/${accountId}/media`
    const createContainerParams = new URLSearchParams({
      image_url: imageUrl,
      caption,
      access_token: accessToken,
    })

    const containerResponse = await fetch(`${createContainerUrl}?${createContainerParams.toString()}`, {
      method: 'POST',
    })

    const containerData = await handleFetchResponse<{ id?: string }>(containerResponse)

    if (!containerData.id) {
      throw new Error('Malformed response: missing container ID')
    }

    const containerId = containerData.id

    logger.info('Media container created', { containerId })

    // Step 2: Publish container
    const publishUrl = `${INSTAGRAM_GRAPH_API_URL}/${accountId}/media_publish`
    const publishParams = new URLSearchParams({
      creation_id: containerId,
      access_token: accessToken,
    })

    const publishResponse = await fetch(`${publishUrl}?${publishParams.toString()}`, {
      method: 'POST',
    })

    const publishData = await handleFetchResponse<{ id?: string }>(publishResponse)

    if (!publishData.id) {
      throw new Error('Malformed response: missing post ID')
    }

    const postId = publishData.id

    logger.info('Media published', { postId })

    // Step 3: Get media details including permalink
    const mediaUrl = `${INSTAGRAM_GRAPH_API_URL}/${postId}`
    const mediaParams = new URLSearchParams({
      fields: 'id,permalink,timestamp',
      access_token: accessToken,
    })

    const mediaResponse = await fetch(`${mediaUrl}?${mediaParams.toString()}`)
    const mediaData = await handleFetchResponse<{
      id: string
      permalink: string
      timestamp: string
    }>(mediaResponse)

    logger.info('Post published successfully', {
      postId: mediaData.id,
      permalink: mediaData.permalink,
    })

    return {
      postId: mediaData.id,
      permalink: mediaData.permalink,
      publishedAt: mediaData.timestamp,
    }
  }

  // Race publishing against 10-second timeout (FR-047)
  return withTimeout(publishingPromise(), PUBLISHING_TIMEOUT, 'Publishing timeout: exceeded 10 seconds')
}
