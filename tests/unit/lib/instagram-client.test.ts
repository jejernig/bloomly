/**
 * Instagram API Client Unit Tests
 *
 * Tests the Instagram Graph API client for publishing integration:
 * - OAuth authorization flow
 * - Access token exchange
 * - Container creation and publishing
 * - Error handling and retry logic
 * - Account validation
 * - Publishing time tracking
 *
 * Covers: FR-044, FR-046, FR-047, FR-049
 *
 * @group unit
 * @group instagram
 */

import {
  connectInstagramAccount,
  disconnectInstagramAccount,
  publishToInstagram,
  getAccountInfo,
  validateAccessToken,
  retryPublishing,
} from '@/lib/instagram-client'

// Mock fetch for Instagram Graph API calls
global.fetch = jest.fn()

const mockFetch = fetch as jest.MockedFunction<typeof fetch>

describe('Instagram API Client', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('OAuth Authorization', () => {
    it('should exchange authorization code for access token', async () => {
      const mockTokenResponse = {
        access_token: 'long-lived-access-token',
        token_type: 'bearer',
        expires_in: 5183944, // 60 days
      }

      const mockUserResponse = {
        id: '123456789',
        username: 'testboutique',
        account_type: 'BUSINESS',
        media_count: 42,
      }

      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockTokenResponse,
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockUserResponse,
        } as Response)

      const result = await connectInstagramAccount('authorization-code-123')

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/oauth/access_token'),
        expect.objectContaining({
          method: 'POST',
        })
      )

      expect(result).toEqual({
        id: '123456789',
        username: 'testboutique',
        accountType: 'business',
        accessToken: 'long-lived-access-token',
        expiresAt: expect.any(Number),
      })
    })

    it('should handle invalid authorization code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            message: 'Invalid authorization code',
            type: 'OAuthException',
            code: 100,
          },
        }),
      } as Response)

      await expect(connectInstagramAccount('invalid-code')).rejects.toThrow('Invalid authorization code')
    })

    it('should reject personal Instagram accounts (FR-044)', async () => {
      const mockTokenResponse = {
        access_token: 'access-token',
        token_type: 'bearer',
        expires_in: 5183944,
      }

      const mockUserResponse = {
        id: '123456789',
        username: 'personalaccount',
        account_type: 'PERSONAL', // Personal account
        media_count: 42,
      }

      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockTokenResponse,
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockUserResponse,
        } as Response)

      await expect(connectInstagramAccount('auth-code')).rejects.toThrow(
        'Personal accounts are not supported. Please use a Business or Creator account.'
      )
    })

    it('should accept Business and Creator accounts', async () => {
      const mockTokenResponse = {
        access_token: 'access-token',
        token_type: 'bearer',
        expires_in: 5183944,
      }

      // Test Business account
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockTokenResponse,
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: '123',
            username: 'business',
            account_type: 'BUSINESS',
            media_count: 10,
          }),
        } as Response)

      const businessResult = await connectInstagramAccount('business-code')
      expect(businessResult.accountType).toBe('business')

      // Test Creator account
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockTokenResponse,
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: '456',
            username: 'creator',
            account_type: 'CREATOR',
            media_count: 20,
          }),
        } as Response)

      const creatorResult = await connectInstagramAccount('creator-code')
      expect(creatorResult.accountType).toBe('creator')
    })

    it('should handle network errors during OAuth', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network request failed'))

      await expect(connectInstagramAccount('auth-code')).rejects.toThrow('Network request failed')
    })
  })

  describe('Account Validation', () => {
    it('should validate access token', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            app_id: '12345',
            type: 'USER',
            application: 'Bloomly',
            expires_at: Date.now() + 5183944000,
            is_valid: true,
          },
        }),
      } as Response)

      const isValid = await validateAccessToken('valid-token')
      expect(isValid).toBe(true)
    })

    it('should detect expired access token', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            is_valid: false,
            error: {
              message: 'Token is expired',
              code: 190,
            },
          },
        }),
      } as Response)

      const isValid = await validateAccessToken('expired-token')
      expect(isValid).toBe(false)
    })
  })

  describe('Account Info', () => {
    it('should retrieve account information', async () => {
      const mockAccountData = {
        id: '123456789',
        username: 'testboutique',
        name: 'Test Boutique',
        biography: 'Fashion boutique',
        website: 'https://testboutique.com',
        profile_picture_url: 'https://example.com/profile.jpg',
        followers_count: 1000,
        media_count: 42,
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockAccountData,
      } as Response)

      const result = await getAccountInfo('123456789', 'access-token')

      expect(result).toEqual({
        id: '123456789',
        username: 'testboutique',
        name: 'Test Boutique',
        biography: 'Fashion boutique',
        website: 'https://testboutique.com',
        profilePictureUrl: 'https://example.com/profile.jpg',
        followersCount: 1000,
        mediaCount: 42,
      })
    })

    it('should handle account not found', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({
          error: {
            message: 'Account not found',
            type: 'IGApiException',
            code: 17,
          },
        }),
      } as Response)

      await expect(getAccountInfo('invalid-id', 'access-token')).rejects.toThrow('Account not found')
    })
  })

  describe('Publishing', () => {
    it('should publish post to Instagram successfully', async () => {
      const mockContainerResponse = {
        id: 'container-123',
      }

      const mockPublishResponse = {
        id: 'post-456',
      }

      const mockMediaResponse = {
        id: 'post-456',
        permalink: 'https://instagram.com/p/ABC123',
        timestamp: new Date().toISOString(),
      }

      // Step 1: Create container
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockContainerResponse,
      } as Response)

      // Step 2: Publish container
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockPublishResponse,
      } as Response)

      // Step 3: Get media details
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockMediaResponse,
      } as Response)

      const result = await publishToInstagram({
        accountId: '123456789',
        accessToken: 'access-token',
        imageUrl: 'https://example.com/design.jpg',
        caption: 'Check out our new collection! 🌸 #fashion',
      })

      expect(result).toEqual({
        postId: 'post-456',
        permalink: 'https://instagram.com/p/ABC123',
        publishedAt: expect.any(String),
      })

      // Verify correct API calls
      expect(mockFetch).toHaveBeenNthCalledWith(
        1,
        expect.stringContaining('/media'),
        expect.objectContaining({
          method: 'POST',
        })
      )

      expect(mockFetch).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining('/media_publish'),
        expect.objectContaining({
          method: 'POST',
        })
      )
    })

    it('should complete publishing within 10 seconds (FR-047)', async () => {
      const startTime = Date.now()

      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ id: 'container-123' }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ id: 'post-456' }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 'post-456',
            permalink: 'https://instagram.com/p/ABC123',
            timestamp: new Date().toISOString(),
          }),
        } as Response)

      await publishToInstagram({
        accountId: '123456789',
        accessToken: 'access-token',
        imageUrl: 'https://example.com/design.jpg',
        caption: 'Test caption',
      })

      const duration = Date.now() - startTime
      expect(duration).toBeLessThan(10000)
    })

    it('should handle image upload errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            message: 'Invalid image URL or image is too large',
            type: 'IGApiException',
            code: 9004,
          },
        }),
      } as Response)

      await expect(
        publishToInstagram({
          accountId: '123456789',
          accessToken: 'access-token',
          imageUrl: 'https://example.com/invalid.jpg',
          caption: 'Test caption',
        })
      ).rejects.toThrow('Invalid image URL or image is too large')
    })

    it('should handle rate limiting errors (FR-049)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        json: async () => ({
          error: {
            message: 'Rate limit exceeded',
            type: 'IGApiException',
            code: 32,
          },
        }),
      } as Response)

      await expect(
        publishToInstagram({
          accountId: '123456789',
          accessToken: 'access-token',
          imageUrl: 'https://example.com/design.jpg',
          caption: 'Test caption',
        })
      ).rejects.toThrow('Rate limit exceeded')
    })

    it('should handle caption validation errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            message: 'Caption exceeds maximum length of 2200 characters',
            type: 'IGApiException',
            code: 100,
          },
        }),
      } as Response)

      const longCaption = 'a'.repeat(2300)

      await expect(
        publishToInstagram({
          accountId: '123456789',
          accessToken: 'access-token',
          imageUrl: 'https://example.com/design.jpg',
          caption: longCaption,
        })
      ).rejects.toThrow('Caption exceeds maximum length')
    })

    it('should handle container creation timeout', async () => {
      mockFetch.mockImplementation(
        () =>
          new Promise((resolve) => {
            setTimeout(
              () =>
                resolve({
                  ok: true,
                  json: async () => ({ id: 'container-123' }),
                } as Response),
              12000 // 12 seconds - exceeds 10s SLO
            )
          })
      )

      await expect(
        publishToInstagram({
          accountId: '123456789',
          accessToken: 'access-token',
          imageUrl: 'https://example.com/design.jpg',
          caption: 'Test caption',
        })
      ).rejects.toThrow(/timeout/i)
    }, 15000)
  })

  describe('Error Handling & Retry Logic', () => {
    it('should retry failed requests up to 3 times (FR-049)', async () => {
      // Use fake timers to speed up retry delays
      jest.useFakeTimers()

      mockFetch
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'))
        // Third attempt - all 3 fetches succeed
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ id: 'container-123' }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ id: 'post-456' }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 'post-456',
            permalink: 'https://instagram.com/p/ABC123',
            timestamp: new Date().toISOString(),
          }),
        } as Response)

      const resultPromise = retryPublishing(
        () =>
          publishToInstagram({
            accountId: '123456789',
            accessToken: 'access-token',
            imageUrl: 'https://example.com/design.jpg',
            caption: 'Test caption',
          }),
        3
      )

      // Fast-forward through retry delays
      await jest.runAllTimersAsync()

      const result = await resultPromise

      expect(mockFetch).toHaveBeenCalledTimes(5) // 2 failed + 3 successful
      expect(result).toBeTruthy()

      jest.useRealTimers()
    })

    it('should not retry on 400 client errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            message: 'Invalid image URL',
            type: 'IGApiException',
            code: 9004,
          },
        }),
      } as Response)

      await expect(
        retryPublishing(
          () =>
            publishToInstagram({
              accountId: '123456789',
              accessToken: 'access-token',
              imageUrl: 'invalid-url',
              caption: 'Test caption',
            }),
          3
        )
      ).rejects.toThrow('Invalid image URL')

      expect(mockFetch).toHaveBeenCalledTimes(1) // No retries for 4xx
    })

    it('should retry on 500 server errors', async () => {
      // Use fake timers to speed up retry delays
      jest.useFakeTimers()

      mockFetch
        // First attempt - 500 error
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          json: async () => ({
            error: {
              message: 'Internal server error',
              type: 'IGApiException',
              code: 1,
            },
          }),
        } as Response)
        // Second attempt - 503 error
        .mockResolvedValueOnce({
          ok: false,
          status: 503,
          json: async () => ({
            error: {
              message: 'Service temporarily unavailable',
              type: 'IGApiException',
              code: 2,
            },
          }),
        } as Response)
        // Third attempt - all 3 fetches succeed
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ id: 'container-123' }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ id: 'post-456' }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 'post-456',
            permalink: 'https://instagram.com/p/ABC123',
            timestamp: new Date().toISOString(),
          }),
        } as Response)

      const resultPromise = retryPublishing(
        () =>
          publishToInstagram({
            accountId: '123456789',
            accessToken: 'access-token',
            imageUrl: 'https://example.com/design.jpg',
            caption: 'Test caption',
          }),
        3
      )

      // Fast-forward through retry delays
      await jest.runAllTimersAsync()

      await resultPromise

      expect(mockFetch).toHaveBeenCalledTimes(5) // 2 failed + 3 successful

      jest.useRealTimers()
    })

    it('should use exponential backoff for retries', async () => {
      let attemptCount = 0

      mockFetch.mockImplementation(async () => {
        attemptCount++
        // First two attempts fail
        if (attemptCount <= 2) {
          throw new Error('Network error')
        }
        // Third attempt succeeds with 3 fetch calls
        if (attemptCount === 3) {
          return {
            ok: true,
            json: async () => ({ id: 'container-123' }),
          } as Response
        }
        if (attemptCount === 4) {
          return {
            ok: true,
            json: async () => ({ id: 'post-456' }),
          } as Response
        }
        return {
          ok: true,
          json: async () => ({
            id: 'post-456',
            permalink: 'https://instagram.com/p/ABC123',
            timestamp: new Date().toISOString(),
          }),
        } as Response
      })

      const result = await retryPublishing(
        () =>
          publishToInstagram({
            accountId: '123456789',
            accessToken: 'access-token',
            imageUrl: 'https://example.com/design.jpg',
            caption: 'Test caption',
          }),
        3
      )

      // Verify retry behavior:
      // - 2 failed attempts + 3 successful fetches = 5 total fetch calls
      expect(attemptCount).toBeGreaterThanOrEqual(5)
      // - Final attempt succeeded
      expect(result).toBeTruthy()
      expect(result.postId).toBe('post-456')
    }, 20000)

    it('should fail after max retries', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'))

      await expect(
        retryPublishing(
          () =>
            publishToInstagram({
              accountId: '123456789',
              accessToken: 'access-token',
              imageUrl: 'https://example.com/design.jpg',
              caption: 'Test caption',
            }),
          3
        )
      ).rejects.toThrow('Network error')

      expect(mockFetch).toHaveBeenCalledTimes(3)
    })
  })

  describe('Account Disconnection', () => {
    it('should revoke access token on disconnection', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      } as Response)

      await disconnectInstagramAccount('123456789', 'access-token')

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/revoke'),
        expect.objectContaining({
          method: 'POST',
        })
      )
    })

    it('should handle disconnection errors gracefully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            message: 'Invalid access token',
            type: 'OAuthException',
            code: 190,
          },
        }),
      } as Response)

      await expect(disconnectInstagramAccount('123456789', 'invalid-token')).rejects.toThrow('Invalid access token')
    })
  })

  describe('API Response Parsing', () => {
    it('should parse Instagram error responses correctly', async () => {
      const errorResponse = {
        error: {
          message: 'User does not have permission to post',
          type: 'IGApiException',
          code: 10,
          error_subcode: 2207051,
        },
      }

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        json: async () => errorResponse,
      } as Response)

      await expect(
        publishToInstagram({
          accountId: '123456789',
          accessToken: 'access-token',
          imageUrl: 'https://example.com/design.jpg',
          caption: 'Test caption',
        })
      ).rejects.toThrow('User does not have permission to post')
    })

    it('should handle malformed API responses', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({}), // Missing expected fields
      } as Response)

      await expect(
        publishToInstagram({
          accountId: '123456789',
          accessToken: 'access-token',
          imageUrl: 'https://example.com/design.jpg',
          caption: 'Test caption',
        })
      ).rejects.toThrow(/malformed/i)
    })
  })
})
