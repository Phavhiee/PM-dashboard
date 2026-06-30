// middleware.ts
// Runs on every matched request before rendering.
// Responsibilities:
//   1. Refresh the Supabase session (keeps JWTs alive via cookie rotation).
//   2. Redirect unauthenticated users to /login.
//   3. Redirect stakeholders/executives to only their allowed routes.
//   4. Prevent authenticated users from visiting /login.

import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { UserRole } from '@/types/database'
import { STAKEHOLDER_ALLOWED_ROUTES } from '@/lib/constants'

// Public routes — no auth required
const PUBLIC_ROUTES = ['/login', '/register', '/auth/callback']
// Portal routes — token-gated, handled separately inside /portal/[token]
const PUBLIC_PREFIXES = ['/portal/']

function isPublicRoute(pathname: string): boolean {
  if (PUBLIC_ROUTES.includes(pathname)) return true
  if (PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))) return true
  return false
}

function isAllowedForRole(pathname: string, role: UserRole): boolean {
  if (role === 'super_admin' || role === 'product_manager') return true
  if (role === 'stakeholder' || role === 'executive') {
    return STAKEHOLDER_ALLOWED_ROUTES.some(
      (allowed) => pathname === allowed || pathname.startsWith(allowed + '/')
    )
  }
  return true // all other roles have full access
}

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
          // Write cookies to both the request (for downstream) and the response (for browser).
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refresh session — this is the critical call; do not remove.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl

  // ── Redirect root → dashboard
  if (pathname === '/') {
    if (user) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // ── Public routes — allow through
  if (isPublicRoute(pathname)) {
    // If already authenticated and hitting /login or /register, send to dashboard
    if (user && (pathname === '/login' || pathname === '/register')) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
    return supabaseResponse
  }

  // ── All other routes require authentication
  if (!user) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('next', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // ── Role-based access check
  // Fetch role from the profiles table (one lightweight query per request).
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const role = (profile?.role ?? 'developer') as UserRole

  if (!isAllowedForRole(pathname, role)) {
    // Redirect restricted users to the first route they can access
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Match all request paths EXCEPT:
     *   - _next/static  (static files)
     *   - _next/image   (image optimisation)
     *   - favicon.ico
     *   - Files with extensions (images, fonts, etc.)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|ttf)$).*)',
  ],
}
