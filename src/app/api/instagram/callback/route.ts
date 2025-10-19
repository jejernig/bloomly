import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { connectInstagramAccount } from '@/lib/instagram-client'

/**
 * Instagram OAuth Callback Route
 *
 * Handles Instagram OAuth callback, exchanges authorization code for access token,
 * validates account type (Business/Creator only), and stores in database.
 *
 * @returns Redirect to settings page with success/error message
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const code = searchParams.get('code')
    const state = searchParams.get('state')
    const error = searchParams.get('error')
    const errorReason = searchParams.get('error_reason')
    const errorDescription = searchParams.get('error_description')

    // Handle OAuth errors (user denied, etc.)
    if (error) {
      console.error('Instagram OAuth error:', { error, errorReason, errorDescription })
      return NextResponse.redirect(
        new URL(`/settings?tab=instagram&error=${encodeURIComponent(errorDescription || error)}`, request.url)
      )
    }

    // Validate required parameters
    if (!code || !state) {
      return NextResponse.redirect(
        new URL('/settings?tab=instagram&error=Missing+authorization+code', request.url)
      )
    }

    // TODO: Validate CSRF state token (stored in session/cookie)
    // For now, we'll skip state validation but it should be implemented for production

    // Initialize Supabase client with cookies
    const cookieStore = cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value
          },
        },
      }
    )

    // Get authenticated user from session
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.redirect(
        new URL('/auth/signin?error=Authentication+required&redirect=/settings?tab=instagram', request.url)
      )
    }

    // Exchange authorization code for access token
    const account = await connectInstagramAccount(code)

    // Get user profile for subscription tier check
    const { data: userProfile } = await supabase
      .from('users')
      .select('subscription_tier')
      .eq('id', user.id)
      .single()

    const subscriptionTier = userProfile?.subscription_tier || 'free'

    // Get current Instagram account count
    const { data: existingAccounts } = await supabase
      .from('instagram_accounts')
      .select('id')
      .eq('user_id', user.id)
      .eq('is_active', true)

    const currentCount = existingAccounts?.length || 0

    // Check tier limits
    const limits = {
      free: 1,
      professional: 3,
      enterprise: -1, // unlimited
    }

    const limit = limits[subscriptionTier as keyof typeof limits] || 1

    if (limit !== -1 && currentCount >= limit) {
      return NextResponse.redirect(
        new URL(`/settings?tab=instagram&error=Account+limit+reached.+Upgrade+to+connect+more+accounts.`, request.url)
      )
    }

    // Check if account already connected
    const { data: existingAccount } = await supabase
      .from('instagram_accounts')
      .select('id, username')
      .eq('user_id', user.id)
      .eq('account_id', account.accountId)
      .eq('is_active', true)
      .single()

    if (existingAccount) {
      return NextResponse.redirect(
        new URL(`/settings?tab=instagram&error=Account+@${existingAccount.username}+is+already+connected`, request.url)
      )
    }

    // Insert Instagram account into database
    const { error: insertError } = await supabase
      .from('instagram_accounts')
      .insert({
        user_id: user.id,
        account_id: account.accountId,
        username: account.username,
        account_type: account.accountType,
        profile_picture_url: account.profilePictureUrl,
        followers_count: account.followersCount,
        media_count: account.mediaCount,
        access_token_encrypted: account.accessToken, // TODO: Encrypt before storing
        token_expires_at: account.tokenExpiresAt,
        is_active: true,
      })

    if (insertError) {
      console.error('Failed to store Instagram account:', insertError)
      throw new Error('Failed to save Instagram account')
    }

    // Success - redirect to settings with success message
    return NextResponse.redirect(
      new URL(`/settings?tab=instagram&success=Instagram+account+@${account.username}+connected+successfully`, request.url)
    )
  } catch (error: any) {
    console.error('Instagram callback error:', error)

    return NextResponse.redirect(
      new URL(`/settings?tab=instagram&error=${encodeURIComponent(error.message || 'Failed to connect Instagram account')}`, request.url)
    )
  }
}