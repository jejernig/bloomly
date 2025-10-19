import { NextRequest, NextResponse } from 'next/server'

/**
 * Instagram OAuth Connect Route
 *
 * Generates Instagram OAuth authorization URL for user to initiate connection.
 *
 * @returns Authorization URL with OAuth parameters
 */
export async function GET(request: NextRequest) {
  try {
    const INSTAGRAM_APP_ID = process.env.NEXT_PUBLIC_INSTAGRAM_APP_ID || process.env.INSTAGRAM_APP_ID
    const REDIRECT_URI = `${process.env.NEXT_PUBLIC_APP_URL}/api/instagram/callback`

    if (!INSTAGRAM_APP_ID) {
      return NextResponse.json(
        { error: 'Instagram App ID not configured' },
        { status: 500 }
      )
    }

    // Generate CSRF state token
    const state = Math.random().toString(36).substring(7)

    // Build Instagram OAuth URL
    const authUrl = new URL('https://api.instagram.com/oauth/authorize')
    authUrl.searchParams.append('client_id', INSTAGRAM_APP_ID)
    authUrl.searchParams.append('redirect_uri', REDIRECT_URI)
    authUrl.searchParams.append('scope', 'instagram_business_basic,instagram_business_content_publish,instagram_business_manage_messages,instagram_business_manage_comments')
    authUrl.searchParams.append('response_type', 'code')
    authUrl.searchParams.append('state', state)

    return NextResponse.json({
      success: true,
      authUrl: authUrl.toString(),
      state,
    })
  } catch (error: any) {
    console.error('Instagram connect error:', error)

    return NextResponse.json(
      { error: error.message || 'Failed to generate Instagram authorization URL' },
      { status: 500 }
    )
  }
}
