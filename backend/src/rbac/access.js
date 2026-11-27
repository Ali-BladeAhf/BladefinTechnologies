import Role from '../models/Role.js'
import {
  ALL_PERMISSIONS,
  EDITOR_PERMISSIONS,
  sanitizePermissions,
  userCanAccessModule,
} from './permissions.js'

/**
 * Resolve effective permission keys for a request user (JWT User doc or CMS-key stub).
 */
export async function resolvePermissions(user) {
  if (!user) return []

  if (user.via === 'cms-key') {
    return [...EDITOR_PERMISSIONS]
  }

  if (user.role === 'admin' && !user.roleId) {
    return [...ALL_PERMISSIONS]
  }

  if (user.roleId) {
    const role = await Role.findById(user.roleId).lean()
    if (role?.isActive) return sanitizePermissions(role.permissions || [])
  }

  if (user.role) {
    const role = await Role.findOne({ slug: user.role, isActive: true }).lean()
    if (role) return sanitizePermissions(role.permissions || [])
  }

  return []
}

export function userHasPermission(permissions, required) {
  const list = Array.isArray(permissions) ? permissions : []
  const needed = Array.isArray(required) ? required : [required]
  return needed.some((key) => {
    if (list.includes(key)) return true
    // Having write/execute on a module also satisfies a .read check.
    if (String(key).endsWith('.read')) {
      const module = String(key).slice(0, -'.read'.length)
      return (
        list.includes(`${module}.write`) || list.includes(`${module}.execute`)
      )
    }
    return false
  })
}

export function userHasModuleAccess(permissions, module) {
  return userCanAccessModule(permissions, module)
}

export async function serializeAuthUser(user) {
  const permissions = await resolvePermissions(user)
  let roleName = user.role || 'editor'
  if (user.roleId) {
    const role = await Role.findById(user.roleId).lean()
    if (role) roleName = role.name
  }
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    roleId: user.roleId ? String(user.roleId) : null,
    roleName,
    permissions,
    isActive: user.isActive !== false,
    lastLoginAt: user.lastLoginAt || null,
  }
}
