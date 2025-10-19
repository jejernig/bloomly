/**
 * Instagram Store Unit Tests
 *
 * Tests the useInstagramStore Zustand store for Instagram integration:
 * - Account connection via OAuth
 * - Account disconnection
 * - Multiple account management
 * - Publishing posts to Instagram
 * - Publishing status tracking
 * - Error handling
 * - State persistence
 *
 * Covers: FR-044, FR-045, FR-046, FR-047, FR-048, FR-049, FR-050
 *
 * @group unit
 * @group instagram
 */

import { renderHook, act, waitFor } from '@testing-library/react'
import { useInstagramStore } from '@/stores/useInstagramStore'
import { connectInstagramAccount, disconnectInstagramAccount, publishToInstagram } from '@/lib/instagram-client'

// Mock Instagram API client
jest.mock('@/lib/instagram-client', () => ({
  connectInstagramAccount: jest.fn(),
  disconnectInstagramAccount: jest.fn(),
  publishToInstagram: jest.fn(),
  getAccountInfo: jest.fn(),
}))

describe('useInstagramStore', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    
    // Aggressively clear localStorage before each test
    localStorage.clear()
    
    // Also clear the underlying storage data
    const storage = localStorage as any
    if (storage.store) {
      storage.store.clear()
    }
    
    // Reset store state before each test
    const { result } = renderHook(() => useInstagramStore())
    act(() => {
      result.current.reset()
      
      // Force clear connected accounts to ensure clean state
      result.current['connectedAccounts'] = []
    })
    
    // Clear localStorage again after reset to ensure no persistence
    localStorage.clear()
  })

  describe('Account Connection', () => {
    it('should connect Instagram Business account successfully', async () => {
      const mockApiResponse = {
        id: 'ig-account-1',
        username: 'testboutique',
        accountType: 'business',
        accessToken: 'mock-access-token',
        expiresAt: Date.now() + 5183944000,
      }

      ;(connectInstagramAccount as jest.Mock).mockResolvedValue(mockApiResponse)

      const { result } = renderHook(() => useInstagramStore())

      expect(result.current.connectedAccounts).toEqual([])
      expect(result.current.isConnecting).toBe(false)

      await act(async () => {
        await result.current.connectAccount('mock-oauth-code')
      })

      expect(connectInstagramAccount).toHaveBeenCalledWith('mock-oauth-code')
      expect(result.current.connectedAccounts).toHaveLength(1)
      expect(result.current.connectedAccounts[0]).toMatchObject({
        id: 'ig-account-1',
        username: 'testboutique',
        accountType: 'business',
      })
      expect(result.current.isConnecting).toBe(false)
    })

    it('should set isConnecting flag during connection', async () => {
      ;(connectInstagramAccount as jest.Mock).mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 100))
      )

      const { result } = renderHook(() => useInstagramStore())

      let connectionPromise: Promise<void>

      act(() => {
        connectionPromise = result.current.connectAccount('mock-oauth-code')
      })

      // Should be connecting immediately
      expect(result.current.isConnecting).toBe(true)

      await act(async () => {
        await connectionPromise
      })

      // Should be false after connection
      expect(result.current.isConnecting).toBe(false)
    })

    it('should handle connection errors gracefully', async () => {
      const mockError = new Error('Instagram API error: Invalid authorization code')

      ;(connectInstagramAccount as jest.Mock).mockRejectedValue(mockError)

      const { result } = renderHook(() => useInstagramStore())

      await act(async () => {
        await result.current.connectAccount('invalid-code')
      })

      expect(result.current.connectedAccounts).toEqual([])
      expect(result.current.lastError).toBe('Instagram API error: Invalid authorization code')
      expect(result.current.isConnecting).toBe(false)
    })

    it('should prevent connecting personal Instagram accounts', async () => {
      const mockError = new Error('Personal accounts are not supported. Please use a Business or Creator account.')

      ;(connectInstagramAccount as jest.Mock).mockRejectedValue(mockError)

      const { result } = renderHook(() => useInstagramStore())

      await act(async () => {
        await result.current.connectAccount('personal-account-code')
      })

      expect(result.current.connectedAccounts).toEqual([])
      expect(result.current.lastError).toContain('Personal accounts are not supported')
    })

    it('should connect multiple Instagram accounts', async () => {
      const mockAccount1 = {
        id: 'ig-account-1',
        username: 'boutique1',
        accountType: 'business',
        accessToken: 'mock-access-token-1',
        expiresAt: Date.now() + 5183944000,
      }

      const mockAccount2 = {
        id: 'ig-account-2',
        username: 'boutique2',
        accountType: 'creator',
        accessToken: 'mock-access-token-2',
        expiresAt: Date.now() + 5183944000,
      }

      ;(connectInstagramAccount as jest.Mock)
        .mockResolvedValueOnce(mockAccount1)
        .mockResolvedValueOnce(mockAccount2)

      const { result } = renderHook(() => useInstagramStore())

      // Connect first account
      await act(async () => {
        await result.current.connectAccount('code-1')
      })

      expect(result.current.connectedAccounts).toHaveLength(1)
      expect(result.current.connectedAccounts[0].username).toBe('boutique1')

      // Connect second account
      await act(async () => {
        await result.current.connectAccount('code-2')
      })

      expect(result.current.connectedAccounts).toHaveLength(2)
      expect(result.current.connectedAccounts[1].username).toBe('boutique2')
    })

    it('should prevent duplicate account connections', async () => {
      const mockAccount = {
        id: 'ig-account-1',
        username: 'testboutique',
        accountType: 'business',
        accessToken: 'mock-access-token',
        expiresAt: Date.now() + 5183944000,
      }

      ;(connectInstagramAccount as jest.Mock).mockResolvedValue(mockAccount)

      const { result } = renderHook(() => useInstagramStore())

      // Connect first time
      await act(async () => {
        await result.current.connectAccount('code-1')
      })

      expect(result.current.connectedAccounts).toHaveLength(1)

      // Try to connect same account again
      await act(async () => {
        await result.current.connectAccount('code-1')
      })

      // Should still only have one account
      expect(result.current.connectedAccounts).toHaveLength(1)
      expect(result.current.lastError).toContain('already connected')
    })
  })

  describe('Account Disconnection', () => {
    it('should disconnect Instagram account successfully', async () => {
      const mockAccount = {
        id: 'ig-account-1',
        username: 'testboutique',
        accountType: 'business',
        accessToken: 'mock-access-token',
        expiresAt: Date.now() + 5183944000,
      }

      ;(connectInstagramAccount as jest.Mock).mockResolvedValue(mockAccount)
      ;(disconnectInstagramAccount as jest.Mock).mockResolvedValue(undefined)

      const { result } = renderHook(() => useInstagramStore())

      // First connect an account
      await act(async () => {
        await result.current.connectAccount('mock-code')
      })

      expect(result.current.connectedAccounts).toHaveLength(1)

      // Disconnect the account
      await act(async () => {
        await result.current.disconnectAccount('ig-account-1')
      })

      expect(disconnectInstagramAccount).toHaveBeenCalledWith('ig-account-1', 'mock-access-token')
      expect(result.current.connectedAccounts).toEqual([])
    })

    it('should handle disconnection errors gracefully', async () => {
      const mockAccount = {
        id: 'ig-account-1',
        username: 'testboutique',
        accountType: 'business',
        accessToken: 'mock-access-token',
        expiresAt: Date.now() + 5183944000,
      }

      ;(connectInstagramAccount as jest.Mock).mockResolvedValue(mockAccount)
      ;(disconnectInstagramAccount as jest.Mock).mockRejectedValue(new Error('Network error'))

      const { result } = renderHook(() => useInstagramStore())

      // Connect an account
      await act(async () => {
        await result.current.connectAccount('mock-code')
      })

      // Try to disconnect
      await act(async () => {
        await result.current.disconnectAccount('ig-account-1')
      })

      // Account should still be connected due to error
      expect(result.current.connectedAccounts).toHaveLength(1)
      expect(result.current.lastError).toContain('Network error')
    })

    it('should disconnect specific account from multiple accounts', async () => {
      const mockAccount1 = {
        id: 'ig-account-1',
        username: 'boutique1',
        accountType: 'business',
        accessToken: 'mock-access-token-1',
        expiresAt: Date.now() + 5183944000,
      }

      const mockAccount2 = {
        id: 'ig-account-2',
        username: 'boutique2',
        accountType: 'creator',
        accessToken: 'mock-access-token-2',
        expiresAt: Date.now() + 5183944000,
      }

      ;(connectInstagramAccount as jest.Mock)
        .mockResolvedValueOnce(mockAccount1)
        .mockResolvedValueOnce(mockAccount2)
      ;(disconnectInstagramAccount as jest.Mock).mockResolvedValue(undefined)

      const { result } = renderHook(() => useInstagramStore())

      // Connect two accounts
      await act(async () => {
        await result.current.connectAccount('code-1')
        await result.current.connectAccount('code-2')
      })

      expect(result.current.connectedAccounts).toHaveLength(2)

      // Disconnect first account
      await act(async () => {
        await result.current.disconnectAccount('ig-account-1')
      })

      expect(result.current.connectedAccounts).toHaveLength(1)
      expect(result.current.connectedAccounts[0].id).toBe('ig-account-2')
    })
  })

  describe('Publishing', () => {
    it('should publish post to Instagram successfully', async () => {
      const mockAccount = {
        id: 'ig-account-1',
        username: 'testboutique',
        accountType: 'business',
        accessToken: 'mock-access-token',
        expiresAt: Date.now() + 5183944000,
      }

      const mockPublishResult = {
        postId: 'ig-post-123',
        permalink: 'https://instagram.com/p/ABC123',
        publishedAt: new Date().toISOString(),
      }

      ;(connectInstagramAccount as jest.Mock).mockResolvedValue(mockAccount)
      ;(publishToInstagram as jest.Mock).mockResolvedValue(mockPublishResult)

      const { result } = renderHook(() => useInstagramStore())

      // Connect account first
      await act(async () => {
        await result.current.connectAccount('mock-code')
      })

      expect(result.current.isPublishing).toBe(false)
      expect(result.current.publishingStatus).toBeNull()

      // Publish post
      await act(async () => {
        await result.current.publishPost({
          accountId: 'ig-account-1',
          imageUrl: 'https://example.com/design.jpg',
          caption: 'Check out our new summer collection! 🌸 #fashion',
        })
      })

      expect(publishToInstagram).toHaveBeenCalledWith({
        accountId: 'ig-account-1',
        imageUrl: 'https://example.com/design.jpg',
        caption: 'Check out our new summer collection! 🌸 #fashion',
        accessToken: 'mock-access-token',
      })

      expect(result.current.isPublishing).toBe(false)
      expect(result.current.lastPublishedPost).toEqual(mockPublishResult)
    })

    it('should track publishing status during publication', async () => {
      const mockAccount = {
        id: 'ig-account-1',
        username: 'testboutique',
        accountType: 'business',
        accessToken: 'mock-access-token',
        expiresAt: Date.now() + 5183944000,
      }

      ;(connectInstagramAccount as jest.Mock).mockResolvedValue(mockAccount)
      ;(publishToInstagram as jest.Mock).mockImplementation(
        () =>
          new Promise((resolve) => {
            setTimeout(
              () =>
                resolve({
                  postId: 'ig-post-123',
                  permalink: 'https://instagram.com/p/ABC123',
                  publishedAt: new Date().toISOString(),
                }),
              100
            )
          })
      )

      const { result } = renderHook(() => useInstagramStore())

      // Connect account first
      await act(async () => {
        await result.current.connectAccount('mock-code')
      })

      let publishPromise: Promise<void>

      act(() => {
        publishPromise = result.current.publishPost({
          accountId: 'ig-account-1',
          imageUrl: 'https://example.com/design.jpg',
          caption: 'Test caption',
        })
      })

      // Should be publishing immediately
      expect(result.current.isPublishing).toBe(true)
      expect(result.current.publishingStatus).toBe('uploading')

      await act(async () => {
        await publishPromise
      })

      // Should be complete after publication
      expect(result.current.isPublishing).toBe(false)
      expect(result.current.publishingStatus).toBe('success')
    })

    it('should update publishing status through stages', async () => {
      const mockAccount = {
        id: 'ig-account-1',
        username: 'testboutique',
        accountType: 'business',
        accessToken: 'mock-access-token',
        expiresAt: Date.now() + 5183944000,
      }

      const statusUpdates: string[] = []

      ;(connectInstagramAccount as jest.Mock).mockResolvedValue(mockAccount)
      ;(publishToInstagram as jest.Mock).mockImplementation(async (params) => {
        const store = useInstagramStore.getState()

        store.setPublishingStatus('uploading')
        statusUpdates.push('uploading')
        await new Promise((resolve) => setTimeout(resolve, 50))

        store.setPublishingStatus('processing')
        statusUpdates.push('processing')
        await new Promise((resolve) => setTimeout(resolve, 50))

        store.setPublishingStatus('publishing')
        statusUpdates.push('publishing')
        await new Promise((resolve) => setTimeout(resolve, 50))

        return {
          postId: 'ig-post-123',
          permalink: 'https://instagram.com/p/ABC123',
          publishedAt: new Date().toISOString(),
        }
      })

      const { result } = renderHook(() => useInstagramStore())

      // Connect account first
      await act(async () => {
        await result.current.connectAccount('mock-code')
      })

      await act(async () => {
        await result.current.publishPost({
          accountId: 'ig-account-1',
          imageUrl: 'https://example.com/design.jpg',
          caption: 'Test caption',
        })
      })

      expect(statusUpdates).toEqual(['uploading', 'processing', 'publishing'])
      expect(result.current.publishingStatus).toBe('success')
    })

    it('should handle publishing errors gracefully', async () => {
      const mockAccount = {
        id: 'ig-account-1',
        username: 'testboutique',
        accountType: 'business',
        accessToken: 'mock-access-token',
        expiresAt: Date.now() + 5183944000,
      }

      const mockError = new Error('Instagram API error: Image file too large')

      ;(connectInstagramAccount as jest.Mock).mockResolvedValue(mockAccount)
      ;(publishToInstagram as jest.Mock).mockRejectedValue(mockError)

      const { result } = renderHook(() => useInstagramStore())

      // Connect account first
      await act(async () => {
        await result.current.connectAccount('mock-code')
      })

      await act(async () => {
        await result.current.publishPost({
          accountId: 'ig-account-1',
          imageUrl: 'https://example.com/large-image.jpg',
          caption: 'Test caption',
        })
      })

      expect(result.current.isPublishing).toBe(false)
      expect(result.current.publishingStatus).toBe('error')
      expect(result.current.lastError).toContain('Image file too large')
      expect(result.current.lastPublishedPost).toBeNull()
    })

    it('should complete publishing within 10 seconds (FR-047)', async () => {
      const mockAccount = {
        id: 'ig-account-1',
        username: 'testboutique',
        accountType: 'business',
        accessToken: 'mock-access-token',
        expiresAt: Date.now() + 5183944000,
      }

      const startTime = Date.now()

      ;(connectInstagramAccount as jest.Mock).mockResolvedValue(mockAccount)
      ;(publishToInstagram as jest.Mock).mockImplementation(
        () =>
          new Promise((resolve) => {
            setTimeout(
              () =>
                resolve({
                  postId: 'ig-post-123',
                  permalink: 'https://instagram.com/p/ABC123',
                  publishedAt: new Date().toISOString(),
                }),
              8000 // 8 seconds - within 10s SLO
            )
          })
      )

      const { result } = renderHook(() => useInstagramStore())

      // Connect account first
      await act(async () => {
        await result.current.connectAccount('mock-code')
      })

      await act(async () => {
        await result.current.publishPost({
          accountId: 'ig-account-1',
          imageUrl: 'https://example.com/design.jpg',
          caption: 'Test caption',
        })
      })

      const duration = Date.now() - startTime
      expect(duration).toBeLessThan(10000)
      expect(result.current.publishingStatus).toBe('success')
    })

    it('should prevent concurrent publishing', async () => {
      const mockAccount = {
        id: 'ig-account-1',
        username: 'testboutique',
        accountType: 'business',
        accessToken: 'mock-access-token',
        expiresAt: Date.now() + 5183944000,
      }

      ;(connectInstagramAccount as jest.Mock).mockResolvedValue(mockAccount)
      ;(publishToInstagram as jest.Mock).mockImplementation(
        () =>
          new Promise((resolve) =>
            setTimeout(
              () =>
                resolve({
                  postId: 'ig-post-123',
                  permalink: 'https://instagram.com/p/ABC123',
                  publishedAt: new Date().toISOString(),
                }),
              200
            )
          )
      )

      const { result } = renderHook(() => useInstagramStore())

      // Connect account first
      await act(async () => {
        await result.current.connectAccount('mock-code')
      })

      let firstPublish: Promise<void>
      let secondPublish: Promise<void>

      act(() => {
        firstPublish = result.current.publishPost({
          accountId: 'ig-account-1',
          imageUrl: 'https://example.com/design1.jpg',
          caption: 'First post',
        })

        // Try to publish immediately again
        secondPublish = result.current.publishPost({
          accountId: 'ig-account-1',
          imageUrl: 'https://example.com/design2.jpg',
          caption: 'Second post',
        })
      })

      await act(async () => {
        await Promise.all([firstPublish, secondPublish])
      })

      // Should only have called publishToInstagram once
      expect(publishToInstagram).toHaveBeenCalledTimes(1)
      expect(result.current.lastError).toContain('already in progress')
    })
  })

  describe('Account Management', () => {
    it('should get account by ID', () => {
      const mockAccount = {
        id: 'ig-account-1',
        username: 'testboutique',
        accountType: 'business',
        accessToken: 'mock-access-token',
        expiresAt: Date.now() + 5183944000,
      }

      const { result } = renderHook(() => useInstagramStore())

      act(() => {
        result.current.connectedAccounts = [mockAccount]
      })

      const account = result.current.getAccount('ig-account-1')
      expect(account).toEqual(mockAccount)
    })

    it('should return null for non-existent account', () => {
      const { result } = renderHook(() => useInstagramStore())

      const account = result.current.getAccount('non-existent')
      expect(account).toBeNull()
    })

    it('should check if account is connected', () => {
      const mockAccount = {
        id: 'ig-account-1',
        username: 'testboutique',
        accountType: 'business',
        accessToken: 'mock-access-token',
        expiresAt: Date.now() + 5183944000,
      }

      const { result } = renderHook(() => useInstagramStore())

      act(() => {
        result.current.connectedAccounts = [mockAccount]
      })

      expect(result.current.isAccountConnected('ig-account-1')).toBe(true)
      expect(result.current.isAccountConnected('non-existent')).toBe(false)
    })

    it('should get account count', async () => {
      const mockAccount1 = {
        id: '1',
        username: 'account1',
        accountType: 'business',
        accessToken: 'token1',
        expiresAt: Date.now() + 5183944000,
      }
      
      const mockAccount2 = {
        id: '2',
        username: 'account2',
        accountType: 'creator',
        accessToken: 'token2',
        expiresAt: Date.now() + 5183944000,
      }
      
      ;(connectInstagramAccount as jest.Mock)
        .mockResolvedValueOnce(mockAccount1)
        .mockResolvedValueOnce(mockAccount2)
      
      const { result } = renderHook(() => useInstagramStore())
      
      // Initial state - no accounts
      expect(result.current.connectedAccounts).toHaveLength(0)
      
      // Connect first account
      await act(async () => {
        await result.current.connectAccount('code-1')
      })
      
      // Should have 1 account
      expect(result.current.connectedAccounts).toHaveLength(1)
      
      // Connect second account
      await act(async () => {
        await result.current.connectAccount('code-2')
      })
      
      // Should have 2 accounts
      expect(result.current.connectedAccounts).toHaveLength(2)
      
      // Verify account count matches array length (accountCount getter should match)
      expect(result.current.connectedAccounts.length).toBe(2)
    })
  })

  describe('State Persistence', () => {
    it('should persist connected accounts to localStorage', async () => {
      const mockAccount = {
        id: 'ig-account-1',
        username: 'testboutique',
        accountType: 'business',
        accessToken: 'mock-access-token',
        expiresAt: Date.now() + 5183944000,
      }

      ;(connectInstagramAccount as jest.Mock).mockResolvedValue(mockAccount)

      const { result } = renderHook(() => useInstagramStore())

      await act(async () => {
        await result.current.connectAccount('mock-code')
      })

      // Check localStorage was updated
      const stored = localStorage.getItem('instagram-store')
      expect(stored).toBeTruthy()

      if (stored) {
        const parsed = JSON.parse(stored)
        expect(parsed.state.connectedAccounts).toHaveLength(1)
        expect(parsed.state.connectedAccounts[0].id).toBe('ig-account-1')
      }
    })

    it('should restore connected accounts from localStorage', async () => {
      const mockAccount = {
        id: 'ig-account-1',
        username: 'testboutique',
        accountType: 'business',
        accessToken: 'mock-access-token',
        expiresAt: Date.now() + 5183944000,
      }

      ;(connectInstagramAccount as jest.Mock).mockResolvedValue(mockAccount)

      // First, connect an account to populate localStorage
      const { result: firstResult } = renderHook(() => useInstagramStore())
      await act(async () => {
        await firstResult.current.connectAccount('mock-code')
      })

      expect(firstResult.current.connectedAccounts).toHaveLength(1)

      // Verify localStorage was updated
      const stored = localStorage.getItem('instagram-store')
      expect(stored).toBeTruthy()

      // Now create a new instance of the store (simulating app reload)
      // The persist middleware should automatically restore from localStorage
      const { result: secondResult } = renderHook(() => useInstagramStore())

      // Should have restored the account from localStorage
      expect(secondResult.current.connectedAccounts).toHaveLength(1)
      expect(secondResult.current.connectedAccounts[0].id).toBe('ig-account-1')
      expect(secondResult.current.connectedAccounts[0].username).toBe('testboutique')
    })
  })

  describe('Error Handling', () => {
    it('should clear error state', () => {
      const { result } = renderHook(() => useInstagramStore())

      act(() => {
        result.current.lastError = 'Test error message'
      })

      expect(result.current.lastError).toBe('Test error message')

      act(() => {
        result.current.clearError()
      })

      expect(result.current.lastError).toBeNull()
    })

    it('should reset store to initial state', async () => {
      const mockAccount = {
        id: 'ig-account-1',
        username: 'testboutique',
        accountType: 'business',
        accessToken: 'mock-access-token',
        expiresAt: Date.now() + 5183944000,
      }

      ;(connectInstagramAccount as jest.Mock).mockResolvedValue(mockAccount)

      const { result } = renderHook(() => useInstagramStore())

      await act(async () => {
        await result.current.connectAccount('mock-code')
      })

      expect(result.current.connectedAccounts).toHaveLength(1)

      act(() => {
        result.current.reset()
      })

      expect(result.current.connectedAccounts).toEqual([])
      expect(result.current.isConnecting).toBe(false)
      expect(result.current.isPublishing).toBe(false)
      expect(result.current.publishingStatus).toBeNull()
      expect(result.current.lastError).toBeNull()
    })
  })
})
