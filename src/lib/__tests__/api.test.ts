/**
 * @jest-environment jsdom
 */

import { describe, test, expect, jest, beforeEach, afterEach } from '@jest/globals'
import {
  APIError,
  apiRequest,
  projectsAPI,
  projectsAPIWithRetry,
  isAPIError,
  handleAPIError,
  showErrorToast,
  showSuccessToast,
} from '../api'
import { Project, CanvasState, APIResponse } from '@/types'
import { toast } from 'react-hot-toast'

// Mock fetch globally
global.fetch = jest.fn() as jest.MockedFunction<typeof fetch>

// Mock react-hot-toast
jest.mock('react-hot-toast', () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
  },
}))

describe('api.ts', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(global.fetch as jest.MockedFunction<typeof fetch>).mockClear()
  })

  afterEach(() => {
    jest.clearAllTimers()
  })

  describe('APIError', () => {
    test('should create APIError with status, message, and details', () => {
      const error = new APIError(404, 'Not found', { id: '123' })

      expect(error).toBeInstanceOf(Error)
      expect(error).toBeInstanceOf(APIError)
      expect(error.name).toBe('APIError')
      expect(error.status).toBe(404)
      expect(error.message).toBe('Not found')
      expect(error.details).toEqual({ id: '123' })
    })

    test('should create APIError without details', () => {
      const error = new APIError(500, 'Server error')

      expect(error.status).toBe(500)
      expect(error.message).toBe('Server error')
      expect(error.details).toBeUndefined()
    })

    test('should have proper prototype chain', () => {
      const error = new APIError(401, 'Unauthorized')

      expect(error instanceof Error).toBe(true)
      expect(error instanceof APIError).toBe(true)
    })
  })

  describe('apiRequest()', () => {
    const mockResponse = (status: number, data: any) => {
      return Promise.resolve({
        ok: status >= 200 && status < 300,
        status,
        json: async () => data,
      } as Response)
    }

    test('should make successful GET request', async () => {
      const mockData = { success: true, data: [{ id: '1', title: 'Project 1' }] }
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockReturnValue(mockResponse(200, mockData))

      const result = await apiRequest('/projects')

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3060/api/projects',
        expect.objectContaining({
          headers: { 'Content-Type': 'application/json' },
        })
      )
      expect(result).toEqual(mockData)
    })

    test('should make successful POST request with body', async () => {
      const requestData = { title: 'New Project', description: 'Test' }
      const mockData = { success: true, data: { id: '1', ...requestData } }
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockReturnValue(mockResponse(201, mockData))

      const result = await apiRequest('/projects', {
        method: 'POST',
        body: JSON.stringify(requestData),
      })

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3060/api/projects',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(requestData),
          headers: { 'Content-Type': 'application/json' },
        })
      )
      expect(result).toEqual(mockData)
    })

    test('should merge custom headers with default headers', async () => {
      const mockData = { success: true, data: [] }
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockReturnValue(mockResponse(200, mockData))

      await apiRequest('/projects', {
        headers: { Authorization: 'Bearer token123' },
      })

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3060/api/projects',
        expect.objectContaining({
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer token123',
          },
        })
      )
    })

    test('should throw APIError on 4xx response', async () => {
      const errorData = { error: 'Not found' }
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockReturnValue(mockResponse(404, errorData))

      await expect(apiRequest('/projects/invalid-id')).rejects.toThrow(APIError)
      await expect(apiRequest('/projects/invalid-id')).rejects.toMatchObject({
        status: 404,
        message: 'Not found',
        details: errorData,
      })
    })

    test('should throw APIError on 5xx response', async () => {
      const errorData = { error: 'Internal server error' }
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockReturnValue(mockResponse(500, errorData))

      await expect(apiRequest('/projects')).rejects.toThrow(APIError)
      await expect(apiRequest('/projects')).rejects.toMatchObject({
        status: 500,
        message: 'Internal server error',
      })
    })

    test('should throw generic APIError on network failure', async () => {
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockRejectedValue(
        new Error('Network error')
      )

      await expect(apiRequest('/projects')).rejects.toThrow(APIError)
      await expect(apiRequest('/projects')).rejects.toMatchObject({
        status: 500,
        message: 'Network error or server unavailable',
      })
    })

    test('should use default API_BASE_URL', async () => {
      const mockData = { success: true, data: [] }
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockReturnValue(mockResponse(200, mockData))

      await apiRequest('/projects')

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/projects'),
        expect.any(Object)
      )
    })
  })

  describe('projectsAPI', () => {
    const mockProject: Project = {
      id: '1',
      userId: 'user-1',
      title: 'Test Project',
      description: 'Test description',
      canvasData: { objects: [], background: '#ffffff' } as CanvasState,
      thumbnailUrl: 'https://example.com/thumb.jpg',
      tags: ['fashion', 'boutique'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    beforeEach(() => {
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockClear()
    })

    test('list() should fetch all projects', async () => {
      const mockData: APIResponse<Project[]> = {
        success: true,
        data: [mockProject],
      }
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockData,
      } as Response)

      const result = await projectsAPI.list()

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3060/api/projects',
        expect.any(Object)
      )
      expect(result).toEqual(mockData)
      expect(result.data).toHaveLength(1)
    })

    test('get() should fetch specific project by ID', async () => {
      const mockData: APIResponse<Project> = {
        success: true,
        data: mockProject,
      }
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockData,
      } as Response)

      const result = await projectsAPI.get('1')

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3060/api/projects/1',
        expect.any(Object)
      )
      expect(result.data?.id).toBe('1')
    })

    test('create() should create new project', async () => {
      const createData = {
        title: 'New Project',
        description: 'New description',
        canvasData: { objects: [], background: '#ffffff' } as CanvasState,
        thumbnailUrl: 'https://example.com/new-thumb.jpg',
        tags: ['new', 'test'],
      }
      const mockData: APIResponse<Project> = {
        success: true,
        data: { ...mockProject, ...createData },
      }
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => mockData,
      } as Response)

      const result = await projectsAPI.create(createData)

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3060/api/projects',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(createData),
        })
      )
      expect(result.data?.title).toBe('New Project')
    })

    test('update() should update existing project', async () => {
      const updateData = {
        title: 'Updated Project',
        description: 'Updated description',
      }
      const mockData: APIResponse<Project> = {
        success: true,
        data: { ...mockProject, ...updateData },
      }
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockData,
      } as Response)

      const result = await projectsAPI.update('1', updateData)

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3060/api/projects/1',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify(updateData),
        })
      )
      expect(result.data?.title).toBe('Updated Project')
    })

    test('delete() should delete project', async () => {
      const mockData: APIResponse<void> = {
        success: true,
        data: undefined,
      }
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValue({
        ok: true,
        status: 204,
        json: async () => mockData,
      } as Response)

      const result = await projectsAPI.delete('1')

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3060/api/projects/1',
        expect.objectContaining({
          method: 'DELETE',
        })
      )
      expect(result.success).toBe(true)
    })

    test('saveCanvas() should update canvas data and thumbnail', async () => {
      const canvasData: CanvasState = {
        objects: [{ id: '1', type: 'rect', x: 0, y: 0, width: 100, height: 100 }],
        background: '#ffffff',
      } as CanvasState
      const thumbnailUrl = 'https://example.com/canvas-thumb.jpg'
      const mockData: APIResponse<Project> = {
        success: true,
        data: { ...mockProject, canvasData, thumbnailUrl },
      }
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockData,
      } as Response)

      const result = await projectsAPI.saveCanvas('1', canvasData, thumbnailUrl)

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3060/api/projects/1',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({ canvasData, thumbnailUrl }),
        })
      )
      expect(result.data?.canvasData).toEqual(canvasData)
      expect(result.data?.thumbnailUrl).toBe(thumbnailUrl)
    })

    test('saveCanvas() should update canvas data without thumbnail', async () => {
      const canvasData: CanvasState = {
        objects: [],
        background: '#000000',
      } as CanvasState
      const mockData: APIResponse<Project> = {
        success: true,
        data: { ...mockProject, canvasData },
      }
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockData,
      } as Response)

      await projectsAPI.saveCanvas('1', canvasData)

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3060/api/projects/1',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({ canvasData }),
        })
      )
    })
  })

  describe('isAPIError()', () => {
    test('should return true for APIError instance', () => {
      const error = new APIError(404, 'Not found')

      expect(isAPIError(error)).toBe(true)
    })

    test('should return false for generic Error', () => {
      const error = new Error('Generic error')

      expect(isAPIError(error)).toBe(false)
    })

    test('should return false for non-error objects', () => {
      expect(isAPIError({})).toBe(false)
      expect(isAPIError(null)).toBe(false)
      expect(isAPIError(undefined)).toBe(false)
      expect(isAPIError('error')).toBe(false)
      expect(isAPIError(123)).toBe(false)
    })
  })

  describe('handleAPIError()', () => {
    test('should return 401 message', () => {
      const error = new APIError(401, 'Unauthorized')

      expect(handleAPIError(error)).toBe('You must be logged in to perform this action')
    })

    test('should return 403 message', () => {
      const error = new APIError(403, 'Forbidden')

      expect(handleAPIError(error)).toBe('You do not have permission to perform this action')
    })

    test('should return 404 message', () => {
      const error = new APIError(404, 'Not found')

      expect(handleAPIError(error)).toBe('The requested resource was not found')
    })

    test('should return 409 message', () => {
      const error = new APIError(409, 'Conflict')

      expect(handleAPIError(error)).toBe('This action conflicts with existing data')
    })

    test('should return 422 message', () => {
      const error = new APIError(422, 'Unprocessable entity')

      expect(handleAPIError(error)).toBe('The provided data is invalid')
    })

    test('should return 429 message', () => {
      const error = new APIError(429, 'Too many requests')

      expect(handleAPIError(error)).toBe('Too many requests. Please wait a moment and try again')
    })

    test('should return 500 message', () => {
      const error = new APIError(500, 'Internal server error')

      expect(handleAPIError(error)).toBe('Server error. Please try again later')
    })

    test('should return error message for unhandled status codes', () => {
      const error = new APIError(418, "I'm a teapot")

      expect(handleAPIError(error)).toBe("I'm a teapot")
    })

    test('should return generic message for non-APIError', () => {
      const error = new Error('Generic error')

      expect(handleAPIError(error)).toBe('An unexpected error occurred')
    })

    test('should return generic message for unknown error types', () => {
      expect(handleAPIError(null)).toBe('An unexpected error occurred')
      expect(handleAPIError(undefined)).toBe('An unexpected error occurred')
      expect(handleAPIError('error string')).toBe('An unexpected error occurred')
    })
  })

  describe('showErrorToast()', () => {
    test('should show error toast with APIError message', () => {
      const error = new APIError(404, 'Not found')

      showErrorToast(error)

      expect(toast.error).toHaveBeenCalledWith('The requested resource was not found')
    })

    test('should show error toast with generic Error', () => {
      const error = new Error('Generic error')

      showErrorToast(error)

      expect(toast.error).toHaveBeenCalledWith('An unexpected error occurred')
    })

    test('should show error toast for unknown error types', () => {
      showErrorToast(null)

      expect(toast.error).toHaveBeenCalledWith('An unexpected error occurred')
    })
  })

  describe('showSuccessToast()', () => {
    test('should show success toast with custom message', () => {
      showSuccessToast('Project created successfully')

      expect(toast.success).toHaveBeenCalledWith('Project created successfully')
    })

    test('should show success toast with empty message', () => {
      showSuccessToast('')

      expect(toast.success).toHaveBeenCalledWith('')
    })
  })

  describe('apiRequestWithRetry()', () => {
    jest.useFakeTimers()

    beforeEach(() => {
      jest.clearAllTimers()
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockClear()
    })

    afterEach(() => {
      jest.runOnlyPendingTimers()
      jest.useRealTimers()
    })

    test('should succeed on first attempt', async () => {
      const mockData = { success: true, data: [] }
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockData,
      } as Response)

      const result = await projectsAPIWithRetry.list()

      expect(global.fetch).toHaveBeenCalledTimes(1)
      expect(result).toEqual(mockData)
    })

    test('should retry on 5xx error and eventually succeed', async () => {
      jest.useRealTimers()
      const mockErrorData = { error: 'Internal server error' }
      const mockSuccessData = { success: true, data: [] }

      ;(global.fetch as jest.MockedFunction<typeof fetch>)
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          json: async () => mockErrorData,
        } as Response)
        .mockResolvedValueOnce({
          ok: false,
          status: 503,
          json: async () => { error: 'Service unavailable' },
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => mockSuccessData,
        } as Response)

      const result = await projectsAPIWithRetry.list()

      expect(global.fetch).toHaveBeenCalledTimes(3)
      expect(result).toEqual(mockSuccessData)
    })

    test('should not retry on 4xx error', async () => {
      const mockErrorData = { error: 'Not found' }
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => mockErrorData,
      } as Response)

      await expect(projectsAPIWithRetry.get('invalid-id')).rejects.toThrow(APIError)

      expect(global.fetch).toHaveBeenCalledTimes(1) // No retries
    })

    test('should throw after max retries exceeded', async () => {
      jest.useRealTimers()
      const mockErrorData = { error: 'Internal server error' }
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => mockErrorData,
      } as Response)

      await expect(projectsAPIWithRetry.list()).rejects.toThrow(APIError)

      expect(global.fetch).toHaveBeenCalledTimes(4) // Initial + 3 retries
    })

    test('should use exponential backoff for retries', async () => {
      jest.useRealTimers()
      const mockErrorData = { error: 'Internal server error' }
      const mockSuccessData = { success: true, data: [] }

      ;(global.fetch as jest.MockedFunction<typeof fetch>)
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          json: async () => mockErrorData,
        } as Response)
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          json: async () => mockErrorData,
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => mockSuccessData,
        } as Response)

      const startTime = Date.now()
      await projectsAPIWithRetry.list()
      const endTime = Date.now()

      // First retry: 1000ms, second retry: 2000ms = 3000ms total minimum
      expect(endTime - startTime).toBeGreaterThanOrEqual(3000)
      expect(global.fetch).toHaveBeenCalledTimes(3)
    })
  })

  describe('projectsAPIWithRetry', () => {
    const mockProject: Project = {
      id: '1',
      userId: 'user-1',
      title: 'Test Project',
      description: 'Test description',
      canvasData: { objects: [], background: '#ffffff' } as CanvasState,
      thumbnailUrl: 'https://example.com/thumb.jpg',
      tags: ['fashion', 'boutique'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    beforeEach(() => {
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockClear()
    })

    test('list() should retry GET operations up to 3 times', async () => {
      jest.useRealTimers()
      const mockData: APIResponse<Project[]> = {
        success: true,
        data: [mockProject],
      }
      ;(global.fetch as jest.MockedFunction<typeof fetch>)
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          json: async () => ({ error: 'Server error' }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => mockData,
        } as Response)

      const result = await projectsAPIWithRetry.list()

      expect(global.fetch).toHaveBeenCalledTimes(2)
      expect(result).toEqual(mockData)
    })

    test('get() should retry GET operations up to 3 times', async () => {
      jest.useRealTimers()
      const mockData: APIResponse<Project> = {
        success: true,
        data: mockProject,
      }
      ;(global.fetch as jest.MockedFunction<typeof fetch>)
        .mockResolvedValueOnce({
          ok: false,
          status: 503,
          json: async () => ({ error: 'Service unavailable' }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => mockData,
        } as Response)

      const result = await projectsAPIWithRetry.get('1')

      expect(global.fetch).toHaveBeenCalledTimes(2)
      expect(result.data?.id).toBe('1')
    })

    test('create() should retry POST operations only once (maxRetries=1)', async () => {
      jest.useRealTimers()
      const createData = {
        title: 'New Project',
        description: 'New description',
        canvasData: { objects: [], background: '#ffffff' } as CanvasState,
      }
      const mockData: APIResponse<Project> = {
        success: true,
        data: { ...mockProject, ...createData },
      }
      ;(global.fetch as jest.MockedFunction<typeof fetch>)
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          json: async () => ({ error: 'Server error' }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          status: 201,
          json: async () => mockData,
        } as Response)

      const result = await projectsAPIWithRetry.create(createData)

      expect(global.fetch).toHaveBeenCalledTimes(2) // Initial + 1 retry
      expect(result.data?.title).toBe('New Project')
    })

    test('update() should retry PUT operations only once (maxRetries=1)', async () => {
      jest.useRealTimers()
      const updateData = { title: 'Updated Project' }
      const mockData: APIResponse<Project> = {
        success: true,
        data: { ...mockProject, ...updateData },
      }
      ;(global.fetch as jest.MockedFunction<typeof fetch>)
        .mockResolvedValueOnce({
          ok: false,
          status: 502,
          json: async () => ({ error: 'Bad gateway' }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => mockData,
        } as Response)

      const result = await projectsAPIWithRetry.update('1', updateData)

      expect(global.fetch).toHaveBeenCalledTimes(2) // Initial + 1 retry
      expect(result.data?.title).toBe('Updated Project')
    })

    test('delete() should retry DELETE operations only once (maxRetries=1)', async () => {
      jest.useRealTimers()
      const mockData: APIResponse<void> = {
        success: true,
        data: undefined,
      }
      ;(global.fetch as jest.MockedFunction<typeof fetch>)
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          json: async () => ({ error: 'Server error' }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          status: 204,
          json: async () => mockData,
        } as Response)

      const result = await projectsAPIWithRetry.delete('1')

      expect(global.fetch).toHaveBeenCalledTimes(2) // Initial + 1 retry
      expect(result.success).toBe(true)
    })

    test('saveCanvas() should use update() with maxRetries=1', async () => {
      jest.useRealTimers()
      const canvasData: CanvasState = {
        objects: [],
        background: '#ffffff',
      } as CanvasState
      const mockData: APIResponse<Project> = {
        success: true,
        data: { ...mockProject, canvasData },
      }
      ;(global.fetch as jest.MockedFunction<typeof fetch>)
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          json: async () => ({ error: 'Server error' }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => mockData,
        } as Response)

      const result = await projectsAPIWithRetry.saveCanvas('1', canvasData)

      expect(global.fetch).toHaveBeenCalledTimes(2) // Initial + 1 retry (from update)
      expect(result.data?.canvasData).toEqual(canvasData)
    })

    test('should not retry mutations on 4xx errors', async () => {
      const mockErrorData = { error: 'Validation failed' }
      ;(global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValue({
        ok: false,
        status: 422,
        json: async () => mockErrorData,
      } as Response)

      await expect(
        projectsAPIWithRetry.create({
          title: '',
          canvasData: {} as CanvasState,
        })
      ).rejects.toThrow(APIError)

      expect(global.fetch).toHaveBeenCalledTimes(1) // No retries on 4xx
    })
  })
})
