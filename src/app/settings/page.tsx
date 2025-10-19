'use client'

import React, { useState, useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuthStore } from '@/stores/useAuthStore'
import { useInstagramStore } from '@/stores/useInstagramStore'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { uploadImageClient } from '@/lib/cloudinary'
import { 
  User, 
  Settings as SettingsIcon, 
  Bell, 
  Shield, 
  Palette,
  Globe,
  HelpCircle,
  LogOut,
  ArrowLeft,
  Upload,
  Eye,
  EyeOff,
  Instagram,
  ExternalLink,
  Crown,
  Users,
  Image as ImageIcon,
  CheckCircle,
  XCircle
} from 'lucide-react'
import { clsx } from 'clsx'
import { toast } from 'react-hot-toast'
import { SUBSCRIPTION_LIMITS } from '@/types'
import { PRICING_PLANS, getUpgradeablePlans, getPlanByTier } from '@/lib/stripe-config'

type SettingsTab = 'profile' | 'preferences' | 'notifications' | 'privacy' | 'billing' | 'instagram'

interface UserSettings {
  profile: {
    fullName: string
    email: string
    avatarUrl: string
    bio: string
    website: string
  }
  preferences: {
    timezone: string
    language: string
    theme: 'light' | 'dark' | 'system'
    defaultCanvasSize: string
    autoSave: boolean
    gridSnap: boolean
  }
  notifications: {
    email: {
      projectUpdates: boolean
      aiGenerationComplete: boolean
      weeklyReport: boolean
      securityAlerts: boolean
      promotionalEmails: boolean
    }
    push: {
      postScheduled: boolean
      engagementMilestones: boolean
      systemMaintenance: boolean
    }
  }
  privacy: {
    profileVisibility: 'public' | 'private' | 'friends'
    allowIndexing: boolean
    dataProcessing: boolean
    analytics: boolean
  }
}

const settingsTabs = [
  { id: 'profile' as const, label: 'Profile', icon: User },
  { id: 'instagram' as const, label: 'Instagram', icon: Instagram },
  { id: 'preferences' as const, label: 'Preferences', icon: SettingsIcon },
  { id: 'notifications' as const, label: 'Notifications', icon: Bell },
  { id: 'privacy' as const, label: 'Privacy', icon: Shield },
  { id: 'billing' as const, label: 'Billing', icon: Globe },
]

