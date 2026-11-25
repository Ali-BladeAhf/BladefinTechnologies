/**
 * Resolve CMS/media paths for <img src>.
 * Uploaded files are served from the API host under /uploads/...
 */
export function resolveMediaUrl(path) {
  if (!path) return ''
  if (/^(https?:|data:|blob:)/i.test(path)) return path
  if (path.startsWith('/uploads/')) {
    const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
    const origin = api.replace(/\/api\/?$/, '')
    return `${origin}${path}`
  }
  return path
}
