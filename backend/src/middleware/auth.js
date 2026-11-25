import jwt from 'jsonwebtoken'
import env from '../config/env.js'
import User from '../models/User.js'

export async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null

    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required' })
    }

    const decoded = jwt.verify(token, env.jwtSecret)
    const user = await User.findById(decoded.id)

    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'Invalid or inactive user' })
    }

    req.user = user
    next()
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' })
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Insufficient permissions' })
    }
    next()
  }
}

/**
 * Allow either JWT (admin/editor) or a shared CMS API key header.
 * Useful for the dashboard before full login UI ships.
 */
export function protectCms(req, res, next) {
  const cmsKey = req.headers['x-cms-key']
  if (cmsKey && env.cmsApiKey && cmsKey === env.cmsApiKey) {
    req.user = { role: 'editor', via: 'cms-key' }
    return next()
  }
  return protect(req, res, next)
}

/**
 * If CMS key or Bearer JWT is present, attach req.user; otherwise continue as public.
 * Used so CMS can read draft content documents without blocking anonymous GETs.
 */
export async function optionalCmsAuth(req, res, next) {
  try {
    const cmsKey = req.headers['x-cms-key']
    if (cmsKey && env.cmsApiKey && cmsKey === env.cmsApiKey) {
      req.user = { role: 'editor', via: 'cms-key' }
      return next()
    }

    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null
    if (!token) return next()

    const decoded = jwt.verify(token, env.jwtSecret)
    const user = await User.findById(decoded.id)
    if (user && user.isActive) req.user = user
  } catch {
    // Public access continues without req.user
  }
  return next()
}
