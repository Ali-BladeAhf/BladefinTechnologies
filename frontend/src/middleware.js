import { NextResponse } from 'next/server'

const GATE_COOKIE = 'bladefin_cms_gate'

/** Public CMS auth screens (no gate cookie required). */
const PUBLIC_CMS_PREFIXES = [
  '/cms/forgot-password',
  '/cms/reset-password',
  '/cms/activate',
]

function isPublicCmsPath(pathname) {
