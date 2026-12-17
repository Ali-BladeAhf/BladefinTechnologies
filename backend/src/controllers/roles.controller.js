import Role from '../models/Role.js'
import User from '../models/User.js'
import {
  ALL_PERMISSIONS,
  PERMISSIONS,
  RBAC_MODULES,
  sanitizePermissions,
} from '../rbac/permissions.js'
import { invalidatePermissionCache } from '../middleware/auth.js'

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export async function listPermissions(_req, res) {
  res.json({
    success: true,
    count: PERMISSIONS.length,
    data: PERMISSIONS,
    modules: RBAC_MODULES,
  })
}

export async function listRoles(req, res, next) {
  try {
    const status = String(req.query.status || 'active').toLowerCase()
    const filter = {}
    if (status === 'active') filter.isActive = true
    if (status === 'inactive') filter.isActive = false
    // status=all → no isActive filter

    const roles = await Role.find(filter).sort({ isSystem: -1, name: 1 }).lean()
    const counts = await User.aggregate([
      { $match: { roleId: { $ne: null } } },
      { $group: { _id: '$roleId', staffCount: { $sum: 1 } } },
    ])
    const countMap = new Map(
      counts.map((row) => [String(row._id), row.staffCount]),
    )

    const data = roles.map((role) => ({
      ...role,
      id: role._id,
      permissionCount: (role.permissions || []).length,
      staffCount: countMap.get(String(role._id)) || 0,
      modules: [
        ...new Set(
          (role.permissions || []).map((key) => String(key).split('.')[0]),
        ),
      ].sort(),
    }))

    res.json({ success: true, count: data.length, data })
  } catch (err) {
    next(err)
  }
}

export async function getRole(req, res, next) {
  try {
    const role = await Role.findById(req.params.id).lean()
    if (!role) {
      return res.status(404).json({ success: false, message: 'Role not found' })
    }
    const staffCount = await User.countDocuments({ roleId: role._id })
    res.json({
      success: true,
      data: {
        ...role,
        id: role._id,
        permissionCount: (role.permissions || []).length,
        staffCount,
      },
    })
  } catch (err) {
    next(err)
  }
}

export async function createRole(req, res, next) {
  try {
    const name = String(req.body.name || '').trim()
    const description = String(req.body.description || '').trim()
    const slug = slugify(req.body.slug || name)
    const permissions = sanitizePermissions(req.body.permissions || [])

    if (!name || !slug) {
      return res
        .status(400)
        .json({ success: false, message: 'Role name is required' })
    }

    const exists = await Role.findOne({ slug })
    if (exists) {
      return res.status(409).json({
        success: false,
        message: 'A role with this slug already exists',
      })
    }

    const role = await Role.create({
      name,
      slug,
      description,
      permissions,
      isSystem: false,
      isActive: req.body.isActive !== false,
    })

    invalidatePermissionCache()

    res.status(201).json({
      success: true,
      message: 'Access role created.',
      data: {
        ...role.toObject(),
        id: role._id,
        permissionCount: role.permissions.length,
        staffCount: 0,
      },
    })
  } catch (err) {
    next(err)
  }
}

export async function updateRole(req, res, next) {
  try {
    const role = await Role.findById(req.params.id)
    if (!role) {
      return res.status(404).json({ success: false, message: 'Role not found' })
    }

    if (req.body.name != null) role.name = String(req.body.name).trim()
    if (req.body.description != null) {
      role.description = String(req.body.description).trim()
    }
    if (req.body.permissions != null) {
      // Administrator always keeps full access — prevents lockout.
      if (role.slug === 'admin') {
        role.permissions = [...ALL_PERMISSIONS]
      } else {
        role.permissions = sanitizePermissions(req.body.permissions)
      }
    }
    if (req.body.isActive != null) {
      if (role.slug === 'admin' && req.body.isActive === false) {
        return res.status(400).json({
          success: false,
          message: 'The Administrator role cannot be deactivated',
        })
      }
      role.isActive = Boolean(req.body.isActive)
    }

    if (!role.isSystem && req.body.slug != null) {
      const nextSlug = slugify(req.body.slug)
      if (nextSlug && nextSlug !== role.slug) {
        const clash = await Role.findOne({
          slug: nextSlug,
          _id: { $ne: role._id },
        })
        if (clash) {
          return res
            .status(409)
            .json({ success: false, message: 'Slug already in use' })
        }
        const previous = role.slug
        role.slug = nextSlug
        await User.updateMany({ role: previous }, { $set: { role: nextSlug } })
      }
    }

    await role.save()
    invalidatePermissionCache()
    const staffCount = await User.countDocuments({ roleId: role._id })
    res.json({
      success: true,
      message: 'Role updated.',
      data: {
        ...role.toObject(),
        id: role._id,
        permissionCount: role.permissions.length,
        staffCount,
      },
    })
  } catch (err) {
    next(err)
  }
}

export async function deleteRole(req, res, next) {
  try {
    const role = await Role.findById(req.params.id)
    if (!role) {
      return res.status(404).json({ success: false, message: 'Role not found' })
    }
    if (role.slug === 'admin') {
      return res.status(400).json({
        success: false,
        message: 'The Administrator role cannot be deleted',
      })
    }

    const inUse = await User.countDocuments({ roleId: role._id })
    if (inUse > 0) {
      return res.status(400).json({
        success: false,
        message: 'Reassign staff before deleting this role',
      })
    }

    await role.deleteOne()
    invalidatePermissionCache()
    res.json({ success: true, message: 'Role deleted.' })
  } catch (err) {
    next(err)
  }
}
