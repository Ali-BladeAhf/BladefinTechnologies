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
