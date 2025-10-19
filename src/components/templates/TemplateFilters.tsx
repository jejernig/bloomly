import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/Button'
import { TemplateCategory } from '@/types'
import { Crown, Filter, Search, SortAsc } from 'lucide-react'

const templateCategories: { value: TemplateCategory | 'all'; label: string }[] = [
  { value: 'all', label: 'All Templates' },
  { value: 'product-showcase', label: 'Product Showcase' },
  { value: 'lifestyle', label: 'Lifestyle' },
  { value: 'sale-promotion', label: 'Sale & Promotion' },
  { value: 'quote-inspiration', label: 'Quote & Inspiration' },
  { value: 'seasonal', label: 'Seasonal' },
  { value: 'brand-story', label: 'Brand Story' },
]

interface TemplateFiltersProps {
  selectedCategory: TemplateCategory | 'all'
  onCategoryChange: (category: TemplateCategory | 'all') => void
  showPremiumOnly: boolean
  onPremiumFilterChange: (showPremiumOnly: boolean) => void
  searchQuery: string
  onSearchChange: (query: string) => void
  sortBy: 'popular' | 'newest'
  onSortChange: (sort: 'popular' | 'newest') => void
  showFeaturedOnly: boolean
  onFeaturedFilterChange: (showFeatured: boolean) => void
}

export function TemplateFilters({
  selectedCategory,
  onCategoryChange,
  showPremiumOnly,
  onPremiumFilterChange,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  showFeaturedOnly,
  onFeaturedFilterChange,
}: TemplateFiltersProps) {
  const [localSearch, setLocalSearch] = useState(searchQuery)

  // Debounce search input (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      onSearchChange(localSearch)
    }, 300)

    return () => clearTimeout(timer)
  }, [localSearch, onSearchChange])

  const clearAllFilters = () => {
    onCategoryChange('all')
    onPremiumFilterChange(false)
    onFeaturedFilterChange(false)
    setLocalSearch('')
    onSortChange('popular')
  }

  const hasActiveFilters = selectedCategory !== 'all' || showPremiumOnly || showFeaturedOnly || searchQuery

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center">
          <Filter className="mr-2 h-5 w-5" />
          Filters
        </h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={clearAllFilters}
          data-testid="clear-filters-button"
        >
          Clear all
        </Button>
      </div>

      {/* Search Input */}
      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search templates..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            data-testid="search-input"
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Sort Dropdown */}
      <div className="mb-4">
        <label className="text-sm font-medium text-gray-700 mb-2 block">Sort By</label>
        <select
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value as 'popular' | 'newest')}
          data-testid="sort-dropdown"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        >
          <option value="popular">Popular</option>
          <option value="newest">Newest</option>
        </select>
      </div>

      {/* Category Filters */}
      <div className="space-y-4">
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-3">Category</h4>
          <div className="flex flex-wrap gap-2">
            {templateCategories.map((category) => (
              <Button
                key={category.value}
                variant={selectedCategory === category.value ? 'default' : 'outline'}
                size="sm"
                onClick={() => onCategoryChange(category.value)}
                className="text-sm"
                data-testid={`category-filter-${category.value}`}
              >
                {category.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Premium and Featured Filters */}
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-3">Filters</h4>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={showPremiumOnly ? 'default' : 'outline'}
              size="sm"
              onClick={() => onPremiumFilterChange(!showPremiumOnly)}
              className="text-sm"
              data-testid="premium-filter-toggle"
            >
              <Crown className="mr-2 h-4 w-4" />
              Premium Only
            </Button>
            <Button
              variant={showFeaturedOnly ? 'default' : 'outline'}
              size="sm"
              onClick={() => onFeaturedFilterChange(!showFeaturedOnly)}
              className="text-sm"
              data-testid="featured-filter-toggle"
            >
              Featured
            </Button>
          </div>
        </div>
      </div>

      {/* Active Filters Summary */}
      {hasActiveFilters && (
        <div className="mt-4 pt-4 border-gray-200">
          <p className="text-xs text-gray-500 mb-2">Active filters:</p>
          <div className="flex flex-wrap gap-1">
            {selectedCategory !== 'all' && (
              <span 
                className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-primary-100 text-primary-700"
                data-testid="active-filter-badge"
              >
                {templateCategories.find(cat => cat.value === selectedCategory)?.label}
                <button
                  onClick={() => onCategoryChange('all')}
                  className="ml-1 hover:text-primary-900"
                >
                  ×
                </button>
              </span>
            )}
            {showPremiumOnly && (
              <span 
                className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-yellow-100 text-yellow-700"
                data-testid="active-filter-badge"
              >
                Premium Only
                <button
                  onClick={() => onPremiumFilterChange(false)}
                  className="ml-1 hover:text-yellow-900"
                >
                  ×
                </button>
              </span>
            )}
            {showFeaturedOnly && (
              <span 
                className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-700"
                data-testid="active-filter-badge"
              >
                Featured
                <button
                  onClick={() => onFeaturedFilterChange(false)}
                  className="ml-1 hover:text-blue-900"
                >
                  ×
                </button>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}