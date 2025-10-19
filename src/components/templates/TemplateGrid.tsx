import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { TemplateCategory } from '@/types'
import { Crown, Heart, Wand2, Star, Eye } from 'lucide-react'
import { clsx } from 'clsx'

interface TemplateGridProps {
  category?: TemplateCategory
  showPremiumOnly?: boolean
  showFeaturedOnly?: boolean
  searchQuery?: string
  sortBy?: 'popular' | 'newest'
  limit?: number
  showHeader?: boolean
  className?: string
  onPreviewClick?: (templateId: string) => void
}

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

// Extended mock template data - 18 templates total for infinite scroll testing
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
  {
    id: '7',
    name: 'Flash Sale Alert',
    category: 'sale-promotion' as TemplateCategory,
    thumbnailUrl: '/templates/flash-sale.jpg',
    isPremium: false,
    isFeatured: true,
    usageCount: 178,
    likeCount: 89,
    tags: ['sale', 'urgent', 'bold'],
    createdAt: '2024-10-09',
  },
  {
    id: '8',
    name: 'Brand Story Carousel',
    category: 'brand-story' as TemplateCategory,
    thumbnailUrl: '/templates/brand-story.jpg',
    isPremium: true,
    isFeatured: false,
    usageCount: 56,
    likeCount: 41,
    tags: ['brand', 'story', 'elegant'],
    createdAt: '2024-10-08',
  },
  {
    id: '9',
    name: 'Spring Fashion Lookbook',
    category: 'seasonal' as TemplateCategory,
    thumbnailUrl: '/templates/spring-lookbook.jpg',
    isPremium: false,
    isFeatured: false,
    usageCount: 92,
    likeCount: 63,
    tags: ['seasonal', 'spring', 'fashion'],
    createdAt: '2024-10-07',
  },
  {
    id: '10',
    name: 'Daily Inspiration Quote',
    category: 'quote-inspiration' as TemplateCategory,
    thumbnailUrl: '/templates/daily-quote.jpg',
    isPremium: false,
    isFeatured: true,
    usageCount: 234,
    likeCount: 156,
    tags: ['quote', 'daily', 'simple'],
    createdAt: '2024-10-06',
  },
  {
    id: '11',
    name: 'Product Feature Highlight',
    category: 'product-showcase' as TemplateCategory,
    thumbnailUrl: '/templates/product-feature.jpg',
    isPremium: true,
    isFeatured: false,
    usageCount: 78,
    likeCount: 52,
    tags: ['product', 'feature', 'modern'],
    createdAt: '2024-10-05',
  },
  {
    id: '12',
    name: 'Lifestyle - Urban Street',
    category: 'lifestyle' as TemplateCategory,
    thumbnailUrl: '/templates/urban-lifestyle.jpg',
    isPremium: false,
    isFeatured: false,
    usageCount: 134,
    likeCount: 87,
    tags: ['lifestyle', 'urban', 'street'],
    createdAt: '2024-10-04',
  },
  // Additional templates for infinite scroll (batch 2)
  {
    id: '13',
    name: 'Holiday Special Promo',
    category: 'sale-promotion' as TemplateCategory,
    thumbnailUrl: '/templates/holiday-promo.jpg',
    isPremium: false,
    isFeatured: false,
    usageCount: 98,
    likeCount: 61,
    tags: ['holiday', 'sale', 'festive'],
    createdAt: '2024-10-03',
  },
  {
    id: '14',
    name: 'Autumn Vibes Collection',
    category: 'seasonal' as TemplateCategory,
    thumbnailUrl: '/templates/autumn-vibes.jpg',
    isPremium: true,
    isFeatured: true,
    usageCount: 112,
    likeCount: 78,
    tags: ['seasonal', 'autumn', 'warm'],
    createdAt: '2024-10-02',
  },
  {
    id: '15',
    name: 'Minimalist Product Card',
    category: 'product-showcase' as TemplateCategory,
    thumbnailUrl: '/templates/minimal-card.jpg',
    isPremium: false,
    isFeatured: false,
    usageCount: 167,
    likeCount: 94,
    tags: ['product', 'minimal', 'card'],
    createdAt: '2024-10-01',
  },
  {
    id: '16',
    name: 'Empowerment Quote',
    category: 'quote-inspiration' as TemplateCategory,
    thumbnailUrl: '/templates/empowerment.jpg',
    isPremium: true,
    isFeatured: false,
    usageCount: 89,
    likeCount: 67,
    tags: ['quote', 'empowerment', 'bold'],
    createdAt: '2024-09-30',
  },
  {
    id: '17',
    name: 'Behind the Scenes',
    category: 'brand-story' as TemplateCategory,
    thumbnailUrl: '/templates/behind-scenes.jpg',
    isPremium: false,
    isFeatured: false,
    usageCount: 145,
    likeCount: 102,
    tags: ['brand', 'behind', 'authentic'],
    createdAt: '2024-09-29',
  },
  {
    id: '18',
    name: 'Clearance Sale Banner',
    category: 'sale-promotion' as TemplateCategory,
    thumbnailUrl: '/templates/clearance.jpg',
    isPremium: false,
    isFeatured: false,
    usageCount: 76,
    likeCount: 48,
    tags: ['sale', 'clearance', 'discount'],
    createdAt: '2024-09-28',
  },
]

