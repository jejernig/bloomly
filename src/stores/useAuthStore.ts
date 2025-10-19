import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { supabase } from '@/lib/supabase'

export interface User {
  id: string
  email: string
  fullName?: string
  avatarUrl?: string
  subscriptionTier: 'free' | 'professional' | 'enterprise'
}

interface AuthStore {
  user: User | null
  isLoading: boolean
  isInitialized: boolean
  error: string | null
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  signUp: (email: string, password: string, fullName?: string) => Promise<{ success: boolean; error?: string }>
  signInWithGoogle: () => Promise<{ success: boolean; error?: string }>
  signOut: () => Promise<void>
  forgotPassword: (email: string) => Promise<{ success: boolean; error?: string }>
  resetPassword: (token: string, password: string) => Promise<{ success: boolean; error?: string }>
  updateProfile: (updates: { fullName?: string; avatarUrl?: string }) => Promise<{ success: boolean; error?: string }>
  initialize: () => Promise<void>
  clearError: () => void
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      isLoading: false,
      isInitialized: false,
      error: null,

      initialize: async () => {
        if (get().isInitialized) {
          return
        }

        set({ isLoading: true })

        try {
          const { data: { user: authUser } } = await supabase.auth.getUser()

          if (authUser) {
            // Fetch user profile from database to get subscription tier
            const { data: profile, error: profileError } = await supabase
              .from('users')
              .select('id, email, full_name, avatar_url, subscription_tier')
              .eq('id', authUser.id)
              .single() as { data: { id: string; email: string; full_name: string | null; avatar_url: string | null; subscription_tier: string } | null; error: any }

            if (profileError || !profile) {
              console.error('Failed to fetch user profile:', profileError)
              // Fall back to auth user data with default tier
              set({
                user: {
                  id: authUser.id,
                  email: authUser.email!,
                  fullName: authUser.user_metadata?.full_name,
                  avatarUrl: authUser.user_metadata?.avatar_url,
                  subscriptionTier: 'free'
                },
                isLoading: false,
                isInitialized: true
              })
              return
            }

            set({
              user: {
                id: profile.id,
                email: profile.email,
                fullName: profile.full_name || undefined,
                avatarUrl: profile.avatar_url || undefined,
                subscriptionTier: (profile.subscription_tier as 'free' | 'professional' | 'enterprise') || 'free'
              },
              isLoading: false,
              isInitialized: true
            })
          } else {
            set({
              user: null,
              isLoading: false,
              isInitialized: true
            })
          }
        } catch (error) {
          console.error('Auth initialization error:', error)
          set({
            user: null,
            isLoading: false,
            isInitialized: true,
            error: 'Failed to initialize authentication'
          })
        }
      },

      signIn: async (email: string, password: string) => {
        set({ isLoading: true, error: null })

        try {
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
          })

          if (error) {
            set({ error: error.message, isLoading: false })
            return { success: false, error: error.message }
          }

          if (data.user) {
            // Fetch user profile from database to get subscription tier
            const { data: profile, error: profileError } = await supabase
              .from('users')
              .select('id, email, full_name, avatar_url, subscription_tier')
              .eq('id', data.user.id)
              .single() as { data: { id: string; email: string; full_name: string | null; avatar_url: string | null; subscription_tier: string } | null; error: any }

            if (profileError || !profile) {
              console.error('Failed to fetch user profile:', profileError)
              // Fall back to auth user data with default tier
              set({
                user: {
                  id: data.user.id,
                  email: data.user.email!,
                  fullName: data.user.user_metadata?.full_name,
                  avatarUrl: data.user.user_metadata?.avatar_url,
                  subscriptionTier: 'free'
                },
                isLoading: false
              })
              return { success: true }
            }

            set({
              user: {
                id: profile.id,
                email: profile.email,
                fullName: profile.full_name || undefined,
                avatarUrl: profile.avatar_url || undefined,
                subscriptionTier: (profile.subscription_tier as 'free' | 'professional' | 'enterprise') || 'free'
              },
              isLoading: false
            })
            return { success: true }
          }