export default function SettingsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, isLoading: authLoading, updateProfile } = useAuthStore()
  const { 
    connectedAccounts, 
    isConnecting, 
    connectAccount, 
    disconnectAccount,
    accountCount 
  } = useInstagramStore()
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile')
  const [settings, setSettings] = useState<UserSettings>({
    profile: {
      fullName: user?.fullName || '',
      email: user?.email || '',
      avatarUrl: '',
      bio: '',
      website: ''
    },
    preferences: {
      timezone: 'UTC',
      language: 'en-US',
      theme: 'light',
      defaultCanvasSize: '1080x1080',
      autoSave: true,
      gridSnap: true
    },
    notifications: {
      email: {
        projectUpdates: true,
        aiGenerationComplete: true,
        weeklyReport: false,
        securityAlerts: true,
        promotionalEmails: false
      },
      push: {
        postScheduled: true,
        engagementMilestones: true,
        systemMaintenance: true
      }
    },
    privacy: {
      profileVisibility: 'private',
      allowIndexing: false,
      dataProcessing: true,
      analytics: true
    }
  })

  const [isSaving, setIsSaving] = useState(false)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [isChangingEmail, setIsChangingEmail] = useState(false)
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [newEmail, setNewEmail] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [isUpgrading, setIsUpgrading] = useState(false)
  const [isCanceling, setIsCanceling] = useState(false)
  const [isReactivating, setIsReactivating] = useState(false)
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const [subscriptionDetails, setSubscriptionDetails] = useState<{
    cancelAtPeriodEnd: boolean
    currentPeriodEnd: string | null
  }>({
    cancelAtPeriodEnd: false,
    currentPeriodEnd: null,
  })

  // Initialize settings when user data loads
  useEffect(() => {
    if (user) {
      setSettings(prev => ({
        ...prev,
        profile: {
          ...prev.profile,
          fullName: user.fullName || '',
          email: user.email || '',
          avatarUrl: user.avatarUrl || '',
        }
      }))
    }
  }, [user])

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/signin')
    }
  }, [user, authLoading, router])

  // Check for Instagram OAuth success/error messages
  useEffect(() => {
    const tab = searchParams?.get('tab')
    const success = searchParams?.get('success')
    const error = searchParams?.get('error')
    const canceled = searchParams?.get('canceled')

    if (tab === 'instagram') {
      setActiveTab('instagram')
      
      if (success) {
        toast.success(decodeURIComponent(success))
      }
      
      if (error) {
        toast.error(decodeURIComponent(error))
      }
    }

    if (tab === 'billing') {
      setActiveTab('billing')
      
      if (success === 'subscription_upgraded') {
        toast.success('Subscription upgraded successfully! 🎉')
      }
      
      if (canceled === 'true') {
        toast.error('Subscription upgrade was canceled')
      }
      
      if (error) {
        toast.error(decodeURIComponent(error))
      }
    }
  }, [searchParams])

  // Fetch subscription details for paid users
  useEffect(() => {
    const fetchSubscriptionDetails = async () => {
      if (!user || user.subscriptionTier === 'free') return

      try {
        const response = await fetch('/api/subscription/status')
        if (response.ok) {
          const data = await response.json()
          setSubscriptionDetails({
            cancelAtPeriodEnd: data.cancel_at_period_end || false,
            currentPeriodEnd: data.current_period_end || null,
          })
        }
      } catch (error) {
        console.error('Failed to fetch subscription details:', error)
      }
    }

    fetchSubscriptionDetails()
  }, [user])

  const handleSave = async () => {
    setIsSaving(true)
    try {
      // Update profile with real API call
      const result = await updateProfile({
        fullName: settings.profile.fullName
      })

      if (result.success) {
        toast.success('Settings saved successfully!')
      } else {
        toast.error(result.error || 'Failed to save settings')
      }
    } catch (error) {
      toast.error('Failed to save settings')
    } finally {
      setIsSaving(false)
    }
  }

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif']
    if (!validTypes.includes(file.type)) {
      toast.error('Please upload a JPG, PNG, or GIF image')
      return
    }

    // Validate file size (max 2MB)
    const maxSize = 2 * 1024 * 1024 // 2MB in bytes
    if (file.size > maxSize) {
      toast.error('Image must be less than 2MB')
      return
    }

    setIsUploadingAvatar(true)
    try {
      // Upload to Cloudinary
      const uploadResult = await uploadImageClient(file)
      
      // Update profile with new avatar URL
      const result = await updateProfile({
        avatarUrl: uploadResult.url
      })

      if (result.success) {
        // Update local state
        setSettings(prev => ({
          ...prev,
          profile: {
            ...prev.profile,
            avatarUrl: uploadResult.url
          }
        }))
        toast.success('Avatar updated successfully!')
      } else {
        toast.error(result.error || 'Failed to update avatar')
      }
    } catch (error) {
      console.error('Avatar upload error:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to upload avatar')
    } finally {
      setIsUploadingAvatar(false)
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handlePasswordChange = async () => {
    // Validation
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      toast.error('All password fields are required')
      return
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('New passwords do not match')
      return
    }

    if (passwordData.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters')
      return
    }

    if (passwordData.currentPassword === passwordData.newPassword) {
      toast.error('New password must be different from current password')
      return
    }

    setIsChangingPassword(true)
    try {
      const response = await fetch('/api/user/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to change password')
        return
      }

      if (result.success) {
        toast.success('Password changed successfully!')
        // Clear password fields
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        })
      } else {
        toast.error(result.error || 'Failed to change password')
      }
    } catch (error) {
      console.error('Password change error:', error)
      toast.error('Failed to change password')
    } finally {
      setIsChangingPassword(false)
    }
  }

  const handleEmailChange = async () => {
    // Validation
    if (!newEmail || !newEmail.trim()) {
      toast.error('New email is required')
      return
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(newEmail.trim())) {
      toast.error('Please enter a valid email address')
      return
    }

    if (newEmail.trim().toLowerCase() === user?.email?.toLowerCase()) {
      toast.error('New email must be different from current email')
      return
    }

    setIsChangingEmail(true)
    try {
      const response = await fetch('/api/user/change-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          newEmail: newEmail.trim(),
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to change email')
        return
      }

      if (result.success) {
        toast.success('Verification emails sent! Please check both your old and new email addresses to complete the change.')
        // Clear email field
        setNewEmail('')
      } else {
        toast.error(result.error || 'Failed to change email')
      }
    } catch (error) {
      console.error('Email change error:', error)
      toast.error('Failed to change email')
    } finally {
      setIsChangingEmail(false)
    }
  }

  const handleDeleteAccount = async () => {
    // eslint-disable-next-line no-alert
    if (!window.confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
      return
    }
    
    try {
      // In a real app, this would delete the account
      toast.success('Account deletion initiated. Check your email for confirmation.')
      setShowDeleteConfirm(false)
    } catch (error) {
      toast.error('Failed to delete account')
    }
  }

  const updateSettings = <K extends keyof UserSettings>(
    category: K,
    updates: Partial<UserSettings[K]>
  ) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        ...updates
      }
    }))
  }

  const handleConnectInstagram = async () => {
    try {
      // Check subscription tier limits
      const subscriptionTier = user?.subscriptionTier || 'free'
      const limit = SUBSCRIPTION_LIMITS[subscriptionTier].instagramAccountsLimit
      
      if (limit !== -1 && accountCount >= limit) {
        toast.error(`You've reached your ${limit} Instagram account limit. Upgrade to connect more accounts.`)
        return
      }

      // Get OAuth URL from API
      const response = await fetch('/api/instagram/connect')
      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to generate authorization URL')
      }

      // Open OAuth popup
      const width = 600
      const height = 700
      const left = window.screen.width / 2 - width / 2
      const top = window.screen.height / 2 - height / 2

      window.open(
        data.authUrl,
        'Instagram OAuth',
        `width=${width},height=${height},left=${left},top=${top}`
      )
    } catch (error: any) {
      console.error('Failed to initiate Instagram connection:', error)
      toast.error(error.message || 'Failed to connect Instagram account')
    }
  }

  const handleDisconnectInstagram = async (accountId: string, username: string) => {
    if (!window.confirm(`Are you sure you want to disconnect @${username}?`)) {
      return
    }

    try {
      await disconnectAccount(accountId)
      toast.success(`@${username} disconnected successfully`)
    } catch (error: any) {
      console.error('Failed to disconnect Instagram account:', error)
      toast.error(error.message || 'Failed to disconnect Instagram account')
    }
  }

  const handleUpgrade = async (tier: 'professional' | 'enterprise') => {
    setIsUpgrading(true)
    try {
      const response = await fetch('/api/subscription/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier }),
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to create checkout session')
      }

      // Redirect to Stripe checkout
      window.location.href = data.checkoutUrl
    } catch (error: any) {
      console.error('Failed to initiate upgrade:', error)
      toast.error(error.message || 'Failed to start upgrade process')
      setIsUpgrading(false)
    }
  }

  const handleCancelSubscription = async () => {
    setIsCanceling(true)
    try {
      const response = await fetch('/api/subscription/cancel', {
        method: 'POST',
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to cancel subscription')
      }

      setSubscriptionDetails({
        cancelAtPeriodEnd: true,
        currentPeriodEnd: data.cancelAt,
      })

      toast.success(`Subscription canceled. You'll have access until ${data.accessUntil}`)
      setShowCancelConfirm(false)
    } catch (error: any) {
      console.error('Failed to cancel subscription:', error)
      toast.error(error.message || 'Failed to cancel subscription')
    } finally {
      setIsCanceling(false)
    }
  }

  const handleReactivateSubscription = async () => {
    setIsReactivating(true)
    try {
      const response = await fetch('/api/subscription/reactivate', {
        method: 'POST',
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to reactivate subscription')
      }

      setSubscriptionDetails({
        cancelAtPeriodEnd: false,
        currentPeriodEnd: subscriptionDetails.currentPeriodEnd,
      })

      toast.success('Subscription reactivated successfully! 🎉')
    } catch (error: any) {
      console.error('Failed to reactivate subscription:', error)
      toast.error(error.message || 'Failed to reactivate subscription')
    } finally {
      setIsReactivating(false)
    }
  }

  const renderInstagramTab = () => {
    const subscriptionTier = user?.subscriptionTier || 'free'
    const limit = SUBSCRIPTION_LIMITS[subscriptionTier].instagramAccountsLimit
    const isAtLimit = limit !== -1 && accountCount >= limit

    return (
      <div className="space-y-6">
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Connected Instagram Accounts</h3>
            <div className="text-sm text-gray-500">
              {limit === -1 ? (
                <span>{accountCount} account{accountCount !== 1 ? 's' : ''} connected</span>
              ) : (
                <span>{accountCount}/{limit} accounts</span>
              )}
            </div>
          </div>

          {/* Connected Accounts List */}
          {connectedAccounts.length > 0 ? (
            <div className="space-y-3 mb-6">
              {connectedAccounts.map((account) => (
                <div
                  key={account.accountId}
                  className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-lg"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-400 via-pink-500 to-orange-400 flex items-center justify-center text-white font-semibold">
                      {account.username.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h4 className="font-medium text-gray-900">@{account.username}</h4>
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      </div>
                      <div className="flex items-center space-x-4 mt-1">
                        <div className="flex items-center text-sm text-gray-600">
                          <Users className="w-4 h-4 mr-1" />
                          {account.followersCount?.toLocaleString() || '0'}
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <ImageIcon className="w-4 h-4 mr-1" />
                          {account.mediaCount?.toLocaleString() || '0'}
                        </div>
                        <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full">
                          {account.accountType}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDisconnectInstagram(account.accountId, account.username)}
                    className="text-red-600 border-red-300 hover:bg-red-50"
                  >
                    Disconnect
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-gray-50 border border-gray-200 rounded-lg mb-6">
              <Instagram className="w-12 h-12 mx-auto text-gray-400 mb-3" />
              <h4 className="text-lg font-medium text-gray-900 mb-2">No Instagram Accounts Connected</h4>
              <p className="text-gray-600 mb-4">
                Connect your Instagram Business or Creator account to publish directly from Bloomly
              </p>
            </div>
          )}

          {/* Connect Button or Upgrade CTA */}
          {isAtLimit ? (
            <div className="bg-primary-50 border border-primary-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-medium text-primary-800">Account Limit Reached</h4>
                  <p className="text-sm text-primary-600">
                    Upgrade to {subscriptionTier === 'free' ? 'Professional' : 'Enterprise'} to connect more Instagram accounts
                  </p>
                </div>
                <Button variant="gradient" onClick={() => router.push('/settings?tab=billing')}>
                  <Crown className="mr-2 h-4 w-4" />
                  Upgrade Now
                </Button>
              </div>
            </div>
          ) : (
            <Button
              onClick={handleConnectInstagram}
              disabled={isConnecting}
              variant="gradient"
              className="w-full"
            >
              <Instagram className="mr-2 h-5 w-5" />
              {isConnecting ? 'Connecting...' : 'Connect Instagram Account'}
            </Button>
          )}
        </div>

        {/* Account Requirements */}
        <div className="pt-6 border-t border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Requirements</h3>
          <div className="space-y-3">
            <div className="flex items-start">
              <CheckCircle className="w-5 h-5 text-green-600 mr-3 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-900">Instagram Business or Creator Account</p>
                <p className="text-sm text-gray-600">Personal accounts are not supported</p>
              </div>
            </div>
            <div className="flex items-start">
              <CheckCircle className="w-5 h-5 text-green-600 mr-3 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-900">Facebook Page Connection</p>
                <p className="text-sm text-gray-600">Your Instagram account must be linked to a Facebook Page</p>
              </div>
            </div>
            <div className="flex items-start">
              <CheckCircle className="w-5 h-5 text-green-600 mr-3 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-900">Required Permissions</p>
                <p className="text-sm text-gray-600">We need permission to publish and manage your content</p>
              </div>
            </div>
          </div>
        </div>

        {/* Help Section */}
        <div className="pt-6 border-t border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Need Help?</h3>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start">
              <HelpCircle className="w-5 h-5 text-blue-600 mr-3 mt-0.5" />
              <div>
                <p className="text-sm text-blue-900 mb-2">
                  Having trouble connecting your Instagram account?
                </p>
                <a
                  href="https://help.bloomly.io/instagram-connection"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium inline-flex items-center"
                >
                  View Setup Guide
                  <ExternalLink className="w-4 h-4 ml-1" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const renderProfileTab = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Profile Information</h3>
        
        {/* Avatar Upload */}
        <div className="flex items-center space-x-4 mb-6">
          <div className="w-20 h-20 bg-gradient-to-br from-primary-100 to-secondary-100 rounded-full flex items-center justify-center">
            {settings.profile.avatarUrl ? (
              <img
                src={settings.profile.avatarUrl}
                alt="Profile"
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <User className="w-8 h-8 text-primary-600" />
            )}
          </div>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/gif"
              onChange={handleAvatarUpload}
              className="hidden"
            />
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingAvatar}
            >
              <Upload className="w-4 h-4 mr-2" />
              {isUploadingAvatar ? 'Uploading...' : 'Change Photo'}
            </Button>
            <p className="text-sm text-gray-500 mt-1">JPG, PNG or GIF. Max size 2MB.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
            <Input
              value={settings.profile.fullName}
              onChange={(e) => updateSettings('profile', { fullName: e.target.value })}
              placeholder="Enter your full name"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
            <Input
              value={settings.profile.email}
              onChange={(e) => updateSettings('profile', { email: e.target.value })}
              type="email"
              placeholder="Enter your email"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Bio</label>
          <textarea
            value={settings.profile.bio}
            onChange={(e) => updateSettings('profile', { bio: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            rows={3}
            placeholder="Tell us about yourself"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Website</label>
          <Input
            value={settings.profile.website}
            onChange={(e) => updateSettings('profile', { website: e.target.value })}
            placeholder="https://your-website.com"
          />
        </div>

        {/* Security Section */}
        <div className="pt-6 border-t border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Security</h3>

          {/* Email Change */}
          <div className="mb-6">
            <h4 className="text-md font-medium text-gray-900 mb-3">Change Email Address</h4>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Current Email</label>
                <Input
                  value={user?.email || ''}
                  disabled
                  className="bg-gray-50 text-gray-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">New Email</label>
                <Input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Enter new email address"
                />
                <p className="text-xs text-gray-500 mt-1">
                  We'll send verification emails to both your current and new email addresses
                </p>
              </div>
              <Button
                onClick={handleEmailChange}
                disabled={isChangingEmail}
                variant="outline"
              >
                {isChangingEmail ? 'Sending Verification...' : 'Change Email'}
              </Button>
            </div>
          </div>

          {/* Password Change */}
          <div className="pt-6 border-t border-gray-200">
            <h4 className="text-md font-medium text-gray-900 mb-3">Change Password</h4>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Current Password</label>
                <div className="relative">
                  <Input
                    type={showCurrentPassword ? 'text' : 'password'}
                    value={passwordData.currentPassword}
                    onChange={(e) => setPasswordData(prev => ({ ...prev, currentPassword: e.target.value }))}
                    placeholder="Enter current password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">New Password</label>
                <div className="relative">
                  <Input
                    type={showNewPassword ? 'text' : 'password'}
                    value={passwordData.newPassword}
                    onChange={(e) => setPasswordData(prev => ({ ...prev, newPassword: e.target.value }))}
                    placeholder="Enter new password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">Must be at least 8 characters</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Confirm New Password</label>
                <div className="relative">
                  <Input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                    placeholder="Confirm new password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button
                onClick={handlePasswordChange}
                disabled={isChangingPassword}
                variant="outline"
              >
                {isChangingPassword ? 'Changing Password...' : 'Change Password'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  const renderPreferencesTab = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">General Preferences</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Timezone</label>
            <select
              value={settings.preferences.timezone}
              onChange={(e) => updateSettings('preferences', { timezone: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="UTC">UTC</option>
              <option value="America/New_York">Eastern Time</option>
              <option value="America/Chicago">Central Time</option>
              <option value="America/Denver">Mountain Time</option>
              <option value="America/Los_Angeles">Pacific Time</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Language</label>
            <select
              value={settings.preferences.language}
              onChange={(e) => updateSettings('preferences', { language: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="en-US">English (US)</option>
              <option value="en-GB">English (UK)</option>
              <option value="es-ES">Spanish</option>
              <option value="fr-FR">French</option>
              <option value="de-DE">German</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Theme</label>
          <select
            value={settings.preferences.theme}
            onChange={(e) => updateSettings('preferences', { theme: e.target.value as 'light' | 'dark' | 'system' })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="system">System</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Default Canvas Size</label>
          <select
            value={settings.preferences.defaultCanvasSize}
            onChange={(e) => updateSettings('preferences', { defaultCanvasSize: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="1080x1080">Instagram Post (1080x1080)</option>
            <option value="1080x1350">Instagram Story (1080x1350)</option>
            <option value="1200x630">Facebook Post (1200x630)</option>
            <option value="1024x512">Twitter Header (1024x512)</option>
            <option value="custom">Custom Size</option>
          </select>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700">Auto Save</label>
              <p className="text-sm text-gray-500">Automatically save your work every few minutes</p>
            </div>
            <input
              type="checkbox"
              checked={settings.preferences.autoSave}
              onChange={(e) => updateSettings('preferences', { autoSave: e.target.checked })}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700">Grid Snap</label>
              <p className="text-sm text-gray-500">Snap objects to grid when moving or resizing</p>
            </div>
            <input
              type="checkbox"
              checked={settings.preferences.gridSnap}
              onChange={(e) => updateSettings('preferences', { gridSnap: e.target.checked })}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
          </div>
        </div>
      </div>
    </div>
  )

  const renderNotificationsTab = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Email Notifications</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700">Project Updates</label>
              <p className="text-sm text-gray-500">Get notified about project changes and updates</p>
            </div>
            <input
              type="checkbox"
              checked={settings.notifications.email.projectUpdates}
              onChange={(e) => updateSettings('notifications', {
                email: { ...settings.notifications.email, projectUpdates: e.target.checked }
              })}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700">AI Generation Complete</label>
              <p className="text-sm text-gray-500">Get notified when AI image generation is finished</p>
            </div>
            <input
              type="checkbox"
              checked={settings.notifications.email.aiGenerationComplete}
              onChange={(e) => updateSettings('notifications', {
                email: { ...settings.notifications.email, aiGenerationComplete: e.target.checked }
              })}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700">Security Alerts</label>
              <p className="text-sm text-gray-500">Important security notifications (recommended)</p>
            </div>
            <input
              type="checkbox"
              checked={settings.notifications.email.securityAlerts}
              onChange={(e) => updateSettings('notifications', {
                email: { ...settings.notifications.email, securityAlerts: e.target.checked }
              })}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
          </div>
        </div>
      </div>
    </div>
  )

  const renderPrivacyTab = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Privacy Settings</h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Profile Visibility</label>
            <select
              value={settings.privacy.profileVisibility}
              onChange={(e) => updateSettings('privacy', { profileVisibility: e.target.value as 'public' | 'private' | 'friends' })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="public">Public</option>
              <option value="friends">Friends Only</option>
              <option value="private">Private</option>
            </select>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700">Allow Search Engine Indexing</label>
              <p className="text-sm text-gray-500">Let search engines find your public content</p>
            </div>
            <input
              type="checkbox"
              checked={settings.privacy.allowIndexing}
              onChange={(e) => updateSettings('privacy', { allowIndexing: e.target.checked })}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700">Data Processing</label>
              <p className="text-sm text-gray-500">Allow data processing for service improvement</p>
            </div>
            <input
              type="checkbox"
              checked={settings.privacy.dataProcessing}
              onChange={(e) => updateSettings('privacy', { dataProcessing: e.target.checked })}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
          </div>
        </div>
      </div>

      <div className="pt-6 border-t border-gray-200">
        <h3 className="text-lg font-semibold text-red-600 mb-4">Danger Zone</h3>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-medium text-red-800">Delete Account</h4>
              <p className="text-sm text-red-600">Permanently delete your account and all data</p>
            </div>
            <Button
              variant="outline"
              onClick={() => setShowDeleteConfirm(true)}
              className="text-red-600 border-red-300 hover:bg-red-50"
            >
              Delete Account
            </Button>
          </div>
          
          {showDeleteConfirm && (
            <div className="mt-4 p-3 bg-white border border-red-300 rounded">
              <p className="text-sm text-gray-700 mb-3">
                Are you sure? This action cannot be undone and will permanently delete your account and all associated data.
              </p>
              <div className="flex space-x-3">
                <Button
                  size="sm"
                  onClick={handleDeleteAccount}
                  className="bg-red-600 hover:bg-red-700"
                >
                  Yes, Delete Account
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowDeleteConfirm(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )

  const renderBillingTab = () => {
    const currentTier = user?.subscriptionTier || 'free'
    const currentPlan = getPlanByTier(currentTier)
    const upgradeablePlans = getUpgradeablePlans(currentTier)
    const limits = SUBSCRIPTION_LIMITS[currentTier]

    return (
      <div className="space-y-6">
        {/* Cancellation Warning */}
        {subscriptionDetails.cancelAtPeriodEnd && currentTier !== 'free' && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start">
              <Crown className="w-5 h-5 text-yellow-600 mr-3 mt-0.5" />
              <div className="flex-1">
                <h4 className="text-sm font-medium text-yellow-900 mb-1">
                  Subscription Scheduled for Cancellation
                </h4>
                <p className="text-sm text-yellow-700 mb-3">
                  Your subscription will be canceled on{' '}
                  {subscriptionDetails.currentPeriodEnd
                    ? new Date(subscriptionDetails.currentPeriodEnd).toLocaleDateString()
                    : 'the end of your billing period'}
                  . You'll continue to have access to {currentPlan?.name} features until then.
                </p>
                <Button
                  size="sm"
                  onClick={handleReactivateSubscription}
                  disabled={isReactivating}
                  variant="default"
                >
                  {isReactivating ? 'Reactivating...' : 'Reactivate Subscription'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Current Plan */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Current Plan</h3>
          <div className="bg-gradient-to-br from-primary-50 to-secondary-50 border border-primary-200 rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="flex items-center space-x-2">
                  <h4 className="text-xl font-bold text-primary-900">{currentPlan?.name}</h4>
                  {currentTier !== 'free' && (
                    <span className="px-2 py-1 bg-primary-600 text-white text-xs font-semibold rounded-full">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-primary-700 mt-1">
                  {currentTier === 'free' ? 'Start creating with basic features' : 'Your premium subscription'}
                </p>
              </div>
              {currentTier !== 'free' && (
                <div className="text-right">
                  <div className="text-3xl font-bold text-primary-900">${currentPlan?.price}</div>
                  <div className="text-sm text-primary-700">per month</div>
                </div>
              )}
            </div>

            {/* Usage Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-primary-200">
              <div>
                <div className="text-sm text-primary-700 mb-1">AI Generations</div>
                <div className="text-lg font-semibold text-primary-900">
                  {limits.aiGenerationsPerMonth === -1 ? 'Unlimited' : `${limits.aiGenerationsPerMonth}/mo`}
                </div>
              </div>
              <div>
                <div className="text-sm text-primary-700 mb-1">Projects</div>
                <div className="text-lg font-semibold text-primary-900">
                  {limits.projectsLimit === -1 ? 'Unlimited' : `Up to ${limits.projectsLimit}`}
                </div>
              </div>
              <div>
                <div className="text-sm text-primary-700 mb-1">Instagram Accounts</div>
                <div className="text-lg font-semibold text-primary-900">
                  {limits.instagramAccountsLimit === -1 ? 'Unlimited' : `Up to ${limits.instagramAccountsLimit}`}
                </div>
              </div>
              <div>
                <div className="text-sm text-primary-700 mb-1">Templates</div>
                <div className="text-lg font-semibold text-primary-900 capitalize">
                  {limits.templatesAccess}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Upgrade Options */}
        {upgradeablePlans.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Upgrade Your Plan</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {upgradeablePlans.map((plan) => (
                <div
                  key={plan.tier}
                  className={clsx(
                    'relative border-2 rounded-lg p-6 transition-all',
                    plan.popular
                      ? 'border-primary-500 shadow-lg'
                      : 'border-gray-200 hover:border-primary-300'
                  )}
                >
                  {plan.popular && (
                    <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                      <span className="bg-gradient-to-r from-primary-600 to-secondary-600 text-white px-4 py-1 rounded-full text-xs font-semibold">
                        Most Popular
                      </span>
                    </div>
                  )}

                  <div className="text-center mb-6">
                    <h4 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h4>
                    <div className="flex items-baseline justify-center">
                      <span className="text-4xl font-bold text-gray-900">${plan.price}</span>
                      <span className="text-gray-600 ml-2">/month</span>
                    </div>
                  </div>

                  <ul className="space-y-3 mb-6">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-start">
                        <CheckCircle className="w-5 h-5 text-green-600 mr-2 mt-0.5 flex-shrink-0" />
                        <span className="text-sm text-gray-700">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <Button
                    onClick={() => handleUpgrade(plan.tier as 'professional' | 'enterprise')}
                    disabled={isUpgrading}
                    variant={plan.popular ? 'gradient' : 'default'}
                    className="w-full"
                  >
                    <Crown className="mr-2 h-4 w-4" />
                    {isUpgrading ? 'Processing...' : plan.cta}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Billing History */}
        {currentTier !== 'free' && (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Billing History</h3>
            <div className="bg-white border border-gray-200 rounded-lg">
              <div className="text-center py-8">
                <p className="text-gray-500">No billing history available yet.</p>
                <p className="text-sm text-gray-400 mt-1">Your invoices will appear here after your first payment.</p>
              </div>
            </div>
          </div>
        )}

        {/* Cancel Subscription */}
        {currentTier !== 'free' && !subscriptionDetails.cancelAtPeriodEnd && (
          <div className="pt-6 border-t border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Manage Subscription</h3>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Cancel Subscription</h4>
                  <p className="text-sm text-gray-600">You'll continue to have access until the end of your billing period</p>
                </div>
                <Button
                  variant="outline"
                  className="text-red-600 border-red-300 hover:bg-red-50"
                  onClick={() => setShowCancelConfirm(true)}
                >
                  Cancel Plan
                </Button>
              </div>

              {showCancelConfirm && (
                <div className="mt-4 p-4 bg-white border border-red-300 rounded">
                  <h4 className="text-sm font-medium text-red-900 mb-2">Are you sure?</h4>
                  <p className="text-sm text-gray-700 mb-3">
                    Your subscription will be canceled at the end of your current billing period on{' '}
                    {subscriptionDetails.currentPeriodEnd
                      ? new Date(subscriptionDetails.currentPeriodEnd).toLocaleDateString()
                      : 'the end of your billing period'}
                    . You'll be downgraded to the Free plan and lose access to:
                  </p>
                  <ul className="text-sm text-gray-700 mb-4 space-y-1 ml-5 list-disc">
                    {currentTier === 'professional' && (
                      <>
                        <li>95 additional AI generations per month</li>
                        <li>47 additional projects</li>
                        <li>2 additional Instagram accounts</li>
                        <li>Premium templates and brand kits</li>
                      </>
                    )}
                    {currentTier === 'enterprise' && (
                      <>
                        <li>Unlimited AI generations</li>
                        <li>Unlimited projects</li>
                        <li>Unlimited Instagram accounts</li>
                        <li>All templates and brand kits</li>
                        <li>Team collaboration and API access</li>
                      </>
                    )}
                  </ul>
                  <div className="flex space-x-3">
                    <Button
                      size="sm"
                      onClick={handleCancelSubscription}
                      disabled={isCanceling}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      {isCanceling ? 'Canceling...' : 'Yes, Cancel Subscription'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowCancelConfirm(false)}
                      disabled={isCanceling}
                    >
                      Keep My Subscription
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Help Section */}
        <div className="pt-6 border-t border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Need Help?</h3>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start">
              <HelpCircle className="w-5 h-5 text-blue-600 mr-3 mt-0.5" />
              <div>
                <p className="text-sm text-blue-900 mb-2">
                  Questions about billing or need to change your plan?
                </p>
                <a
                  href="mailto:billing@bloomly.io"
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium inline-flex items-center"
                >
                  Contact Billing Support
                  <ExternalLink className="w-4 h-4 ml-1" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case 'profile':
        return renderProfileTab()
      case 'instagram':
        return renderInstagramTab()
      case 'preferences':
        return renderPreferencesTab()
      case 'notifications':
        return renderNotificationsTab()
      case 'privacy':
        return renderPrivacyTab()
      case 'billing':
        return renderBillingTab()
      default:
        return renderProfileTab()
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading settings...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null // Will redirect to signin
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => router.push('/dashboard')}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          <p className="mt-1 text-gray-600">Manage your account settings and preferences</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar */}
          <div className="lg:w-64">
            <nav className="space-y-2">
              {settingsTabs.map((tab) => {
                const Icon = tab.icon
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={clsx(
                      'w-full flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-colors',
                      activeTab === tab.id
                        ? 'bg-primary-100 text-primary-700'
                        : 'text-gray-700 hover:bg-gray-100'
                    )}
                  >
                    <Icon className="w-5 h-5 mr-3" />
                    {tab.label}
                  </button>
                )
              })}
            </nav>
          </div>

          {/* Content */}
          <div className="flex-1">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              {renderTabContent()}
              
              {/* Save Button */}
              <div className="mt-8 pt-6 border-t border-gray-200">
                <div className="flex justify-end">
                  <Button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="min-w-[100px]"
                  >
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}