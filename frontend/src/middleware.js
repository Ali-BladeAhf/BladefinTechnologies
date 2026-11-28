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

export function middleware(request) {
  const { pathname } = request.nextUrl

  if (!pathname.startsWith('/cms')) {
    return NextResponse.next()
  }

  const response = NextResponse.next()
  response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')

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
  return NextResponse.redirect(loginUrl)
}

export const config = {
  matcher: ['/cms', '/cms/:path*'],
}