          return { success: false, error: 'No user data returned' }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'An error occurred'
          set({ error: errorMessage, isLoading: false })
          return { success: false, error: errorMessage }
        }
      },

      signUp: async (email: string, password: string, fullName?: string) => {
        set({ isLoading: true, error: null })
        
        try {
          const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
          const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
          
          if (!supabaseUrl || !supabaseKey) {
            throw new Error('Missing Supabase configuration')
          }
          
          // Use Supabase REST API for better error handling during registration
          const response = await fetch(`${supabaseUrl}/auth/v1/signup`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': supabaseKey,
            },
            body: JSON.stringify({
              email,
              password,
              data: fullName ? { full_name: fullName } : {}
            }),
          })
          
          if (!response.ok) {
            const errorData = await response.json()
            const errorMessage = errorData.error_description || errorData.msg || 'Registration failed'
            set({ error: errorMessage, isLoading: false })
            return { success: false, error: errorMessage }
          }
          
          const authData = await response.json()
          
          // Handle successful registration - Supabase signup returns user data at root level
          if (authData.id && authData.email) {
            // Create user profile in database (still use Supabase client for database operations)
            try {
              // Use type assertion to bypass Supabase type issues
              const { error: insertError } = await (supabase.from('users') as any).insert({
                id: authData.id,
                email: authData.email,
                full_name: fullName || null,
                subscription_tier: 'free',
              })
              
              if (insertError) {
                console.warn('Profile creation failed (non-critical):', insertError)
              }
            } catch (dbError) {
              // Profile creation failed, but auth succeeded - this is acceptable
              console.warn('Profile creation failed (non-critical):', dbError)
            }
            
            // Don't set user state for signup (user needs to verify email first)
            set({ isLoading: false })
            return { success: true }
          } else {
            const errorMessage = 'Invalid registration response'
            set({ error: errorMessage, isLoading: false })
            return { success: false, error: errorMessage }
          }
          
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'An error occurred'
          set({ error: errorMessage, isLoading: false })
          return { success: false, error: errorMessage }
        }
      },

      signInWithGoogle: async () => {
        set({ isLoading: true, error: null })
        
        try {
          const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
          const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
          
          if (!supabaseUrl || !supabaseKey) {
            throw new Error('Missing Supabase configuration')
          }
          
          // Use Supabase REST API for OAuth initiation
          const redirectTo = `${window.location.origin}/auth/callback`
          const { data, error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
              redirectTo
            }
          })
          
          if (error) {
            set({ error: error.message, isLoading: false })
            return { success: false, error: error.message }
          }
          
          // OAuth redirect will handle the rest
          set({ isLoading: false })
          return { success: true }
          
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'An error occurred'
          set({ error: errorMessage, isLoading: false })
          return { success: false, error: errorMessage }
        }
      },

      signOut: async () => {
        try {
          await supabase.auth.signOut()
          set({ user: null, error: null })
        } catch (error) {
          console.error('Sign out error:', error)
          // Still clear user state even if sign out fails
          set({ user: null, error: null })
        }
      },

      forgotPassword: async (email: string) => {
        set({ isLoading: true, error: null })
        
        try {
          const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/auth/reset-password`
          })
          
          if (error) {
            set({ error: error.message, isLoading: false })
            return { success: false, error: error.message }
          }
          
          set({ isLoading: false })
          return { success: true }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'An error occurred'
          set({ error: errorMessage, isLoading: false })
          return { success: false, error: errorMessage }
        }
      },

      resetPassword: async (token: string, password: string) => {
        set({ isLoading: true, error: null })

        try {
          const { data, error } = await supabase.auth.updateUser({
            password
          })

          if (error) {
            set({ error: error.message, isLoading: false })
            return { success: false, error: error.message }
          }

          if (data.user) {
            // Fetch user profile from database to get subscription tier
            const { data: profile, error: profileError } = await supabase
              .from('users')
              .select('id, email, full_name, avatar_url, subscription_tier')
              .eq('id', data.user.id)
              .single() as { data: { id: string; email: string; full_name: string | null; avatar_url: string | null; subscription_tier: string } | null; error: any }

            if (profileError || !profile) {
              console.error('Failed to fetch user profile:', profileError)
              set({
                user: {
                  id: data.user.id,
                  email: data.user.email!,
                  fullName: data.user.user_metadata?.full_name,
                  avatarUrl: data.user.user_metadata?.avatar_url,
                  subscriptionTier: 'free'
                },
                isLoading: false
              })
              return { success: true }
            }

            set({
              user: {
                id: profile.id,
                email: profile.email,
                fullName: profile.full_name || undefined,
                avatarUrl: profile.avatar_url || undefined,
                subscriptionTier: (profile.subscription_tier as 'free' | 'professional' | 'enterprise') || 'free'
              },
              isLoading: false
            })
            return { success: true }
          }

          return { success: false, error: 'Password reset failed' }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'An error occurred'
          set({ error: errorMessage, isLoading: false })
          return { success: false, error: errorMessage }
        }
      },

      updateProfile: async (updates: { fullName?: string; avatarUrl?: string }) => {
        const currentUser = get().user
        if (!currentUser) {
          return { success: false, error: 'Not authenticated' }
        }

        set({ isLoading: true, error: null })

        try {
          const response = await fetch('/api/user/profile', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              fullName: updates.fullName,
              avatarUrl: updates.avatarUrl
            }),
          })

          const result = await response.json()

          if (!response.ok) {
            set({ error: result.error || 'Failed to update profile', isLoading: false })
            return { success: false, error: result.error || 'Failed to update profile' }
          }

          if (result.success && result.data) {
            // Update user state with new profile data
            set({
              user: {
                id: result.data.id,
                email: result.data.email,
                fullName: result.data.fullName,
                avatarUrl: result.data.avatarUrl,
                subscriptionTier: result.data.subscriptionTier
              },
              isLoading: false
            })
            return { success: true }
          }

          return { success: false, error: 'Invalid response from server' }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'An error occurred'
          set({ error: errorMessage, isLoading: false })
          return { success: false, error: errorMessage }
        }
      },

      clearError: () => {
        set({ error: null })
      }
    }),
    {
      name: 'auth-store',
      partialize: (state) => ({ 
        user: state.user,
        isInitialized: state.isInitialized
      }),
    }
  )
)