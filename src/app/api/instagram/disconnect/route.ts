import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { disconnectInstagramAccount } from '@/lib/instagram-client'

/**
 * Instagram Account Disconnect Route
 *
 * Revokes Instagram access token and removes account from database.
 *
 * @body { accountId: string }
 * @returns Success confirmation or error
 */
export async function POST(request: NextRequest) {
  try {
    const { accountId } = await request.json()

    if (!accountId) {
      return NextResponse.json(
        { error: 'Account ID required' },
        { status: 400 }
      )
    }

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
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Get Instagram account from database
    const { data: account, error: fetchError } = await supabase
      .from('instagram_accounts')
      .select('account_id, access_token_encrypted, username')
      .eq('user_id', user.id)
      .eq('account_id', accountId)
      .eq('is_active', true)
      .single()

    if (fetchError || !account) {
      return NextResponse.json(
        { error: 'Instagram account not found' },
        { status: 404 }
      )
    }

    // Revoke access token via Instagram API
    try {
      await disconnectInstagramAccount(
        account.account_id,
        account.access_token_encrypted // TODO: Decrypt before using
      )
    } catch (revokeError: any) {
      // Log error but continue with database deletion
      // Token might already be invalid/revoked
      console.error('Failed to revoke Instagram token:', revokeError)
    }

    // Mark account as inactive in database (soft delete)
    const { error: updateError } = await supabase
      .from('instagram_accounts')
      .update({
        is_active: false,
        disconnected_at: new Date().toISOString(),
      })
      .eq('user_id', user.id)
      .eq('account_id', accountId)

    if (updateError) {
      console.error('Failed to update Instagram account:', updateError)
      throw new Error('Failed to disconnect Instagram account')
    }

    return NextResponse.json({
      success: true,
      message: `Instagram account @${account.username} disconnected successfully`,
    })
  } catch (error: any) {
    console.error('Instagram disconnect error:', error)

    return NextResponse.json(
      { error: error.message || 'Failed to disconnect Instagram account' },
      { status: 500 }
    )
  }
}