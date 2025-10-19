import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Project, CanvasState, APIResponse } from '@/types'
import { projectsAPIWithRetry, showErrorToast, showSuccessToast } from '@/lib/api'

interface ProjectStore {
  // State
  projects: Project[]
  selectedProject: Project | null
  isLoading: boolean
  error: string | null
  lastFetch: number | null

  // Actions - Project CRUD
  fetchProjects: () => Promise<void>
  fetchProject: (id: string) => Promise<Project | null>
  createProject: (data: {
    title: string
    description?: string
    canvasData: CanvasState
    thumbnailUrl?: string
    tags?: string[]
  }) => Promise<Project | null>
  updateProject: (
    id: string,
    data: Partial<{
      title: string
      description: string
      canvasData: CanvasState
      thumbnailUrl: string
      tags: string[]
    }>
  ) => Promise<Project | null>
  deleteProject: (id: string) => Promise<boolean>
  saveCanvas: (
    projectId: string,
    canvasData: CanvasState,
    thumbnailUrl?: string
  ) => Promise<Project | null>

  // Actions - State Management
  selectProject: (project: Project | null) => void
  clearError: () => void
  invalidateCache: () => void
  getProjectById: (id: string) => Project | undefined

  // Optimistic Updates
  optimisticUpdate: (id: string, updates: Partial<Project>) => void
  rollbackOptimisticUpdate: (id: string, original: Project) => void
}

export const useProjectStore = create<ProjectStore>()(
  persist(
    (set, get) => ({
      // Initial State
      projects: [],
      selectedProject: null,
      isLoading: false,
      error: null,
      lastFetch: null,

      // Fetch all projects
      fetchProjects: async () => {
        // Cache for 5 minutes
        const now = Date.now()
        const lastFetch = get().lastFetch
        if (lastFetch && now - lastFetch < 5 * 60 * 1000) {
          // Return cached data if less than 5 minutes old
          return
        }

        set({ isLoading: true, error: null })

        try {
          const response = await projectsAPIWithRetry.list()

          if (response.success && response.data) {
            set({
              projects: response.data,
              isLoading: false,
              lastFetch: now,
            })
          } else {
            throw new Error(response.error || 'Failed to load projects')
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to load projects'
          set({ error: errorMessage, isLoading: false })
          showErrorToast(error)
        }
      },

      // Fetch single project by ID
      fetchProject: async (id: string) => {
        set({ isLoading: true, error: null })

        try {
          const response = await projectsAPIWithRetry.get(id)

          if (response.success && response.data) {
            // Update projects list with fetched project
            const projects = get().projects
            const existingIndex = projects.findIndex((p) => p.id === id)

            if (existingIndex >= 0) {
              projects[existingIndex] = response.data
              set({ projects: [...projects] })
            } else {
              set({ projects: [...projects, response.data] })
            }

            set({ selectedProject: response.data, isLoading: false })
            return response.data
          } else {
            throw new Error(response.error || 'Failed to load project')
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to load project'
          set({ error: errorMessage, isLoading: false })
          showErrorToast(error)
          return null
        }
      },

      // Create new project
      createProject: async (data) => {
        set({ isLoading: true, error: null })

        try {
          const response = await projectsAPIWithRetry.create(data)

          if (response.success && response.data) {
            const newProject = response.data

            // Add to projects list
            set({
              projects: [newProject, ...get().projects],
              selectedProject: newProject,
              isLoading: false,
              lastFetch: null, // Invalidate cache
            })

            showSuccessToast('Project created successfully')
            return newProject
          } else {
            throw new Error(response.error || 'Failed to create project')
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to create project'
          set({ error: errorMessage, isLoading: false })
          showErrorToast(error)
          return null
        }
      },

      // Update existing project
      updateProject: async (id, data) => {
        set({ isLoading: true, error: null })

        try {
          const response = await projectsAPIWithRetry.update(id, data)

          if (response.success && response.data) {
            const updatedProject = response.data

            // Update in projects list
            const projects = get().projects.map((p) =>
              p.id === id ? updatedProject : p
            )

            set({
              projects,
              selectedProject:
                get().selectedProject?.id === id ? updatedProject : get().selectedProject,
              isLoading: false,
              lastFetch: null, // Invalidate cache
            })

            showSuccessToast('Project updated successfully')
            return updatedProject
          } else {
            throw new Error(response.error || 'Failed to update project')
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to update project'
          set({ error: errorMessage, isLoading: false })
          showErrorToast(error)
          return null
        }
      },

      // Delete project
      deleteProject: async (id) => {
        set({ isLoading: true, error: null })

        try {
          const response = await projectsAPIWithRetry.delete(id)

          if (response.success) {
            // Remove from projects list
            const projects = get().projects.filter((p) => p.id !== id)

            set({
              projects,
              selectedProject:
                get().selectedProject?.id === id ? null : get().selectedProject,
              isLoading: false,
              lastFetch: null, // Invalidate cache
            })

            showSuccessToast('Project deleted successfully')
            return true
          } else {
            throw new Error(response.error || 'Failed to delete project')
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to delete project'
          set({ error: errorMessage, isLoading: false })
          showErrorToast(error)
          return false
        }
      },

      // Save canvas state to project
      saveCanvas: async (projectId, canvasData, thumbnailUrl) => {
        set({ isLoading: true, error: null })

        try {
          const response = await projectsAPIWithRetry.saveCanvas(
            projectId,
            canvasData,
            thumbnailUrl
          )

          if (response.success && response.data) {
            const updatedProject = response.data

            // Update in projects list
            const projects = get().projects.map((p) =>
              p.id === projectId ? updatedProject : p
            )

            set({
              projects,
              selectedProject:
                get().selectedProject?.id === projectId
                  ? updatedProject
                  : get().selectedProject,
              isLoading: false,
              lastFetch: null, // Invalidate cache
            })

            showSuccessToast('Canvas saved successfully')
            return updatedProject
          } else {
            throw new Error(response.error || 'Failed to save canvas')
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to save canvas'
          set({ error: errorMessage, isLoading: false })
          showErrorToast(error)
          return null
        }
      },

      // Select project
      selectProject: (project) => {
        set({ selectedProject: project })
      },

      // Clear error
      clearError: () => {
        set({ error: null })
      },

      // Invalidate cache (force refetch on next fetchProjects call)
      invalidateCache: () => {
        set({ lastFetch: null })
      },

      // Get project by ID from local cache
      getProjectById: (id) => {
        return get().projects.find((p) => p.id === id)
      },

      // Optimistic update (update UI before API call completes)
      optimisticUpdate: (id, updates) => {
        const projects = get().projects.map((p) =>
          p.id === id ? { ...p, ...updates } : p
        )

        set({
          projects,
          selectedProject:
            get().selectedProject?.id === id
              ? { ...get().selectedProject!, ...updates }
              : get().selectedProject,
        })
      },

      // Rollback optimistic update (if API call fails)
      rollbackOptimisticUpdate: (id, original) => {
        const projects = get().projects.map((p) =>
          p.id === id ? original : p
        )

        set({
          projects,
          selectedProject:
            get().selectedProject?.id === id ? original : get().selectedProject,
        })
      },
    }),
    {
      name: 'project-storage', // Storage key
      partialize: (state) => ({
        // Only persist projects and selectedProject, not loading/error states
        projects: state.projects,
        selectedProject: state.selectedProject,
        lastFetch: state.lastFetch,
      }),
    }
  )
)
