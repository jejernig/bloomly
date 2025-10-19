import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import type { Database } from '@/types/supabase'

/**
 * Next.js Middleware - Edge Route Protection
 * Runs on Vercel Edge Runtime before pages/API routes
 *
 * Protects:
 * - /dashboard/*
 * - /editor/*
 * - /projects/*
 * - /templates/* (authenticated)
 * - /analytics/*
 * - /settings/*
 * - /api/* (except public endpoints)
 */

export async function middleware(request: NextRequest) {
  const res = NextResponse.next()
  const supabase = createMiddlewareClient<Database>({ req: request, res })

  // Refresh session if expired - required for Server Components
  const {
    data: { session },
  } = await supabase.auth.getSession()

  const { pathname } = request.nextUrl

  // Public routes - allow without authentication
  const publicRoutes = [
    '/',
    '/auth/signin',
    '/auth/signup',
    '/auth/forgot-password',
    '/auth/reset-password',
    '/auth/callback',
    '/terms',
    '/privacy',
    '/api/health',
  ]

  const isPublicRoute = publicRoutes.some(route =>
    pathname === route || pathname.startsWith(`${route}/`)
  )

  // Allow public routes
  if (isPublicRoute) {
    return res
  }

  // Protected routes - require authentication
  const protectedRoutes = [
    '/dashboard',
    '/editor',
    '/projects',
    '/templates',
    '/analytics',
    '/settings',
    '/api',
  ]

  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route))

  if (isProtectedRoute && !session) {
    // Redirect to sign in with return URL
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = '/auth/signin'
    redirectUrl.searchParams.set('returnUrl', pathname)
    return NextResponse.redirect(redirectUrl)
  }

  // Tier-restricted routes (require specific subscription tier)
  if (pathname.startsWith('/analytics')) {
    if (!session) {
      const redirectUrl = request.nextUrl.clone()
      redirectUrl.pathname = '/auth/signin'
      redirectUrl.searchParams.set('returnUrl', pathname)
      return NextResponse.redirect(redirectUrl)
    }

    // Fetch user profile to check tier
    const { data: profile } = await supabase
      .from('users')
      .select('subscription_tier')
      .eq('id', session.user.id)
      .single()

    // Analytics requires Professional or Enterprise tier
    if (profile?.subscription_tier === 'free') {
      const redirectUrl = request.nextUrl.clone()
      redirectUrl.pathname = '/settings/billing'
      redirectUrl.searchParams.set('upgrade', 'analytics')
      return NextResponse.redirect(redirectUrl)
    }
  }

  return res
}

// Configure which routes use middleware
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico (favicon)
     * - public folder
     * - api/health (health check)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
