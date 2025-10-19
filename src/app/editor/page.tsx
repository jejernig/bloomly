'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuthStore } from '@/stores/useAuthStore'
import { useCanvasStore } from '@/stores/useCanvasStore'
import { EditorLayout } from '@/components/editor/EditorLayout'
import { projectsAPIWithRetry } from '@/lib/api'
import { SUBSCRIPTION_LIMITS } from '@/types'
import { toast } from 'react-hot-toast'

export default function EditorPage() {
  const { user, isLoading } = useAuthStore()
  const router = useRouter()
  const searchParams = useSearchParams()
  const projectId = searchParams?.get('project')
  const templateId = searchParams?.get('template')
  const [isLoadingProject, setIsLoadingProject] = useState(false)
  const [isCheckingLimit, setIsCheckingLimit] = useState(false)
  
  const { initialize, loadProject } = useCanvasStore()

  // Authentication check
  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/auth/signin')
    }
  }, [user, isLoading, router])

  // Check project limit when creating new project
  useEffect(() => {
    const checkProjectLimit = async () => {
      // Only check limit if creating a new project (no projectId or templateId)
      if (!projectId && !templateId && user) {
        try {
          setIsCheckingLimit(true)
          
          // Get current project count
          const { data: projects } = await projectsAPIWithRetry.list()
          const currentCount = projects?.length || 0
          
          // Get user's subscription tier limits
          const subscriptionTier = user.subscriptionTier || 'free'
          const projectLimit = SUBSCRIPTION_LIMITS[subscriptionTier].projectsLimit
          
          // Check if at limit
          if (projectLimit !== -1 && currentCount >= projectLimit) {
            toast.error(`You've reached your ${projectLimit} project limit. Please upgrade to create more projects.`)
            router.push('/projects')
            return
          }
        } catch (error) {
          console.error('Failed to check project limit:', error)
          // Continue to editor on error - don't block user
        } finally {
          setIsCheckingLimit(false)
        }
      }
    }

    if (!isLoading && user) {
      checkProjectLimit()
    }
  }, [user, isLoading, projectId, templateId, router])

  // Load project if specified
  useEffect(() => {
    if (projectId) {
      // Load project from API
      const loadProjectData = async () => {
        try {
          setIsLoadingProject(true)
          
          // Fetch project from API
          const { data: project } = await projectsAPIWithRetry.get(projectId)
          
          if (project.canvasData) {
            // Load canvas state from project
            loadProject(project.canvasData)
            toast.success(`Loaded project: ${project.title}`)
          } else {
            // Initialize empty canvas if no canvas data
            initialize()
            toast.success(`Opened project: ${project.title}`)
          }
        } catch (error: any) {
          console.error('Failed to load project:', error)
          toast.error(error.message || 'Failed to load project')
          // Initialize empty canvas on error
          initialize()
        } finally {
          setIsLoadingProject(false)
        }
      }

      loadProjectData()
    } else if (templateId) {
      // Load template (placeholder for now)
      const loadTemplateData = async () => {
        try {
          // In a real app, this would fetch template from API
          initialize()
          toast.success('Template loaded')
        } catch (error) {
          console.error('Failed to load template:', error)
          toast.error('Failed to load template')
          initialize()
        }
      }

      loadTemplateData()
    } else {
      // Initialize empty canvas
      initialize()
    }
  }, [projectId, templateId, initialize, loadProject])

  if (isLoading || isLoadingProject || isCheckingLimit) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">
            {isLoadingProject ? 'Loading project...' : isCheckingLimit ? 'Checking limits...' : 'Loading...'}
          </p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return <EditorLayout projectId={projectId} />
}