export function TemplateGrid({ 
  category, 
  showPremiumOnly = false,
  showFeaturedOnly = false,
  searchQuery = '',
  sortBy = 'popular',
  limit, 
  showHeader = true,
  className = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
  onPreviewClick,
}: TemplateGridProps) {
  const [likedTemplates, setLikedTemplates] = useState<Set<string>>(new Set())
  const [displayedCount, setDisplayedCount] = useState(12)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const loaderRef = useRef<HTMLDivElement>(null)

  // Filter templates
  let filteredTemplates = mockTemplates

  if (category) {
    filteredTemplates = filteredTemplates.filter(template => template.category === category)
  }

  if (showPremiumOnly) {
    filteredTemplates = filteredTemplates.filter(template => template.isPremium)
  }

  if (showFeaturedOnly) {
    filteredTemplates = filteredTemplates.filter(template => template.isFeatured)
  }

  if (searchQuery) {
    const query = searchQuery.toLowerCase()
    filteredTemplates = filteredTemplates.filter(template => 
      template.name.toLowerCase().includes(query) ||
      template.tags.some(tag => tag.toLowerCase().includes(query))
    )
  }

  // Sort templates
  if (sortBy === 'popular') {
    filteredTemplates = [...filteredTemplates].sort((a, b) => b.usageCount - a.usageCount)
  } else if (sortBy === 'newest') {
    filteredTemplates = [...filteredTemplates].sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  }

  if (limit) {
    filteredTemplates = filteredTemplates.slice(0, limit)
  } else {
    // Apply infinite scroll limit
    filteredTemplates = filteredTemplates.slice(0, displayedCount)
  }

  // Infinite scroll observer
  useEffect(() => {
    if (!loaderRef.current || limit) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && displayedCount < mockTemplates.length) {
          setIsLoadingMore(true)
          setTimeout(() => {
            setDisplayedCount(prev => Math.min(prev + 12, mockTemplates.length))
            setIsLoadingMore(false)
          }, 500)
        }
      },
      { threshold: 0.1 }
    )

    observer.observe(loaderRef.current)

    return () => observer.disconnect()
  }, [displayedCount, limit])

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

  const totalCount = filteredTemplates.length

  return (
    <div className="space-y-6">
      {showHeader && (
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Templates</h2>
            <p className="text-gray-600">
              Choose from our collection of fashion-focused Instagram templates
            </p>
          </div>
        </div>
      )}

      {/* Result Count */}
      {!limit && (
        <div className="text-sm text-gray-600">
          {totalCount} template{totalCount !== 1 ? 's' : ''} found
        </div>
      )}

      {filteredTemplates.length > 0 ? (
        <>
          <div className={clsx('grid gap-6', className)}>
            {filteredTemplates.map((template) => {
              const isLiked = likedTemplates.has(template.id)
              const currentLikeCount = template.likeCount + (isLiked ? 1 : 0)

              return (
                <div 
                  key={template.id} 
                  className="group"
                  data-testid="template-card"
                  data-template-id={template.id}
                >
                  <div className="boutique-card p-4 hover:shadow-lg transition-all cursor-pointer">
                    {/* Template Preview */}
                    <div className="aspect-square bg-gradient-to-br from-primary-50 to-secondary-50 rounded-lg mb-4 overflow-hidden relative">
                      {/* Placeholder for template preview */}
                      <div 
                        className="w-full h-full flex items-center justify-center"
                        data-testid="template-thumbnail"
                      >
                        <div className="text-center text-gray-400">
                          <div className="w-16 h-16 bg-white rounded-lg shadow-sm mb-2 mx-auto flex items-center justify-center">
                            <span className="text-2xl">🎨</span>
                          </div>
                          <p className="text-xs font-medium">{template.name}</p>
                        </div>
                      </div>
                      
                      {/* Premium badge */}
                      {template.isPremium && (
                        <div className="absolute top-2 right-2 bg-gradient-to-r from-yellow-400 to-yellow-500 text-white px-2 py-1 rounded-full text-xs font-medium flex items-center">
                          <Crown className="h-3 w-3 mr-1" />
                          Pro
                        </div>
                      )}

                      {/* Featured badge */}
                      {template.isFeatured && (
                        <div 
                          className="absolute top-2 left-2 bg-blue-500 text-white px-2 py-1 rounded-full text-xs font-medium flex items-center"
                          data-testid="featured-badge"
                        >
                          <Star className="h-3 w-3 mr-1 fill-current" />
                          Featured
                        </div>
                      )}

                      {/* Hover overlay with buttons */}
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <div className="space-y-2">
                          <Button 
                            variant="secondary" 
                            size="sm"
                            onClick={() => onPreviewClick?.(template.id)}
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            Preview
                          </Button>
                          <Link href={`/editor?template=${template.id}`}>
                            <Button variant="secondary" size="sm" className="w-full">
                              <Wand2 className="mr-2 h-4 w-4" />
                              Use Template
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </div>

                    {/* Template Info */}
                    <div>
                      <h3 
                        className="font-medium text-gray-900 mb-1 group-hover:text-primary-600 transition-colors"
                        data-testid="template-title"
                      >
                        {template.name}
                      </h3>
                      
                      <div 
                        className="flex items-center justify-between text-sm text-gray-500 mb-2"
                        data-testid="template-category"
                      >
                        <span className="capitalize">
                          {template.category.replace(/-/g, ' ')}
                        </span>
                        <span>{template.usageCount} uses</span>
                      </div>

                      {/* Like button and count */}
                      <div className="flex items-center justify-between">
                        <div className="flex flex-wrap gap-1">
                          {template.tags.slice(0, 3).map((tag) => (
                            <span 
                              key={tag}
                              className="px-2 py-1 bg-gray-100 text-xs text-gray-600 rounded-full"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                        <button
                          onClick={() => handleLike(template.id)}
                          className={clsx(
                            'flex items-center gap-1 px-2 py-1 rounded-lg transition-colors',
                            isLiked 
                              ? 'text-red-500 bg-red-50 liked' 
                              : 'text-gray-400 hover:text-red-500 hover:bg-red-50'
                          )}
                          data-testid="like-button"
                        >
                          <Heart className={clsx('h-4 w-4', isLiked && 'fill-current')} />
                          <span 
                            className="text-xs font-medium"
                            data-testid="like-count"
                          >
                            {currentLikeCount}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Infinite scroll loader */}
          {!limit && displayedCount < mockTemplates.length && (
            <div 
              ref={loaderRef} 
              className="flex justify-center py-8"
              data-testid="loading-spinner"
            >
              {isLoadingMore && (
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
              )}
            </div>
          )}
        </>
      ) : (
        <div 
          className="text-center py-12"
          data-testid="empty-state"
        >
          <div className="text-gray-400 mb-4">
            <Wand2 className="h-12 w-12 mx-auto" />
          </div>
          <p className="text-gray-500 mb-4">No templates found</p>
          <p className="text-sm text-gray-400">
            Try adjusting your filters or search
          </p>
          {searchQuery && (
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => window.location.href = '/templates'}
            >
              Clear Search
            </Button>
          )}
        </div>
      )}
    </div>
  )
}