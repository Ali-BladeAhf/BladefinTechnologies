import jwt from 'jsonwebtoken'
import env from '../config/env.js'
import User from '../models/User.js'
import {
  resolvePermissions,
  userHasPermission,
} from '../rbac/access.js'

export async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null

    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: 'Authentication required' })
    }

    const decoded = jwt.verify(token, env.jwtSecret)
    const user = await User.findById(decoded.id)

    if (!user || !user.isActive) {
      return res
        .status(401)
        .json({ success: false, message: 'Invalid or inactive user' })
    }

    req.user = user
    req.permissions = await resolvePermissions(user)
    next()
  } catch {
    return res
      .status(401)
      .json({ success: false, message: 'Invalid or expired token' })
  }
}

/**
 * Legacy role-slug gate (admin/editor). Prefer requirePermission for new routes.
 */
export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ success: false, message: 'Insufficient permissions' })
    }
    next()
  }
}

/**
 * Dynamic RBAC: require at least one of the listed permission keys.
 */
export function requirePermission(...permissionKeys) {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res
          .status(401)
          .json({ success: false, message: 'Authentication required' })
      }

      const permissions =
        req.permissions || (await resolvePermissions(req.user))
      req.permissions = permissions

      if (!userHasPermission(permissions, permissionKeys)) {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
          required: permissionKeys,
        })
      }
      next()
    } catch (err) {
      next(err)
    }
  }
}

/**
 * Allow JWT user or shared CMS API key (break-glass editor permissions).
 */
export function protectCms(req, res, next) {
  const cmsKey = req.headers['x-cms-key']
  if (cmsKey && env.cmsApiKey && cmsKey === env.cmsApiKey) {
    req.user = { role: 'editor', via: 'cms-key' }
    return resolvePermissions(req.user)
      .then((permissions) => {
        req.permissions = permissions
        next()
      })
      .catch(next)
  }
  return protect(req, res, next)
}

/**
 * Optional auth for public GETs that still unlock drafts for CMS clients.
 */
export async function optionalCmsAuth(req, res, next) {
  try {
    const cmsKey = req.headers['x-cms-key']
    if (cmsKey && env.cmsApiKey && cmsKey === env.cmsApiKey) {
      req.user = { role: 'editor', via: 'cms-key' }
      req.permissions = await resolvePermissions(req.user)
      return next()
    }

    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null
    if (!token) return next()

    const decoded = jwt.verify(token, env.jwtSecret)
    const user = await User.findById(decoded.id)
    if (user && user.isActive) {
      req.user = user
      req.permissions = await resolvePermissions(user)
    }
  } catch {
    // Public access continues without req.user
  }
  return next()
}
