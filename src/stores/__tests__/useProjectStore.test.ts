/**
 * T063: Project store unit tests
 * Tests project state management with Zustand store
 */

import { act, renderHook, waitFor } from '@testing-library/react'
import { useProjectStore } from '../useProjectStore'
import { projectsAPIWithRetry } from '@/lib/api'
import { Project, CanvasState } from '@/types'

// Mock the API
jest.mock('@/lib/api', () => ({
  projectsAPIWithRetry: {
    list: jest.fn(),
    get: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    saveCanvas: jest.fn(),
  },
  showErrorToast: jest.fn(),
  showSuccessToast: jest.fn(),
}))

// Mock react-hot-toast
jest.mock('react-hot-toast', () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
  },
}))

const mockProjectsAPI = projectsAPIWithRetry as jest.Mocked<typeof projectsAPIWithRetry>

const mockCanvasState: CanvasState = {
  version: '1.0',
  objects: [],
  background: '#ffffff',
}

const mockProject1: Project = {
  id: '1',
  userId: 'user-1',
  title: 'Test Project 1',
  description: 'Test description 1',
  canvasData: mockCanvasState,
  thumbnailUrl: 'https://example.com/thumb1.jpg',
  tags: ['fashion', 'summer'],
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
}

const mockProject2: Project = {
  id: '2',
  userId: 'user-1',
  title: 'Test Project 2',
  description: 'Test description 2',
  canvasData: mockCanvasState,
  thumbnailUrl: 'https://example.com/thumb2.jpg',
  tags: ['boutique'],
  createdAt: '2024-01-02T00:00:00Z',
  updatedAt: '2024-01-02T00:00:00Z',
}

