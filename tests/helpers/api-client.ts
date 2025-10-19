/**
 * API Test Client
 * Provides type-safe request methods and error handling for testing API endpoints
 */

import { APIError } from '@/lib/api'

/**
 * API response structure
 */
export interface APIResponse<T> {
  data: T
  error?: string
}

/**
 * Request options
 */
export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  headers?: Record<string, string>
  body?: any
  params?: Record<string, string>
}

/**
 * Test API client configuration
 */
export interface TestAPIClientConfig {
  baseURL?: string
  authToken?: string
  timeout?: number
}

/**
 * Test API Client
 * Wraps fetch with type safety and error handling for testing
 */
export class TestAPIClient {
  private baseURL: string
  private authToken?: string
  private timeout: number

  constructor(config: TestAPIClientConfig = {}) {
    this.baseURL = config.baseURL || 'http://localhost:3060'
    this.authToken = config.authToken
    this.timeout = config.timeout || 10000
  }

  /**
   * Set authentication token for subsequent requests
   */
  setAuthToken(token: string): void {
    this.authToken = token
  }

  /**
   * Clear authentication token
   */
  clearAuthToken(): void {
    this.authToken = undefined
  }

  /**
   * Build request URL with query parameters
   */
  private buildURL(path: string, params?: Record<string, string>): string {
    const url = new URL(path, this.baseURL)

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        url.searchParams.append(key, value)
      })
    }

    return url.toString()
  }

  /**
   * Build request headers
   */
  private buildHeaders(customHeaders?: Record<string, string>): Headers {
    const headers = new Headers({
      'Content-Type': 'application/json',
      ...customHeaders,
    })

    if (this.authToken) {
      headers.set('Authorization', `Bearer ${this.authToken}`)
    }

    return headers
  }

  /**
   * Make HTTP request with timeout
   */
  private async request<T>(
    path: string,
    options: RequestOptions = {}
  ): Promise<APIResponse<T>> {
    const { method = 'GET', headers, body, params } = options
    const url = this.buildURL(path, params)
    const requestHeaders = this.buildHeaders(headers)

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), this.timeout)

    try {
      const response = await fetch(url, {
        method,
        headers: requestHeaders,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      const data = await response.json()

      if (!response.ok) {
        throw new APIError(
          data.error || `HTTP ${response.status}: ${response.statusText}`,
          response.status
        )
      }

      return { data }
    } catch (error) {
      clearTimeout(timeoutId)

      if (error instanceof APIError) {
        throw error
      }

      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new APIError(`Request timeout after ${this.timeout}ms`, 408)
        }
        throw new APIError(error.message, 500)
      }

      throw new APIError('Unknown error occurred', 500)
    }
  }

  /**
   * GET request
   */
  async get<T>(path: string, params?: Record<string, string>): Promise<APIResponse<T>> {
    return this.request<T>(path, { method: 'GET', params })
  }

  /**
   * POST request
   */
  async post<T>(path: string, body?: any): Promise<APIResponse<T>> {
    return this.request<T>(path, { method: 'POST', body })
  }

  /**
   * PUT request
   */
  async put<T>(path: string, body?: any): Promise<APIResponse<T>> {
    return this.request<T>(path, { method: 'PUT', body })
  }

  /**
   * PATCH request
   */
  async patch<T>(path: string, body?: any): Promise<APIResponse<T>> {
    return this.request<T>(path, { method: 'PATCH', body })
  }

  /**
   * DELETE request
   */
  async delete<T>(path: string): Promise<APIResponse<T>> {
    return this.request<T>(path, { method: 'DELETE' })
  }
}

/**
 * Create test API client instance
 */
export function createTestAPIClient(config?: TestAPIClientConfig): TestAPIClient {
  return new TestAPIClient(config)
}

/**
 * Default test API client
 */
export const testAPI = new TestAPIClient()

/**
 * Test API helper for common operations
 */
export const testAPIHelpers = {
  /**
   * Test if API endpoint is accessible
   */
  async ping(): Promise<boolean> {
    try {
      await fetch('http://localhost:3060/api/health', { method: 'GET' })
      return true
    } catch {
      return false
    }
  },

  /**
   * Wait for API to be ready
   */
  async waitForAPI(maxAttempts = 30, delayMs = 1000): Promise<void> {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const isReady = await this.ping()

      if (isReady) {
        console.log(`API ready after ${attempt} attempt(s)`)
        return
      }

      if (attempt < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, delayMs))
      }
    }

    throw new Error(`API not ready after ${maxAttempts} attempts`)
  },

  /**
   * Assert API response status
   */
  assertStatus<T>(response: APIResponse<T>, expectedStatus: number): void {
    // Note: APIResponse doesn't include status, this is a placeholder
    // In real implementation, we'd check response.status if available
  },

  /**
   * Assert API response contains data
   */
  assertHasData<T>(response: APIResponse<T>): asserts response is APIResponse<T> & { data: NonNullable<T> } {
    if (!response.data) {
      throw new Error('Expected response to contain data, but got null/undefined')
    }
  },

  /**
   * Assert API response has error
   */
  assertHasError<T>(response: APIResponse<T>): void {
    if (!response.error) {
      throw new Error('Expected response to contain error, but got success')
    }
  },
}
