'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/useAuthStore'
import { DashboardLayout } from '@/components/dashboard/DashboardLayout'
import { DashboardOverview } from '@/components/dashboard/DashboardOverview'
import { RecentProjects } from '@/components/dashboard/RecentProjects'
import { QuickActions } from '@/components/dashboard/QuickActions'
import { UsageStats } from '@/components/dashboard/UsageStats'
import { TemplateGrid } from '@/components/templates/TemplateGrid'
import { Button } from '@/components/ui/Button'
import { RefreshCcw } from 'lucide-react'
import { toast } from 'react-hot-toast'

const AUTO_REFRESH_INTERVAL = 30000 // 30 seconds

export default function DashboardPage() {
  const { user, isLoading } = useAuthStore()
  const router = useRouter()
  const [refreshKey, setRefreshKey] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastRefreshTime, setLastRefreshTime] = useState<Date>(new Date())

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/auth/signin')
    }
  }, [user, isLoading, router])

  // Manual refresh handler
  const handleManualRefresh = useCallback(() => {
    setIsRefreshing(true)
    setRefreshKey(prev => prev + 1)
    setLastRefreshTime(new Date())

    // Show subtle toast notification
    toast.success('Dashboard refreshed', {
      duration: 2000,
      position: 'bottom-right',
    })

    // Reset refreshing state after a short delay
    setTimeout(() => {
      setIsRefreshing(false)
    }, 1000)
  }, [])

  // Auto-refresh interval
  useEffect(() => {
    if (!user || isLoading) return

    const intervalId = setInterval(() => {
      setRefreshKey(prev => prev + 1)
      setLastRefreshTime(new Date())
    }, AUTO_REFRESH_INTERVAL)

    return () => {
      clearInterval(intervalId)
    }
  }, [user, isLoading])

  // Format last refresh time
  const formatLastRefreshTime = useCallback(() => {
    const now = new Date()
    const diff = Math.floor((now.getTime() - lastRefreshTime.getTime()) / 1000)

    if (diff < 60) {
      return `Updated ${diff}s ago`
    } else if (diff < 3600) {
      return `Updated ${Math.floor(diff / 60)}m ago`
    } else {
      return `Updated ${Math.floor(diff / 3600)}h ago`
    }
  }, [lastRefreshTime])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mb-4"></div>
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600 mt-1">
              Welcome back! Create stunning Instagram content for your boutique.
            </p>
          </div>

          {/* Refresh Button */}
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-500 hidden sm:inline">
              {formatLastRefreshTime()}
            </span>
            <Button
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              <RefreshCcw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Quick Actions */}
        <QuickActions />

        {/* Overview Stats */}
        <DashboardOverview key={`overview-${refreshKey}`} />

        {/* Usage Statistics */}
        <UsageStats key={`usage-${refreshKey}`} />

        {/* Recent Projects and Templates */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <RecentProjects key={`projects-${refreshKey}`} />
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Popular Templates
            </h2>
            <TemplateGrid
              limit={4}
              showHeader={false}
              className="grid-cols-2"
            />
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}