describe('useProjectStore', () => {
  beforeEach(() => {
    jest.clearAllMocks()

    // Reset store state completely
    useProjectStore.setState({
      projects: [],
      selectedProject: null,
      isLoading: false,
      error: null,
      lastFetch: null,
    })
  })

  describe('Initial State', () => {
    test('should have correct initial state', () => {
      const { result } = renderHook(() => useProjectStore())

      expect(result.current.projects).toEqual([])
      expect(result.current.selectedProject).toBeNull()
      expect(result.current.isLoading).toBe(false)
      expect(result.current.error).toBeNull()
    })
  })

  describe('fetchProjects', () => {
    test('should fetch projects successfully', async () => {
      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1, mockProject2],
      })

      const { result } = renderHook(() => useProjectStore())

      await act(async () => {
        await result.current.fetchProjects()
      })

      expect(result.current.projects).toHaveLength(2)
      expect(result.current.projects[0]).toEqual(mockProject1)
      expect(result.current.projects[1]).toEqual(mockProject2)
      expect(result.current.isLoading).toBe(false)
      expect(result.current.error).toBeNull()
    })

    test('should set loading state during fetch', async () => {
      let resolvePromise: any
      mockProjectsAPI.list.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolvePromise = resolve
          })
      )

      const { result } = renderHook(() => useProjectStore())

      act(() => {
        result.current.fetchProjects()
      })

      expect(result.current.isLoading).toBe(true)

      await act(async () => {
        resolvePromise({ success: true, data: [] })
      })

      expect(result.current.isLoading).toBe(false)
    })

    test('should handle fetch error', async () => {
      const errorMessage = 'Failed to load projects'
      mockProjectsAPI.list.mockRejectedValue(new Error(errorMessage))

      const { result } = renderHook(() => useProjectStore())

      await act(async () => {
        await result.current.fetchProjects()
      })

      expect(result.current.error).toBe(errorMessage)
      expect(result.current.projects).toEqual([])
      expect(result.current.isLoading).toBe(false)
    })

    test('should handle unsuccessful API response', async () => {
      const errorMessage = 'Server error'
      mockProjectsAPI.list.mockResolvedValue({
        success: false,
        error: errorMessage,
      })

      const { result } = renderHook(() => useProjectStore())

      await act(async () => {
        await result.current.fetchProjects()
      })

      expect(result.current.error).toBe(errorMessage)
      expect(result.current.projects).toEqual([])
    })

    test('should cache results for 5 minutes', async () => {
      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1],
      })

      const { result } = renderHook(() => useProjectStore())

      // First fetch
      await act(async () => {
        await result.current.fetchProjects()
      })

      expect(mockProjectsAPI.list).toHaveBeenCalledTimes(1)

      // Second fetch within 5 minutes should use cache
      await act(async () => {
        await result.current.fetchProjects()
      })

      expect(mockProjectsAPI.list).toHaveBeenCalledTimes(1) // Still only called once
    })

    test('should refetch after cache invalidation', async () => {
      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1],
      })

      const { result } = renderHook(() => useProjectStore())

      // First fetch
      await act(async () => {
        await result.current.fetchProjects()
      })

      expect(mockProjectsAPI.list).toHaveBeenCalledTimes(1)

      // Invalidate cache
      act(() => {
        result.current.invalidateCache()
      })

      // Fetch again should make new API call
      await act(async () => {
        await result.current.fetchProjects()
      })

      expect(mockProjectsAPI.list).toHaveBeenCalledTimes(2)
    })
  })

  describe('fetchProject', () => {
    test('should fetch single project successfully', async () => {
      mockProjectsAPI.get.mockResolvedValue({
        success: true,
        data: mockProject1,
      })

      const { result } = renderHook(() => useProjectStore())

      let fetchedProject: Project | null = null
      await act(async () => {
        fetchedProject = await result.current.fetchProject('1')
      })

      expect(fetchedProject).toEqual(mockProject1)
      expect(result.current.selectedProject).toEqual(mockProject1)
      expect(result.current.projects).toContainEqual(mockProject1)
    })

    test('should update existing project in list', async () => {
      const { result } = renderHook(() => useProjectStore())

      // Set initial projects
      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1, mockProject2],
      })

      await act(async () => {
        await result.current.fetchProjects()
      })

      // Fetch updated version of project 1
      const updatedProject = { ...mockProject1, title: 'Updated Title' }
      mockProjectsAPI.get.mockResolvedValue({
        success: true,
        data: updatedProject,
      })

      await act(async () => {
        await result.current.fetchProject('1')
      })

      const project = result.current.projects.find((p) => p.id === '1')
      expect(project?.title).toBe('Updated Title')
    })

    test('should handle fetch project error', async () => {
      const errorMessage = 'Project not found'
      mockProjectsAPI.get.mockRejectedValue(new Error(errorMessage))

      const { result } = renderHook(() => useProjectStore())

      let fetchedProject: Project | null = null
      await act(async () => {
        fetchedProject = await result.current.fetchProject('999')
      })

      expect(fetchedProject).toBeNull()
      expect(result.current.error).toBe(errorMessage)
    })
  })

  describe('createProject', () => {
    test('should create project successfully', async () => {
      const newProjectData = {
        title: 'New Project',
        description: 'New description',
        canvasData: mockCanvasState,
        thumbnailUrl: 'https://example.com/new-thumb.jpg',
        tags: ['new'],
      }

      const createdProject: Project = {
        id: '3',
        userId: 'user-1',
        ...newProjectData,
        createdAt: '2024-01-03T00:00:00Z',
        updatedAt: '2024-01-03T00:00:00Z',
      }

      mockProjectsAPI.create.mockResolvedValue({
        success: true,
        data: createdProject,
      })

      const { result } = renderHook(() => useProjectStore())

      let project: Project | null = null
      await act(async () => {
        project = await result.current.createProject(newProjectData)
      })

      expect(project).toEqual(createdProject)
      expect(result.current.projects).toContainEqual(createdProject)
      expect(result.current.selectedProject).toEqual(createdProject)
      expect(result.current.projects[0]).toEqual(createdProject) // Should be first in list
    })

    test('should handle create project error', async () => {
      const errorMessage = 'Failed to create project'
      mockProjectsAPI.create.mockRejectedValue(new Error(errorMessage))

      const { result } = renderHook(() => useProjectStore())

      let project: Project | null = null
      await act(async () => {
        project = await result.current.createProject({
          title: 'New Project',
          canvasData: mockCanvasState,
        })
      })

      expect(project).toBeNull()
      expect(result.current.error).toBe(errorMessage)
      expect(result.current.projects).toHaveLength(0)
    })
  })

  describe('updateProject', () => {
    test('should update project successfully', async () => {
      const { result } = renderHook(() => useProjectStore())

      // Set initial project
      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1],
      })

      await act(async () => {
        await result.current.fetchProjects()
      })

      // Update project
      const updatedData = { title: 'Updated Title', description: 'Updated description' }
      const updatedProject = { ...mockProject1, ...updatedData }

      mockProjectsAPI.update.mockResolvedValue({
        success: true,
        data: updatedProject,
      })

      let project: Project | null = null
      await act(async () => {
        project = await result.current.updateProject('1', updatedData)
      })

      expect(project).toEqual(updatedProject)
      const storedProject = result.current.projects.find((p) => p.id === '1')
      expect(storedProject).toEqual(updatedProject)
    })

    test('should update selected project if updating current selection', async () => {
      const { result } = renderHook(() => useProjectStore())

      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1],
      })

      await act(async () => {
        await result.current.fetchProjects()
        result.current.selectProject(mockProject1)
      })

      const updatedProject = { ...mockProject1, title: 'Updated Title' }
      mockProjectsAPI.update.mockResolvedValue({
        success: true,
        data: updatedProject,
      })

      await act(async () => {
        await result.current.updateProject('1', { title: 'Updated Title' })
      })

      expect(result.current.selectedProject?.title).toBe('Updated Title')
    })

    test('should not affect selected project if updating different project', async () => {
      const { result } = renderHook(() => useProjectStore())

      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1, mockProject2],
      })

      await act(async () => {
        await result.current.fetchProjects()
        result.current.selectProject(mockProject1)
      })

      const updatedProject2 = { ...mockProject2, title: 'Updated Project 2' }
      mockProjectsAPI.update.mockResolvedValue({
        success: true,
        data: updatedProject2,
      })

      await act(async () => {
        await result.current.updateProject('2', { title: 'Updated Project 2' })
      })

      expect(result.current.selectedProject).toEqual(mockProject1) // Unchanged
    })

    test('should handle update project error', async () => {
      const { result } = renderHook(() => useProjectStore())

      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1],
      })

      await act(async () => {
        await result.current.fetchProjects()
      })

      const errorMessage = 'Failed to update project'
      mockProjectsAPI.update.mockRejectedValue(new Error(errorMessage))

      let project: Project | null = null
      await act(async () => {
        project = await result.current.updateProject('1', { title: 'New Title' })
      })

      expect(project).toBeNull()
      expect(result.current.error).toBe(errorMessage)

      // Original project should be unchanged
      const storedProject = result.current.projects.find((p) => p.id === '1')
      expect(storedProject).toEqual(mockProject1)
    })
  })

  describe('deleteProject', () => {
    test('should delete project successfully', async () => {
      const { result } = renderHook(() => useProjectStore())

      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1, mockProject2],
      })

      await act(async () => {
        await result.current.fetchProjects()
      })

      mockProjectsAPI.delete.mockResolvedValue({
        success: true,
      })

      let success = false
      await act(async () => {
        success = await result.current.deleteProject('1')
      })

      expect(success).toBe(true)
      expect(result.current.projects).toHaveLength(1)
      expect(result.current.projects.find((p) => p.id === '1')).toBeUndefined()
      expect(result.current.projects[0]).toEqual(mockProject2)
    })

    test('should clear selected project if deleting current selection', async () => {
      const { result } = renderHook(() => useProjectStore())

      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1, mockProject2],
      })

      await act(async () => {
        await result.current.fetchProjects()
        result.current.selectProject(mockProject1)
      })

      mockProjectsAPI.delete.mockResolvedValue({
        success: true,
      })

      await act(async () => {
        await result.current.deleteProject('1')
      })

      expect(result.current.selectedProject).toBeNull()
    })

    test('should not affect selected project if deleting different project', async () => {
      const { result } = renderHook(() => useProjectStore())

      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1, mockProject2],
      })

      await act(async () => {
        await result.current.fetchProjects()
        result.current.selectProject(mockProject1)
      })

      mockProjectsAPI.delete.mockResolvedValue({
        success: true,
      })

      await act(async () => {
        await result.current.deleteProject('2')
      })

      expect(result.current.selectedProject).toEqual(mockProject1)
    })

    test('should handle delete project error', async () => {
      const { result } = renderHook(() => useProjectStore())

      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1],
      })

      await act(async () => {
        await result.current.fetchProjects()
      })

      const errorMessage = 'Failed to delete project'
      mockProjectsAPI.delete.mockRejectedValue(new Error(errorMessage))

      let success = false
      await act(async () => {
        success = await result.current.deleteProject('1')
      })

      expect(success).toBe(false)
      expect(result.current.error).toBe(errorMessage)
      expect(result.current.projects).toHaveLength(1) // Not deleted
    })
  })

  describe('saveCanvas', () => {
    test('should save canvas successfully', async () => {
      const { result } = renderHook(() => useProjectStore())

      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1],
      })

      await act(async () => {
        await result.current.fetchProjects()
      })

      const newCanvasData: CanvasState = {
        version: '1.0',
        objects: [
          {
            id: 'text-1',
            type: 'text',
            x: 100,
            y: 100,
            width: 200,
            height: 50,
            rotation: 0,
            opacity: 1,
            locked: false,
            visible: true,
            properties: {
              text: 'Hello World',
              fontSize: 24,
              fontFamily: 'Arial',
              color: '#000000',
              textAlign: 'left',
            },
          },
        ],
        background: '#ffffff',
      }

      const updatedProject = {
        ...mockProject1,
        canvasData: newCanvasData,
        thumbnailUrl: 'https://example.com/new-thumb.jpg',
      }

      mockProjectsAPI.saveCanvas.mockResolvedValue({
        success: true,
        data: updatedProject,
      })

      let project: Project | null = null
      await act(async () => {
        project = await result.current.saveCanvas(
          '1',
          newCanvasData,
          'https://example.com/new-thumb.jpg'
        )
      })

      expect(project).toEqual(updatedProject)
      const storedProject = result.current.projects.find((p) => p.id === '1')
      expect(storedProject?.canvasData).toEqual(newCanvasData)
    })

    test('should handle save canvas error', async () => {
      const { result } = renderHook(() => useProjectStore())

      const errorMessage = 'Failed to save canvas'
      mockProjectsAPI.saveCanvas.mockRejectedValue(new Error(errorMessage))

      let project: Project | null = null
      await act(async () => {
        project = await result.current.saveCanvas('1', mockCanvasState)
      })

      expect(project).toBeNull()
      expect(result.current.error).toBe(errorMessage)
    })
  })

  describe('State Management', () => {
    test('should select project', () => {
      const { result } = renderHook(() => useProjectStore())

      act(() => {
        result.current.selectProject(mockProject1)
      })

      expect(result.current.selectedProject).toEqual(mockProject1)
    })

    test('should clear selected project', () => {
      const { result } = renderHook(() => useProjectStore())

      act(() => {
        result.current.selectProject(mockProject1)
      })

      expect(result.current.selectedProject).toEqual(mockProject1)

      act(() => {
        result.current.selectProject(null)
      })

      expect(result.current.selectedProject).toBeNull()
    })

    test('should clear error', async () => {
      mockProjectsAPI.list.mockRejectedValue(new Error('Test error'))

      const { result } = renderHook(() => useProjectStore())

      await act(async () => {
        await result.current.fetchProjects()
      })

      expect(result.current.error).toBe('Test error')

      act(() => {
        result.current.clearError()
      })

      expect(result.current.error).toBeNull()
    })

    test('should get project by ID', async () => {
      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1, mockProject2],
      })

      const { result } = renderHook(() => useProjectStore())

      await act(async () => {
        await result.current.fetchProjects()
      })

      const project = result.current.getProjectById('1')
      expect(project).toEqual(mockProject1)

      const nonExistent = result.current.getProjectById('999')
      expect(nonExistent).toBeUndefined()
    })
  })

  describe('Optimistic Updates', () => {
    test('should optimistically update project', async () => {
      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1],
      })

      const { result } = renderHook(() => useProjectStore())

      await act(async () => {
        await result.current.fetchProjects()
      })

      act(() => {
        result.current.optimisticUpdate('1', { title: 'Optimistic Title' })
      })

      const project = result.current.projects.find((p) => p.id === '1')
      expect(project?.title).toBe('Optimistic Title')
    })

    test('should rollback optimistic update', async () => {
      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1],
      })

      const { result } = renderHook(() => useProjectStore())

      await act(async () => {
        await result.current.fetchProjects()
      })

      act(() => {
        result.current.optimisticUpdate('1', { title: 'Optimistic Title' })
      })

      let project = result.current.projects.find((p) => p.id === '1')
      expect(project?.title).toBe('Optimistic Title')

      act(() => {
        result.current.rollbackOptimisticUpdate('1', mockProject1)
      })

      project = result.current.projects.find((p) => p.id === '1')
      expect(project?.title).toBe(mockProject1.title)
    })

    test('should optimistically update selected project', async () => {
      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1],
      })

      const { result } = renderHook(() => useProjectStore())

      await act(async () => {
        await result.current.fetchProjects()
        result.current.selectProject(mockProject1)
      })

      act(() => {
        result.current.optimisticUpdate('1', { title: 'Optimistic Title' })
      })

      expect(result.current.selectedProject?.title).toBe('Optimistic Title')
    })
  })

  describe('Cache Management', () => {
    test('should invalidate cache', async () => {
      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1],
      })

      const { result } = renderHook(() => useProjectStore())

      await act(async () => {
        await result.current.fetchProjects()
      })

      expect(result.current.lastFetch).not.toBeNull()

      act(() => {
        result.current.invalidateCache()
      })

      expect(result.current.lastFetch).toBeNull()
    })

    test('should refetch after cache expiration (5 minutes)', async () => {
      jest.useFakeTimers()

      mockProjectsAPI.list.mockResolvedValue({
        success: true,
        data: [mockProject1],
      })

      const { result } = renderHook(() => useProjectStore())

      // First fetch
      await act(async () => {
        await result.current.fetchProjects()
      })

      expect(mockProjectsAPI.list).toHaveBeenCalledTimes(1)

      // Advance time by 6 minutes
      jest.advanceTimersByTime(6 * 60 * 1000)

      // Second fetch should make new API call
      await act(async () => {
        await result.current.fetchProjects()
      })

      expect(mockProjectsAPI.list).toHaveBeenCalledTimes(2)

      jest.useRealTimers()
    })
  })
})
