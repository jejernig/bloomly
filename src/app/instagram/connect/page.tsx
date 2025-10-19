'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/useAuthStore'
import { Button } from '@/components/ui/Button'
import { canPerformAction } from '@/lib/rbac'
import { Instagram, CheckCircle, AlertCircle, ExternalLink, Lock, Users, Zap } from 'lucide-react'
import Link from 'next/link'

export default function InstagramConnectPage() {
  const router = useRouter()
  const { user, isLoading } = useAuthStore()
  const [isConnecting, setIsConnecting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/auth/signin?returnUrl=/instagram/connect')
    }
  }, [user, isLoading, router])

  const handleConnect = async () => {
    try {
      setIsConnecting(true)
      setError(null)

      // Check if user can connect Instagram account based on tier limits
      const { allowed, reason, limit } = canPerformAction(
        user?.subscriptionTier || 'free',
        'connect_instagram',
        { instagramAccountsCount: 0 } // TODO: Get actual count from API
      )

      if (!allowed) {
        setError(reason || 'Instagram account limit reached. Please upgrade your plan.')
        setIsConnecting(false)
        return
      }

      // TODO: Implement Instagram OAuth flow
      // For now, show a message that this feature is coming soon
      setError('Instagram OAuth integration is coming soon! This feature will allow you to connect your Instagram Business account and publish posts directly from Bloomly.io.')
      setIsConnecting(false)

      // Future implementation:
      // 1. Redirect to Instagram OAuth URL with required scopes
      // 2. Handle callback at /api/instagram/callback
      // 3. Exchange code for access token
      // 4. Store account info and token in database
      // 5. Redirect back to dashboard with success message

    } catch (err) {
      setError('Failed to initiate Instagram connection. Please try again.')
      setIsConnecting(false)
      console.error('Instagram connect error:', err)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-indigo-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Link href="/dashboard" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">
              ← Back to Dashboard
            </Link>
            <span className="text-sm text-gray-500">
              {user.subscriptionTier === 'free' ? 'Free Plan' : `${user.subscriptionTier.charAt(0).toUpperCase()}${user.subscriptionTier.slice(1)} Plan`}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full mb-4">
            <Instagram className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Connect Your Instagram Business Account
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Publish posts directly to Instagram, track engagement metrics, and manage your content all from Bloomly.io
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <div className="bg-white rounded-lg p-6 border border-gray-200 shadow-sm">
            <div className="inline-flex items-center justify-center w-12 h-12 bg-purple-100 rounded-lg mb-4">
              <Zap className="h-6 w-6 text-purple-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Direct Publishing</h3>
            <p className="text-sm text-gray-600">
              Publish your created posts directly to Instagram without leaving Bloomly.io
            </p>
          </div>

          <div className="bg-white rounded-lg p-6 border border-gray-200 shadow-sm">
            <div className="inline-flex items-center justify-center w-12 h-12 bg-pink-100 rounded-lg mb-4">
              <Users className="h-6 w-6 text-pink-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Engagement Tracking</h3>
            <p className="text-sm text-gray-600">
              Monitor likes, comments, and reach for all your published posts
            </p>
          </div>

          <div className="bg-white rounded-lg p-6 border border-gray-200 shadow-sm">
            <div className="inline-flex items-center justify-center w-12 h-12 bg-indigo-100 rounded-lg mb-4">
              <Lock className="h-6 w-6 text-indigo-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Secure & Private</h3>
            <p className="text-sm text-gray-600">
              Your Instagram credentials are encrypted and never stored on our servers
            </p>
          </div>
        </div>

        {/* Connection Box */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-lg p-8 mb-8">
          <div className="max-w-xl mx-auto">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Requirements</h2>
            <div className="space-y-3 mb-8">
              <div className="flex items-start">
                <CheckCircle className="h-5 w-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Instagram Business or Creator Account</p>
                  <p className="text-xs text-gray-600 mt-0.5">
                    Personal accounts cannot publish via API. <a href="https://help.instagram.com/502981923235522" target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:text-primary-700 inline-flex items-center">
                      Learn how to convert <ExternalLink className="h-3 w-3 ml-1" />
                    </a>
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <CheckCircle className="h-5 w-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Facebook Page Linked</p>
                  <p className="text-xs text-gray-600 mt-0.5">
                    Your Instagram Business account must be connected to a Facebook Page
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <CheckCircle className="h-5 w-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Admin Permissions</p>
                  <p className="text-xs text-gray-600 mt-0.5">
                    You need admin access to both the Instagram account and Facebook Page
                  </p>
                </div>
              </div>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-lg">
                <div className="flex items-start">
                  <AlertCircle className="h-5 w-5 text-orange-600 mr-3 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm text-orange-800">{error}</p>
                    {error.includes('limit reached') && (
                      <Link href="/settings" className="text-sm text-orange-600 hover:text-orange-700 font-medium mt-2 inline-block">
                        View upgrade options →
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}

            <Button
              onClick={handleConnect}
              variant="gradient"
              size="lg"
              className="w-full"
              loading={isConnecting}
            >
              <Instagram className="mr-2 h-5 w-5" />
              Connect Instagram Business Account
            </Button>

            <p className="text-xs text-gray-500 text-center mt-4">
              By connecting, you agree to Instagram's{' '}
              <a href="https://help.instagram.com/581066165581870" target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:text-primary-700">
                API Terms of Use
              </a>
            </p>
          </div>
        </div>

        {/* Account Limits Info */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-sm font-semibold text-blue-900 mb-2">Instagram Account Limits</h3>
          <div className="text-sm text-blue-800 space-y-1">
            <p>• <strong>Free Plan:</strong> Connect 1 Instagram account</p>
            <p>• <strong>Professional Plan:</strong> Connect up to 3 Instagram accounts</p>
            <p>• <strong>Enterprise Plan:</strong> Connect unlimited Instagram accounts</p>
          </div>
          {user.subscriptionTier === 'free' && (
            <Link href="/settings">
              <Button variant="outline" size="sm" className="mt-4">
                Upgrade to connect more accounts
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
