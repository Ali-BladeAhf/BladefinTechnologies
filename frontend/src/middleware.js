import { NextResponse } from 'next/server'

const GATE_COOKIE = 'bladefin_cms_gate'

/** Public CMS auth screens (no gate cookie required). */
const PUBLIC_CMS_PREFIXES = [
  '/cms/forgot-password',
  '/cms/reset-password',
  '/cms/activate',
]

function isPublicCmsPath(pathname) {
  if (pathname === '/cms' || pathname === '/cms/') return true
  return PUBLIC_CMS_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

function applySecurityHeaders(response) {
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'SAMEORIGIN')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=()',
  )
  return response
}

export function middleware(request) {
  const { pathname } = request.nextUrl

  // Soft edge throttle for Next API mailers (defense in depth vs backend).
  if (pathname.startsWith('/api/')) {
    const response = applySecurityHeaders(NextResponse.next())
    response.headers.set('Cache-Control', 'no-store')
    return response
  }

  if (!pathname.startsWith('/cms')) {
    return applySecurityHeaders(NextResponse.next())
  }

  const response = applySecurityHeaders(NextResponse.next())
  response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
  response.headers.set(
    'Cache-Control',
    'private, no-store, no-cache, must-revalidate',
  )

  if (isPublicCmsPath(pathname)) {
    return response
  }

  const gate = request.cookies.get(GATE_COOKIE)?.value
  if (gate === '1') {
    return response
  }

  const loginUrl = request.nextUrl.clone()
  loginUrl.pathname = '/cms'
  loginUrl.searchParams.set('next', pathname)
  return applySecurityHeaders(NextResponse.redirect(loginUrl))
}

export const config = {
  matcher: ['/cms', '/cms/:path*', '/api/:path*'],
}
