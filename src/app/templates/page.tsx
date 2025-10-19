'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuthStore } from '@/stores/useAuthStore'
import { DashboardLayout } from '@/components/dashboard/DashboardLayout'
import { TemplateGrid } from '@/components/templates/TemplateGrid'
import { TemplateFilters } from '@/components/templates/TemplateFilters'
import { TemplatePreviewModal } from '@/components/templates/TemplatePreviewModal'
import { TemplateCategory } from '@/types'

// Template type (should match TemplateGrid)
interface Template {
  id: string
  name: string
  category: TemplateCategory
  thumbnailUrl: string
  isPremium: boolean
  isFeatured: boolean
  usageCount: number
  likeCount: number
  tags: string[]
  createdAt: string
}

// Mock templates (should be imported from a shared location in production)
const mockTemplates: Template[] = [
  {
    id: '1',
    name: 'Summer Sale Banner',
    category: 'sale-promotion' as TemplateCategory,
    thumbnailUrl: '/templates/summer-sale.jpg',
    isPremium: false,
    isFeatured: true,
    usageCount: 124,
    likeCount: 45,
    tags: ['sale', 'summer', 'bright'],
    createdAt: '2024-10-15',
  },
  {
    id: '2',
    name: 'Product Showcase - Minimal',
    category: 'product-showcase' as TemplateCategory,
    thumbnailUrl: '/templates/product-minimal.jpg',
    isPremium: true,
    isFeatured: true,
    usageCount: 89,
    likeCount: 67,
    tags: ['product', 'minimal', 'clean'],
    createdAt: '2024-10-14',
  },
  // ... include first 6 templates for preview functionality
  {
    id: '3',
    name: 'Lifestyle - Coffee Shop',
    category: 'lifestyle' as TemplateCategory,
    thumbnailUrl: '/templates/lifestyle-coffee.jpg',
    isPremium: false,
    isFeatured: false,
    usageCount: 156,
    likeCount: 92,
    tags: ['lifestyle', 'coffee', 'cozy'],
    createdAt: '2024-10-13',
  },
  {
    id: '4',
    name: 'Motivational Quote',
    category: 'quote-inspiration' as TemplateCategory,
    thumbnailUrl: '/templates/quote-motivation.jpg',
    isPremium: true,
    isFeatured: true,
    usageCount: 67,
    likeCount: 54,
    tags: ['quote', 'inspiration', 'elegant'],
    createdAt: '2024-10-12',
  },
  {
    id: '5',
    name: 'New Arrivals Grid',
    category: 'product-showcase' as TemplateCategory,
    thumbnailUrl: '/templates/new-arrivals.jpg',
    isPremium: false,
    isFeatured: false,
    usageCount: 201,
    likeCount: 112,
    tags: ['product', 'grid', 'modern'],
    createdAt: '2024-10-11',
  },
  {
    id: '6',
    name: 'Winter Collection',
    category: 'seasonal' as TemplateCategory,
    thumbnailUrl: '/templates/winter-collection.jpg',
    isPremium: true,
    isFeatured: false,
    usageCount: 43,
    likeCount: 38,
    tags: ['seasonal', 'winter', 'cozy'],
    createdAt: '2024-10-10',
  },
]

export default function TemplatesPage() {
  const { user, isLoading } = useAuthStore()
  const router = useRouter()
  const searchParams = useSearchParams()
  
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategory | 'all'>('all')
  const [showPremiumOnly, setShowPremiumOnly] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'popular' | 'newest'>('popular')
  const [showFeaturedOnly, setShowFeaturedOnly] = useState(false)
  const [previewTemplateId, setPreviewTemplateId] = useState<string | null>(null)
  const [likedTemplates, setLikedTemplates] = useState<Set<string>>(new Set())

  // Initialize state from URL parameters
  useEffect(() => {
    const category = searchParams.get('category') as TemplateCategory | null
    const search = searchParams.get('search')
    const sort = searchParams.get('sort') as 'popular' | 'newest' | null
    const featured = searchParams.get('featured')
    const premium = searchParams.get('premium')
    const preview = searchParams.get('preview')

    if (category && category !== 'all') setSelectedCategory(category)
    if (search) setSearchQuery(search)
    if (sort) setSortBy(sort)
    if (featured === 'true') setShowFeaturedOnly(true)
    if (premium === 'true') setShowPremiumOnly(true)
    if (preview) setPreviewTemplateId(preview)
  }, [])

  // Sync state to URL parameters
  useEffect(() => {
    const params = new URLSearchParams()
    
    if (selectedCategory !== 'all') params.set('category', selectedCategory)
    if (searchQuery) params.set('search', searchQuery)
    if (sortBy !== 'popular') params.set('sort', sortBy)
    if (showFeaturedOnly) params.set('featured', 'true')
    if (showPremiumOnly) params.set('premium', 'true')
    if (previewTemplateId) params.set('preview', previewTemplateId)

    const newUrl = params.toString() ? `/templates?${params.toString()}` : '/templates'
    router.replace(newUrl, { scroll: false })
  }, [selectedCategory, searchQuery, sortBy, showFeaturedOnly, showPremiumOnly, previewTemplateId, router])

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/auth/signin')
    }
  }, [user, isLoading, router])

  const handlePreviewClick = (templateId: string) => {
    setPreviewTemplateId(templateId)
  }

  const handleClosePreview = () => {
    setPreviewTemplateId(null)
  }

  const handleLike = (templateId: string) => {
    setLikedTemplates(prev => {
      const newSet = new Set(prev)
      if (newSet.has(templateId)) {
        newSet.delete(templateId)
      } else {
        newSet.add(templateId)
      }
      return newSet
    })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mb-4"></div>
          <p className="text-gray-600">Loading templates...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const previewTemplate = previewTemplateId 
    ? mockTemplates.find(t => t.id === previewTemplateId) 
    : null

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Templates</h1>
          <p className="text-gray-600 mt-1">
            Choose from our collection of fashion-focused Instagram templates
          </p>
        </div>

        {/* Filters */}
        <TemplateFilters
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          showPremiumOnly={showPremiumOnly}
          onPremiumFilterChange={setShowPremiumOnly}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortBy={sortBy}
          onSortChange={setSortBy}
          showFeaturedOnly={showFeaturedOnly}
          onFeaturedFilterChange={setShowFeaturedOnly}
        />

        {/* Templates Grid */}
        <TemplateGrid
          category={selectedCategory !== 'all' ? selectedCategory : undefined}
          showPremiumOnly={showPremiumOnly}
          showFeaturedOnly={showFeaturedOnly}
          searchQuery={searchQuery}
          sortBy={sortBy}
          showHeader={false}
          onPreviewClick={handlePreviewClick}
        />

        {/* Preview Modal */}
        <TemplatePreviewModal
          isOpen={!!previewTemplateId}
          onClose={handleClosePreview}
          template={previewTemplate}
          onLike={handleLike}
          isLiked={previewTemplate ? likedTemplates.has(previewTemplate.id) : false}
        />
      </div>
    </DashboardLayout>
  )
}