'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/useAuthStore'
import { DashboardLayout } from '@/components/dashboard/DashboardLayout'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import {
  AnalyticsData,
  EngagementTrend,
  AudienceInsights,
  PublishedPost,
  EngagementData
} from '@/types'
import {
  Calendar,
  TrendingUp,
  Users,
  Heart,
  MessageCircle,
  Share2,
  Eye,
  Download,
  Filter,
  RefreshCcw,
  BarChart3,
  PieChart,
  Activity,
  Target,
  Clock,
  Globe,
  Zap,
  Lock,
  Sparkles
} from 'lucide-react'
import {
  LineChart,
  Line,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts'
import { toast } from 'react-hot-toast'

type DateRange = '7d' | '30d' | '90d' | '1y'
type MetricView = 'overview' | 'engagement' | 'audience' | 'posts'

export default function AnalyticsPage() {
  const { user, isLoading } = useAuthStore()
  const router = useRouter()
  
  // State management
  const [dateRange, setDateRange] = useState<DateRange>('30d')
  const [activeView, setActiveView] = useState<MetricView>('overview')
  const [customStartDate, setCustomStartDate] = useState('')
  const [customEndDate, setCustomEndDate] = useState('')
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(true)

  // Real analytics data state
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)

  // Authentication redirect
  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/auth/signin')
    }
  }, [user, isLoading, router])

  // Fetch analytics data from API
  useEffect(() => {
    if (user) {
      fetchAnalyticsData()
    }
  }, [user, dateRange])

  const fetchAnalyticsData = async () => {
    setIsLoadingAnalytics(true)
    setApiError(null)

    try {
      const response = await fetch(`/api/analytics?range=${dateRange}`)
      const result = await response.json()

      if (!response.ok) {
        if (response.status === 403 && result.requiresUpgrade) {
          // User doesn't have access - show upgrade CTA
          setApiError('upgrade_required')
        } else {
          setApiError(result.error || 'Failed to load analytics')
        }
        setIsLoadingAnalytics(false)
        return
      }

      if (result.success) {
        setAnalyticsData(result.data)
      }
    } catch (error) {
      console.error('Error fetching analytics:', error)
      setApiError('Failed to load analytics data')
    } finally {
      setIsLoadingAnalytics(false)
    }
  }

  const getDateRangeLabel = (range: DateRange) => {
    switch (range) {
      case '7d': return 'Last 7 days'
      case '30d': return 'Last 30 days'
      case '90d': return 'Last 90 days'
      case '1y': return 'Last year'
    }
  }

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M'
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K'
    }
    return num.toString()
  }

  const exportData = async () => {
    if (!analyticsData) {
      toast.error('No analytics data to export')
      return
    }

    try {
      const csvData = [
        'Date,Likes,Comments,Shares,Reach',
        ...analyticsData.engagementTrends.map(trend =>
          `${trend.date},${trend.likes},${trend.comments},${trend.shares},${trend.reach}`
        )
      ].join('\n')

      const blob = new Blob([csvData], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `bloomly-analytics-${dateRange}-${new Date().toISOString().split('T')[0]}.csv`
      a.click()
      window.URL.revokeObjectURL(url)
      toast.success('Analytics data exported successfully')
    } catch (error) {
      console.error('Export error:', error)
      toast.error('Failed to export analytics data')
    }
  }

  // Render upgrade CTA for Free tier users
  if (apiError === 'upgrade_required') {
    return (
      <DashboardLayout>
        <div className="max-w-4xl mx-auto px-4 py-12">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <div className="mx-auto w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mb-4">
              <Lock className="h-8 w-8 text-primary-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Unlock Analytics & Insights
            </h2>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              Analytics is a Professional feature. Upgrade your plan to track your Instagram
              performance, understand your audience, and optimize your content strategy.
            </p>

            {/* Feature Benefits */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 text-left">
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center mb-3">
                  <BarChart3 className="h-5 w-5 text-primary-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-1">Performance Tracking</h3>
                <p className="text-sm text-gray-600">
                  Monitor likes, comments, shares, and engagement rates over time
                </p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center mb-3">
                  <Users className="h-5 w-5 text-primary-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-1">Audience Insights</h3>
                <p className="text-sm text-gray-600">
                  Understand demographics, locations, and active hours of your followers
                </p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center mb-3">
                  <Target className="h-5 w-5 text-primary-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-1">Content Optimization</h3>
                <p className="text-sm text-gray-600">
                  Identify your top posts and discover what resonates with your audience
                </p>
              </div>
            </div>

            {/* Pricing Comparison */}
            <div className="bg-gradient-to-br from-primary-50 to-secondary-50 rounded-lg p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm text-gray-600">Current Plan</p>
                  <p className="text-lg font-semibold text-gray-900">Free</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-600">Upgrade to</p>
                  <p className="text-lg font-semibold text-primary-600">Professional</p>
                </div>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-gray-900">
                  $29<span className="text-lg text-gray-600">/month</span>
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  100 AI generations/month • 50 projects • Analytics • Brand kits
                </p>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex items-center justify-center gap-3">
              <Button
                onClick={() => router.push('/settings')}
                variant="default"
                className="flex items-center gap-2"
              >
                <Sparkles className="h-4 w-4" />
                Upgrade to Professional
              </Button>
              <Button
                onClick={() => router.push('/dashboard')}
                variant="outline"
              >
                Back to Dashboard
              </Button>
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  // Loading state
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

  // Unauthenticated state
  if (!user) {
    return null
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
            <p className="text-gray-600 mt-1">
              Track your Instagram performance and audience insights
            </p>
          </div>
          <div className="mt-4 sm:mt-0 flex items-center gap-3">
            <Button onClick={exportData} variant="outline" className="flex items-center gap-2">
              <Download className="h-4 w-4" />
              Export Data
            </Button>
            <Button variant="outline" className="flex items-center gap-2">
              <RefreshCcw className="h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-gray-500" />
                <span className="text-sm text-gray-600">Period:</span>
              </div>
              <div className="flex items-center bg-gray-100 rounded-lg p-1">
                {(['7d', '30d', '90d', '1y'] as DateRange[]).map((range) => (
                  <button
                    key={range}
                    onClick={() => setDateRange(range)}
                    className={`px-3 py-1 rounded text-sm ${
                      dateRange === range 
                        ? 'bg-white text-gray-900 shadow-sm' 
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    {getDateRangeLabel(range)}
                  </button>
                ))}
              </div>
            </div>

            {/* View Toggle */}
            <div className="flex items-center bg-gray-100 rounded-lg p-1">
              {([
                { id: 'overview', label: 'Overview', icon: BarChart3 },
                { id: 'engagement', label: 'Engagement', icon: Heart },
                { id: 'audience', label: 'Audience', icon: Users },
                { id: 'posts', label: 'Posts', icon: Activity }
              ] as { id: MetricView, label: string, icon: any }[]).map((view) => (
                <button
                  key={view.id}
                  onClick={() => setActiveView(view.id)}
                  className={`flex items-center gap-2 px-3 py-2 rounded text-sm ${
                    activeView === view.id
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <view.icon className="h-4 w-4" />
                  {view.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {isLoadingAnalytics ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mb-4"></div>
              <p className="text-gray-600">Loading analytics data...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Key Metrics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Posts</p>
                    <p className="text-2xl font-bold text-gray-900">{analyticsData?.totalPosts || 0}</p>
                    <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                      <Clock className="h-3 w-3" />
                      Last {getDateRangeLabel(dateRange).toLowerCase()}
                    </p>
                  </div>
                  <div className="p-3 bg-primary-100 rounded-lg">
                    <Activity className="h-6 w-6 text-primary-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Engagement</p>
                    <p className="text-2xl font-bold text-gray-900">{formatNumber(analyticsData?.totalEngagement || 0)}</p>
                    <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                      <Heart className="h-3 w-3" />
                      Likes + Comments + Shares
                    </p>
                  </div>
                  <div className="p-3 bg-green-100 rounded-lg">
                    <Heart className="h-6 w-6 text-green-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Avg. Engagement Rate</p>
                    <p className="text-2xl font-bold text-gray-900">{analyticsData?.averageEngagementRate || 0}%</p>
                    <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                      <Target className="h-3 w-3" />
                      Per post average
                    </p>
                  </div>
                  <div className="p-3 bg-blue-100 rounded-lg">
                    <Target className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Followers</p>
                    <p className="text-2xl font-bold text-gray-900">{formatNumber(analyticsData?.audienceInsights.totalFollowers || 0)}</p>
                    <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                      <Users className="h-3 w-3" />
                      Instagram accounts
                    </p>
                  </div>
                  <div className="p-3 bg-purple-100 rounded-lg">
                    <Users className="h-6 w-6 text-purple-600" />
                  </div>
                </div>
              </div>
            </div>

            {activeView === 'overview' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Engagement Trends Chart */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Engagement Trends</h3>
                  {analyticsData && analyticsData.engagementTrends.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={analyticsData.engagementTrends}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis
                          dataKey="date"
                          tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          tick={{ fontSize: 12 }}
                          stroke="#9ca3af"
                        />
                        <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                          labelFormatter={(value) => new Date(value).toLocaleDateString()}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Line type="monotone" dataKey="likes" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} name="Likes" />
                        <Line type="monotone" dataKey="comments" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} name="Comments" />
                        <Line type="monotone" dataKey="shares" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} name="Shares" />
                        <Line type="monotone" dataKey="reach" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 3 }} name="Reach" />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-64 flex items-center justify-center text-gray-500">
                      <div className="text-center">
                        <BarChart3 className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                        <p className="text-sm">No engagement data available</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Top Performing Posts */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Performing Posts</h3>
                  <div className="space-y-4">
                    {analyticsData && analyticsData.topPerformingPosts.length > 0 ? (
                      analyticsData.topPerformingPosts.map((post, index) => (
                        <div key={post.id} className="border border-gray-100 rounded-lg p-4">
                          <div className="flex items-start gap-3">
                            <div
                              className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
                                index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : 'bg-orange-600'
                              }`}
                            ></div>
                            <div className="flex-1">
                              <p className="text-sm text-gray-900 line-clamp-2 mb-2">{post.caption}</p>
                              <div className="flex items-center gap-4 text-xs text-gray-500">
                                <span className="flex items-center gap-1">
                                  <Heart className="h-3 w-3" />
                                  {post.engagementData?.likes || 0}
                                </span>
                                <span className="flex items-center gap-1">
                                  <MessageCircle className="h-3 w-3" />
                                  {post.engagementData?.comments || 0}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Eye className="h-3 w-3" />
                                  {post.engagementData?.reach || 0}
                                </span>
                                <span className="text-green-600 font-medium">
                                  {post.engagementData?.engagementRate?.toFixed(1) || 0}% rate
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-8 text-center text-gray-500">
                        <Activity className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                        <p className="text-sm">No published posts yet</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeView === 'audience' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Demographics */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Age Groups</h3>
                  <div className="space-y-3">
                    {analyticsData?.audienceInsights.demographics.ageGroups && analyticsData.audienceInsights.demographics.ageGroups.length > 0 ? (
                      analyticsData.audienceInsights.demographics.ageGroups.map((group, index) => (
                        <div key={index} className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">{group.range}</span>
                          <div className="flex items-center gap-2">
                            <div className="w-20 bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-primary-600 h-2 rounded-full"
                                style={{ width: `${group.percentage}%` }}
                              ></div>
                            </div>
                            <span className="text-sm font-medium text-gray-900 w-8">{group.percentage}%</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-8 text-center text-gray-500">
                        <Users className="h-10 w-10 mx-auto mb-2 text-gray-300" />
                        <p className="text-sm">Age demographics unavailable</p>
                        <p className="text-xs text-gray-400 mt-1">Connect Instagram for insights</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Gender Split</h3>
                  <div className="space-y-3">
                    {analyticsData?.audienceInsights.demographics.genderSplit && analyticsData.audienceInsights.demographics.genderSplit.length > 0 ? (
                      analyticsData.audienceInsights.demographics.genderSplit.map((gender, index) => (
                        <div key={index} className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">{gender.gender}</span>
                          <div className="flex items-center gap-2">
                            <div className="w-20 bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-secondary-600 h-2 rounded-full"
                                style={{ width: `${gender.percentage}%` }}
                              ></div>
                            </div>
                            <span className="text-sm font-medium text-gray-900 w-8">{gender.percentage}%</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-8 text-center text-gray-500">
                        <Users className="h-10 w-10 mx-auto mb-2 text-gray-300" />
                        <p className="text-sm">Gender data unavailable</p>
                        <p className="text-xs text-gray-400 mt-1">Connect Instagram for insights</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Locations</h3>
                  <div className="space-y-3">
                    {analyticsData?.audienceInsights.demographics.locations && analyticsData.audienceInsights.demographics.locations.length > 0 ? (
                      analyticsData.audienceInsights.demographics.locations.map((location, index) => (
                        <div key={index} className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">{location.location}</span>
                          <div className="flex items-center gap-2">
                            <div className="w-20 bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-green-600 h-2 rounded-full"
                                style={{ width: `${location.percentage}%` }}
                              ></div>
                            </div>
                            <span className="text-sm font-medium text-gray-900 w-8">{location.percentage}%</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-8 text-center text-gray-500">
                        <Globe className="h-10 w-10 mx-auto mb-2 text-gray-300" />
                        <p className="text-sm">Location data unavailable</p>
                        <p className="text-xs text-gray-400 mt-1">Connect Instagram for insights</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeView === 'engagement' && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">Audience Active Hours</h3>
                {analyticsData?.audienceInsights.activeHours && analyticsData.audienceInsights.activeHours.length > 0 ? (
                  <>
                    <div className="grid grid-cols-12 gap-1 mb-4">
                      {analyticsData.audienceInsights.activeHours.map((hour, index) => (
                        <div key={index} className="text-center">
                          <div
                            className="bg-primary-200 rounded-sm mb-1 mx-auto"
                            style={{
                              height: `${(hour.activity / 100) * 60}px`,
                              minHeight: '4px',
                              width: '20px'
                            }}
                          ></div>
                          <div className="text-xs text-gray-500">
                            {hour.hour.toString().padStart(2, '0')}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-center gap-4 text-sm text-gray-600">
                      <span>Peak activity times shown above</span>
                      <span>•</span>
                      <span>Based on engagement patterns</span>
                    </div>
                  </>
                ) : (
                  <div className="h-64 flex items-center justify-center text-gray-500">
                    <div className="text-center">
                      <Clock className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                      <p className="text-sm">Active hours data unavailable</p>
                      <p className="text-xs text-gray-400 mt-1">Connect Instagram for insights</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  )
}