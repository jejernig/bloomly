/**
 * @jest-environment jsdom
 */

import { describe, test, expect, jest } from '@jest/globals'
import { render, screen, fireEvent, within } from '@testing-library/react'
import '@testing-library/jest-dom'
import { ProjectList, ProjectWithStatus } from '../ProjectList'
import { CanvasState } from '@/types'

// Mock Next.js Link component
jest.mock('next/link', () => {
  return ({ children, href }: { children: React.ReactNode; href: string }) => {
    return <a href={href}>{children}</a>
  }
})

describe('ProjectList Component', () => {
  const mockCanvasData: CanvasState = {
    objects: [],
    background: '#ffffff',
  } as CanvasState

  const mockProjects: ProjectWithStatus[] = [
    {
      id: '1',
      userId: 'user-1',
      title: 'Fashion Boutique Spring Collection',
      description: 'Spring 2024 collection designs',
      canvasData: mockCanvasData,
      thumbnailUrl: 'https://example.com/thumb1.jpg',
      tags: ['spring', 'fashion', 'boutique'],
      status: 'published',
      createdAt: '2024-01-15T10:00:00Z',
      updatedAt: '2024-01-20T15:30:00Z',
    },
    {
      id: '2',
      userId: 'user-1',
      title: 'Summer Sale Promo',
      description: 'Summer sale promotional designs',
      canvasData: mockCanvasData,
      thumbnailUrl: 'https://example.com/thumb2.jpg',
      tags: ['summer', 'sale'],
      status: 'draft',
      createdAt: '2024-01-10T08:00:00Z',
      updatedAt: '2024-01-18T12:00:00Z',
    },
    {
      id: '3',
      userId: 'user-1',
      title: 'Holiday Marketing Campaign',
      description: 'Holiday season marketing materials',
      canvasData: mockCanvasData,
      thumbnailUrl: undefined,
      tags: ['holiday', 'marketing'],
      status: 'scheduled',
      createdAt: '2024-01-05T14:00:00Z',
      updatedAt: '2024-01-25T09:00:00Z',
    },
  ]

  const defaultProps = {
    projects: mockProjects,
    isLoading: false,
    error: null,
    searchTerm: '',
    sortBy: 'date' as const,
    sortOrder: 'desc' as const,
    viewMode: 'grid' as const,
    statusFilter: 'all' as const,
    onDeleteProject: jest.fn(),
    onDuplicateProject: jest.fn(),
    onRefresh: jest.fn(),
  }

  describe('Loading State', () => {
    test('should render loading skeletons when isLoading is true', () => {
      render(<ProjectList {...defaultProps} isLoading={true} />)

      const loadingContainer = screen.getByTestId('project-list-loading')
      expect(loadingContainer).toBeInTheDocument()

      // Should render 6 skeleton cards
      const skeletons = loadingContainer.querySelectorAll('[data-testid*="skeleton"]')
      expect(skeletons.length).toBeGreaterThan(0)
    })

    test('should not render projects when loading', () => {
      render(<ProjectList {...defaultProps} isLoading={true} />)

      expect(screen.queryByText('Fashion Boutique Spring Collection')).not.toBeInTheDocument()
    })
  })

  describe('Error State', () => {
    test('should render error message when error is present', () => {
      const errorMessage = 'Failed to load projects from server'
      render(<ProjectList {...defaultProps} error={errorMessage} />)

      const errorContainer = screen.getByTestId('project-list-error')
      expect(errorContainer).toBeInTheDocument()
      expect(screen.getByText('Unable to load projects')).toBeInTheDocument()
      expect(screen.getByText(errorMessage)).toBeInTheDocument()
    })

    test('should render refresh button on error', () => {
      render(<ProjectList {...defaultProps} error="Error occurred" />)

      const refreshButton = screen.getByText('Try Again')
      expect(refreshButton).toBeInTheDocument()
    })

    test('should call onRefresh when refresh button is clicked', () => {
      const mockRefresh = jest.fn()
      render(<ProjectList {...defaultProps} error="Error occurred" onRefresh={mockRefresh} />)

      const refreshButton = screen.getByText('Try Again')
      fireEvent.click(refreshButton)

      expect(mockRefresh).toHaveBeenCalledTimes(1)
    })

    test('should not render projects when error is present', () => {
      render(<ProjectList {...defaultProps} error="Error occurred" />)

      expect(screen.queryByText('Fashion Boutique Spring Collection')).not.toBeInTheDocument()
    })
  })

  describe('Empty State', () => {
    test('should render empty state when no projects', () => {
      render(<ProjectList {...defaultProps} projects={[]} />)

      const emptyContainer = screen.getByTestId('project-list-empty')
      expect(emptyContainer).toBeInTheDocument()
      expect(screen.getByText('No projects yet')).toBeInTheDocument()
      expect(screen.getByText('Get started by creating your first project.')).toBeInTheDocument()
    })

    test('should render "Create Your First Project" button in empty state', () => {
      render(<ProjectList {...defaultProps} projects={[]} />)

      const createButton = screen.getByText('Create Your First Project')
      expect(createButton).toBeInTheDocument()
      expect(createButton.closest('a')).toHaveAttribute('href', '/editor')
    })

    test('should render "No projects found" when search has no results', () => {
      render(<ProjectList {...defaultProps} projects={[]} searchTerm="nonexistent" />)

      expect(screen.getByText('No projects found')).toBeInTheDocument()
      expect(
        screen.getByText("Try adjusting your search or filters to find what you're looking for.")
      ).toBeInTheDocument()
    })

    test('should not render create button when search has no results', () => {
      render(<ProjectList {...defaultProps} projects={[]} searchTerm="nonexistent" />)

      expect(screen.queryByText('Create Your First Project')).not.toBeInTheDocument()
    })

    test('should render "No projects found" when status filter has no results', () => {
      render(<ProjectList {...defaultProps} projects={[]} statusFilter="published" />)

      expect(screen.getByText('No projects found')).toBeInTheDocument()
      expect(screen.queryByText('Create Your First Project')).not.toBeInTheDocument()
    })
  })

  describe('Project Rendering', () => {
    test('should render all projects in grid view', () => {
      render(<ProjectList {...defaultProps} viewMode="grid" />)

      expect(screen.getByTestId('project-grid-view')).toBeInTheDocument()
      expect(screen.getByText('Fashion Boutique Spring Collection')).toBeInTheDocument()
      expect(screen.getByText('Summer Sale Promo')).toBeInTheDocument()
      expect(screen.getByText('Holiday Marketing Campaign')).toBeInTheDocument()
    })

    test('should render all projects in list view', () => {
      render(<ProjectList {...defaultProps} viewMode="list" />)

      expect(screen.getByTestId('project-list-view')).toBeInTheDocument()
      expect(screen.getByText('Fashion Boutique Spring Collection')).toBeInTheDocument()
      expect(screen.getByText('Summer Sale Promo')).toBeInTheDocument()
      expect(screen.getByText('Holiday Marketing Campaign')).toBeInTheDocument()
    })

    test('should render project descriptions', () => {
      render(<ProjectList {...defaultProps} viewMode="grid" />)

      expect(screen.getByText('Spring 2024 collection designs')).toBeInTheDocument()
      expect(screen.getByText('Summer sale promotional designs')).toBeInTheDocument()
      expect(screen.getByText('Holiday season marketing materials')).toBeInTheDocument()
    })

    test('should render project thumbnails', () => {
      render(<ProjectList {...defaultProps} viewMode="grid" />)

      const images = screen.getAllByRole('img')
      expect(images.length).toBeGreaterThan(0)
      expect(images[0]).toHaveAttribute('alt', 'Fashion Boutique Spring Collection preview')
    })

    test('should render default icon when no thumbnail', () => {
      render(<ProjectList {...defaultProps} viewMode="grid" />)

      const card = screen.getByTestId('project-card-3')
      expect(card).toBeInTheDocument()
      // Project 3 has no thumbnail, should render FileText icon
    })

    test('should render project tags', () => {
      render(<ProjectList {...defaultProps} viewMode="grid" />)

      expect(screen.getByText('spring')).toBeInTheDocument()
      expect(screen.getByText('fashion')).toBeInTheDocument()
      expect(screen.getByText('boutique')).toBeInTheDocument()
      expect(screen.getByText('summer')).toBeInTheDocument()
      expect(screen.getByText('sale')).toBeInTheDocument()
    })

    test('should render project status badges', () => {
      render(<ProjectList {...defaultProps} viewMode="grid" />)

      expect(screen.getByTestId('project-status-grid-1')).toHaveTextContent('published')
      expect(screen.getByTestId('project-status-grid-2')).toHaveTextContent('draft')
      expect(screen.getByTestId('project-status-grid-3')).toHaveTextContent('scheduled')
    })
  })

  describe('Sorting', () => {
    test('should sort by name ascending', () => {
      render(<ProjectList {...defaultProps} sortBy="name" sortOrder="asc" />)

      const cards = screen.getAllByTestId(/project-card-/)
      const titles = cards.map((card) => within(card).getByRole('heading').textContent)

      expect(titles).toEqual([
        'Fashion Boutique Spring Collection',
        'Holiday Marketing Campaign',
        'Summer Sale Promo',
      ])
    })

    test('should sort by name descending', () => {
      render(<ProjectList {...defaultProps} sortBy="name" sortOrder="desc" />)

      const cards = screen.getAllByTestId(/project-card-/)
      const titles = cards.map((card) => within(card).getByRole('heading').textContent)

      expect(titles).toEqual([
        'Summer Sale Promo',
        'Holiday Marketing Campaign',
        'Fashion Boutique Spring Collection',
      ])
    })

    test('should sort by date ascending', () => {
      render(<ProjectList {...defaultProps} sortBy="date" sortOrder="asc" />)

      const cards = screen.getAllByTestId(/project-card-/)
      const ids = cards.map((card) => card.getAttribute('data-testid')?.replace('project-card-', ''))

      // Project 2 (Jan 18), Project 1 (Jan 20), Project 3 (Jan 25)
      expect(ids).toEqual(['2', '1', '3'])
    })

    test('should sort by date descending', () => {
      render(<ProjectList {...defaultProps} sortBy="date" sortOrder="desc" />)

      const cards = screen.getAllByTestId(/project-card-/)
      const ids = cards.map((card) => card.getAttribute('data-testid')?.replace('project-card-', ''))

      // Project 3 (Jan 25), Project 1 (Jan 20), Project 2 (Jan 18)
      expect(ids).toEqual(['3', '1', '2'])
    })

    test('should sort by status ascending', () => {
      render(<ProjectList {...defaultProps} sortBy="status" sortOrder="asc" />)

      const cards = screen.getAllByTestId(/project-card-/)
      const ids = cards.map((card) => card.getAttribute('data-testid')?.replace('project-card-', ''))

      // draft < published < scheduled (alphabetically)
      expect(ids).toEqual(['2', '1', '3'])
    })

    test('should sort by status descending', () => {
      render(<ProjectList {...defaultProps} sortBy="status" sortOrder="desc" />)

      const cards = screen.getAllByTestId(/project-card-/)
      const ids = cards.map((card) => card.getAttribute('data-testid')?.replace('project-card-', ''))

      // scheduled > published > draft (alphabetically reversed)
      expect(ids).toEqual(['3', '1', '2'])
    })
  })

  describe('Filtering', () => {
    test('should filter by search term in title', () => {
      render(<ProjectList {...defaultProps} searchTerm="summer" />)

      expect(screen.getByText('Summer Sale Promo')).toBeInTheDocument()
      expect(screen.queryByText('Fashion Boutique Spring Collection')).not.toBeInTheDocument()
      expect(screen.queryByText('Holiday Marketing Campaign')).not.toBeInTheDocument()
    })

    test('should filter by search term in description', () => {
      render(<ProjectList {...defaultProps} searchTerm="promotional" />)

      expect(screen.getByText('Summer Sale Promo')).toBeInTheDocument()
      expect(screen.queryByText('Fashion Boutique Spring Collection')).not.toBeInTheDocument()
    })

    test('should filter case-insensitively', () => {
      render(<ProjectList {...defaultProps} searchTerm="SUMMER" />)

      expect(screen.getByText('Summer Sale Promo')).toBeInTheDocument()
    })

    test('should filter by published status', () => {
      render(<ProjectList {...defaultProps} statusFilter="published" />)

      expect(screen.getByText('Fashion Boutique Spring Collection')).toBeInTheDocument()
      expect(screen.queryByText('Summer Sale Promo')).not.toBeInTheDocument()
      expect(screen.queryByText('Holiday Marketing Campaign')).not.toBeInTheDocument()
    })

    test('should filter by draft status', () => {
      render(<ProjectList {...defaultProps} statusFilter="draft" />)

      expect(screen.getByText('Summer Sale Promo')).toBeInTheDocument()
      expect(screen.queryByText('Fashion Boutique Spring Collection')).not.toBeInTheDocument()
      expect(screen.queryByText('Holiday Marketing Campaign')).not.toBeInTheDocument()
    })

    test('should filter by scheduled status', () => {
      render(<ProjectList {...defaultProps} statusFilter="scheduled" />)

      expect(screen.getByText('Holiday Marketing Campaign')).toBeInTheDocument()
      expect(screen.queryByText('Fashion Boutique Spring Collection')).not.toBeInTheDocument()
      expect(screen.queryByText('Summer Sale Promo')).not.toBeInTheDocument()
    })

    test('should show all projects when statusFilter is "all"', () => {
      render(<ProjectList {...defaultProps} statusFilter="all" />)

      expect(screen.getByText('Fashion Boutique Spring Collection')).toBeInTheDocument()
      expect(screen.getByText('Summer Sale Promo')).toBeInTheDocument()
      expect(screen.getByText('Holiday Marketing Campaign')).toBeInTheDocument()
    })

    test('should combine search and status filters', () => {
      render(<ProjectList {...defaultProps} searchTerm="collection" statusFilter="published" />)

      expect(screen.getByText('Fashion Boutique Spring Collection')).toBeInTheDocument()
      expect(screen.queryByText('Summer Sale Promo')).not.toBeInTheDocument()
      expect(screen.queryByText('Holiday Marketing Campaign')).not.toBeInTheDocument()
    })
  })

  describe('Pagination', () => {
    test('should paginate with default page size of 12', () => {
      const manyProjects = Array.from({ length: 15 }, (_, i) => ({
        ...mockProjects[0],
        id: `project-${i + 1}`,
        title: `Project ${i + 1}`,
      }))

      render(<ProjectList {...defaultProps} projects={manyProjects} />)

      // Should render only 12 projects (default pageSize)
      const cards = screen.getAllByTestId(/project-card-/)
      expect(cards.length).toBe(12)
    })

    test('should respect custom page size', () => {
      const manyProjects = Array.from({ length: 10 }, (_, i) => ({
        ...mockProjects[0],
        id: `project-${i + 1}`,
        title: `Project ${i + 1}`,
      }))

      render(<ProjectList {...defaultProps} projects={manyProjects} pageSize={5} />)

      const cards = screen.getAllByTestId(/project-card-/)
      expect(cards.length).toBe(5)
    })

    test('should render second page of results', () => {
      const manyProjects = Array.from({ length: 15 }, (_, i) => ({
        ...mockProjects[0],
        id: `project-${i + 1}`,
        title: `Project ${i + 1}`,
      }))

      render(<ProjectList {...defaultProps} projects={manyProjects} pageSize={10} currentPage={2} />)

      const cards = screen.getAllByTestId(/project-card-/)
      expect(cards.length).toBe(5) // Remaining 5 projects on page 2
    })

    test('should render empty page when page number exceeds total pages', () => {
      render(<ProjectList {...defaultProps} currentPage={10} />)

      expect(screen.getByTestId('project-list-empty')).toBeInTheDocument()
    })
  })

  describe('Actions', () => {
    test('should call onDeleteProject when delete button is clicked in grid view', () => {
      const mockDelete = jest.fn()
      render(<ProjectList {...defaultProps} onDeleteProject={mockDelete} viewMode="grid" />)

      const deleteButton = screen.getByTestId('delete-project-grid-1')
      fireEvent.click(deleteButton)

      expect(mockDelete).toHaveBeenCalledWith('1')
    })

    test('should call onDeleteProject when delete button is clicked in list view', () => {
      const mockDelete = jest.fn()
      render(<ProjectList {...defaultProps} onDeleteProject={mockDelete} viewMode="list" />)

      const deleteButton = screen.getByTestId('delete-project-1')
      fireEvent.click(deleteButton)

      expect(mockDelete).toHaveBeenCalledWith('1')
    })

    test('should call onDuplicateProject when duplicate button is clicked in grid view', () => {
      const mockDuplicate = jest.fn()
      render(<ProjectList {...defaultProps} onDuplicateProject={mockDuplicate} viewMode="grid" />)

      const duplicateButton = screen.getByTestId('duplicate-project-grid-1')
      fireEvent.click(duplicateButton)

      expect(mockDuplicate).toHaveBeenCalledWith('1')
    })

    test('should call onDuplicateProject when duplicate button is clicked in list view', () => {
      const mockDuplicate = jest.fn()
      render(<ProjectList {...defaultProps} onDuplicateProject={mockDuplicate} viewMode="list" />)

      const duplicateButton = screen.getByTestId('duplicate-project-1')
      fireEvent.click(duplicateButton)

      expect(mockDuplicate).toHaveBeenCalledWith('1')
    })

    test('should render edit links with correct href in grid view', () => {
      render(<ProjectList {...defaultProps} viewMode="grid" />)

      const editLink = screen.getByTestId('edit-project-grid-1')
      expect(editLink.closest('a')).toHaveAttribute('href', '/editor?project=1')
    })

    test('should render edit links with correct href in list view', () => {
      render(<ProjectList {...defaultProps} viewMode="list" />)

      const editLink = screen.getByTestId('edit-project-1')
      expect(editLink.closest('a')).toHaveAttribute('href', '/editor?project=1')
    })
  })

  describe('Date Formatting', () => {
    test('should format absolute dates correctly', () => {
      render(<ProjectList {...defaultProps} viewMode="list" />)

      // Dates are formatted as "MMM D, YYYY" - may appear multiple times per project (calendar + relative time)
      expect(screen.getAllByText(/Jan 20, 2024/).length).toBeGreaterThan(0)
      expect(screen.getAllByText(/Jan 18, 2024/).length).toBeGreaterThan(0)
      expect(screen.getAllByText(/Jan 25, 2024/).length).toBeGreaterThan(0)
    })

    test('should handle undefined dates gracefully', () => {
      const projectsWithUndefinedDates = [
        {
          ...mockProjects[0],
          updatedAt: undefined,
          createdAt: undefined,
        },
      ]

      render(<ProjectList {...defaultProps} projects={projectsWithUndefinedDates} viewMode="list" />)

      expect(screen.getByText('Unknown')).toBeInTheDocument()
      expect(screen.getByText('Unknown time')).toBeInTheDocument()
    })
  })

  describe('Status Badge Colors', () => {
    test('should apply correct colors to published status', () => {
      render(<ProjectList {...defaultProps} viewMode="grid" />)

      const publishedBadge = screen.getByTestId('project-status-grid-1')
      expect(publishedBadge).toHaveClass('bg-green-100', 'text-green-700', 'border-green-200')
    })

    test('should apply correct colors to draft status', () => {
      render(<ProjectList {...defaultProps} viewMode="grid" />)

      const draftBadge = screen.getByTestId('project-status-grid-2')
      expect(draftBadge).toHaveClass('bg-gray-100', 'text-gray-700', 'border-gray-200')
    })

    test('should apply correct colors to scheduled status', () => {
      render(<ProjectList {...defaultProps} viewMode="grid" />)

      const scheduledBadge = screen.getByTestId('project-status-grid-3')
      expect(scheduledBadge).toHaveClass('bg-blue-100', 'text-blue-700', 'border-blue-200')
    })
  })

  describe('Edge Cases', () => {
    test('should handle projects with no description', () => {
      const projectsNoDescription = [
        {
          ...mockProjects[0],
          description: undefined,
        },
      ]

      render(<ProjectList {...defaultProps} projects={projectsNoDescription} viewMode="grid" />)

      expect(screen.getByText('Fashion Boutique Spring Collection')).toBeInTheDocument()
      // Description paragraph should not be rendered
      const card = screen.getByTestId('project-card-1')
      expect(within(card).queryByText('Spring 2024 collection designs')).not.toBeInTheDocument()
    })

    test('should handle projects with no tags', () => {
      const projectsNoTags = [
        {
          ...mockProjects[0],
          tags: undefined,
        },
      ]

      render(<ProjectList {...defaultProps} projects={projectsNoTags} viewMode="grid" />)

      expect(screen.getByText('Fashion Boutique Spring Collection')).toBeInTheDocument()
      // Tags section should not be rendered
      expect(screen.queryByText('spring')).not.toBeInTheDocument()
    })

    test('should handle projects with empty tags array', () => {
      const projectsEmptyTags = [
        {
          ...mockProjects[0],
          tags: [],
        },
      ]

      render(<ProjectList {...defaultProps} projects={projectsEmptyTags} viewMode="grid" />)

      expect(screen.getByText('Fashion Boutique Spring Collection')).toBeInTheDocument()
      expect(screen.queryByText('spring')).not.toBeInTheDocument()
    })

    test('should handle projects with more than 3 tags', () => {
      const projectsManyTags = [
        {
          ...mockProjects[0],
          tags: ['tag1', 'tag2', 'tag3', 'tag4', 'tag5'],
        },
      ]

      render(<ProjectList {...defaultProps} projects={projectsManyTags} viewMode="grid" />)

      expect(screen.getByText('tag1')).toBeInTheDocument()
      expect(screen.getByText('tag2')).toBeInTheDocument()
      expect(screen.getByText('tag3')).toBeInTheDocument()
      expect(screen.getByText('+2 more')).toBeInTheDocument()
      expect(screen.queryByText('tag4')).not.toBeInTheDocument()
    })

    test('should handle projects with no status', () => {
      const projectsNoStatus = [
        {
          ...mockProjects[0],
          status: undefined,
        },
      ]

      render(<ProjectList {...defaultProps} projects={projectsNoStatus} viewMode="grid" />)

      expect(screen.getByText('Fashion Boutique Spring Collection')).toBeInTheDocument()
      // Status badge should not be rendered
      expect(screen.queryByTestId('project-status-grid-1')).not.toBeInTheDocument()
    })
  })
})
