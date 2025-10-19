import React, { useEffect } from 'react'
import { X, Wand2, Crown, Star, Heart, Eye } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import Link from 'next/link'
import { TemplateCategory } from '@/types'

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
  description?: string
}

interface TemplatePreviewModalProps {
  isOpen: boolean
  onClose: () => void
  template: Template | null
  onLike?: (templateId: string) => void
  isLiked?: boolean
}

export function TemplatePreviewModal({
  isOpen,
  onClose,
  template,
  onLike,
  isLiked = false,
}: TemplatePreviewModalProps) {
  // Close modal on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose])

  if (!isOpen || !template) return null

  const currentLikeCount = template.likeCount + (isLiked ? 1 : 0)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50"
      onClick={onClose}
      data-testid="template-preview-modal"
    >
      <div
        className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
          <h2
            className="text-xl font-semibold text-gray-900"
            data-testid="modal-title"
          >
            {template.name}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            data-testid="close-modal-button"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Template Preview Image */}
            <div className="space-y-4">
              <div
                className="aspect-square bg-gradient-to-br from-primary-50 to-secondary-50 rounded-lg overflow-hidden relative"
                data-testid="preview-image"
              >
                <div className="w-full h-full flex items-center justify-center">
                  <div className="text-center text-gray-400">
                    <div className="w-24 h-24 bg-white rounded-lg shadow-sm mb-3 mx-auto flex items-center justify-center">
                      <span className="text-4xl">🎨</span>
                    </div>
                    <p className="text-sm font-medium">{template.name}</p>
                    <p className="text-xs text-gray-500 mt-1">Template Preview</p>
                  </div>
                </div>

                {/* Badges */}
                {template.isPremium && (
                  <div className="absolute top-3 right-3 bg-gradient-to-r from-yellow-400 to-yellow-500 text-white px-3 py-1.5 rounded-full text-sm font-medium flex items-center">
                    <Crown className="h-4 w-4 mr-1.5" />
                    Pro
                  </div>
                )}
                {template.isFeatured && (
                  <div className="absolute top-3 left-3 bg-blue-500 text-white px-3 py-1.5 rounded-full text-sm font-medium flex items-center">
                    <Star className="h-4 w-4 mr-1.5 fill-current" />
                    Featured
                  </div>
                )}
              </div>

              {/* Stats */}
              <div className="flex items-center justify-between text-sm text-gray-600">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1">
                    <Eye className="h-4 w-4" />
                    {template.usageCount} uses
                  </span>
                  <button
                    onClick={() => onLike?.(template.id)}
                    className="flex items-center gap-1 hover:text-red-500 transition-colors"
                  >
                    <Heart className={`h-4 w-4 ${isLiked ? 'fill-current text-red-500' : ''}`} />
                    {currentLikeCount} likes
                  </button>
                </div>
              </div>
            </div>

            {/* Template Details */}
            <div
              className="space-y-6"
              data-testid="template-details"
            >
              {/* Description */}
              <div data-testid="template-description">
                <h3 className="text-sm font-semibold text-gray-900 mb-2">Description</h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {template.description || `A professional ${template.category.replace(/-/g, ' ')} template designed for Instagram posts. Perfect for creating engaging content that resonates with your audience.`}
                </p>
              </div>

              {/* Category */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-2">Category</h3>
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-primary-100 text-primary-700 capitalize">
                  {template.category.replace(/-/g, ' ')}
                </span>
              </div>

              {/* Tags */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-2">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {template.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 bg-gray-100 text-sm text-gray-700 rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Features */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-2">Features</h3>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-start gap-2">
                    <span className="text-green-500 mt-0.5">✓</span>
                    <span>Fully customizable design elements</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-green-500 mt-0.5">✓</span>
                    <span>Optimized for Instagram's aspect ratio</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-green-500 mt-0.5">✓</span>
                    <span>High-resolution export ready</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-green-500 mt-0.5">✓</span>
                    <span>Mobile-friendly canvas editor</span>
                  </li>
                </ul>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t border-gray-200">
                <Link href={`/editor?template=${template.id}`} className="flex-1">
                  <Button className="w-full" size="lg">
                    <Wand2 className="mr-2 h-5 w-5" />
                    Use Template
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => onLike?.(template.id)}
                  className={isLiked ? 'text-red-500 border-red-500' : ''}
                >
                  <Heart className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`} />
                </Button>
              </div>

              {/* Access Info */}
              {template.isPremium && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Crown className="h-5 w-5 text-yellow-600 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="text-sm font-semibold text-yellow-900 mb-1">
                        Professional Template
                      </h4>
                      <p className="text-xs text-yellow-700">
                        This template requires a Professional or Enterprise subscription to use.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
