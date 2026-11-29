/**
 * Seed Administrator RBAC role + bootstrap admin (SMTP credentials).
 *
 * Usage: npm run seed:rbac
 * Also runs automatically on API boot via ensureRbacSeed() (Railway-safe).
 *
 * SMTP admin: SMTP_USER / SMTP_PASS (optional on boot — skipped if missing).
 */
import mongoose from 'mongoose'
import env from '../config/env.js'
import Role from '../models/Role.js'
import User from '../models/User.js'
import {
  ADMIN_ONLY_MODULES,
  ALL_PERMISSIONS,
  OBSOLETE_ROLE_REMAP,
  PERMISSION_KEYS,
  sanitizePermissions,
} from '../rbac/permissions.js'

const PERMISSION_KEY_SET = new Set(PERMISSION_KEYS)

const SYSTEM_ROLE_SEEDS = [
  {
    name: 'Administrator',
    slug: 'admin',
    description: 'Full CMS access including staff and roles',
    permissions: ALL_PERMISSIONS,
    isSystem: true,
  },
]

const CANONICAL_SLUGS = new Set(SYSTEM_ROLE_SEEDS.map((seed) => seed.slug))

/** Former demo / quick-fill staff emails — removed on ensure. */
const DEMO_STAFF_EMAILS = [
  'admin@bladefin.demo',
  'editor@bladefin.demo',
  'viewer@bladefin.demo',
  'hr@bladefin.demo',
  'media@bladefin.demo',
  'inbox@bladefin.demo',
  'manager@bladefin.demo',
  'maintenance@bladefin.demo',
  'finance@bladefin.demo',
  'lettings@bladefin.demo',
  'warehouse@bladefin.demo',
]

async function upsertRole(seed) {
  const permissions =
    seed.slug === 'admin'
      ? [...ALL_PERMISSIONS]
      : sanitizePermissions(seed.permissions || [])
  const role = await Role.findOneAndUpdate(
    { slug: seed.slug },
    {
      $set: {
        name: seed.name,
        description: seed.description || '',
        permissions,
        isSystem: Boolean(seed.isSystem),
        isActive: true,
      },
    },
    {
      upsert: true,
      returnDocument: 'after',
      setDefaultsOnInsert: true,
      runValidators: true,
    },
  )
  console.log(
    `  role ready: ${role.slug} (${role.permissions.length} permissions)`,
  )
  return role
}

async function upsertRoles() {
  const bySlug = {}
  for (const seed of SYSTEM_ROLE_SEEDS) {
    bySlug[seed.slug] = await upsertRole(seed)
  }
  return bySlug
}

/**
 * Reassign staff off obsolete roles, sanitize invalid keys, deactivate leftovers.
 */
async function cleanupObsoleteRoles(rolesBySlug) {
  const allRoles = await Role.find({})
  for (const role of allRoles) {
    const remapSlug = OBSOLETE_ROLE_REMAP[role.slug]
    if (remapSlug && rolesBySlug[remapSlug]) {
      const target = rolesBySlug[remapSlug]
      const moved = await User.updateMany(
        { roleId: role._id },
        { $set: { roleId: target._id, role: target.slug } },
      )
      if (moved.modifiedCount) {
        console.log(
          `  remapped ${moved.modifiedCount} staff: ${role.slug} → ${target.slug}`,
        )
      }
      if (!CANONICAL_SLUGS.has(role.slug)) {
        role.isActive = false
        role.permissions = sanitizePermissions(role.permissions || []).filter(
          (key) => PERMISSION_KEY_SET.has(key),
        )
        await role.save()
        console.log(`  deactivated obsolete role: ${role.slug}`)
      }
      continue
    }

    const cleaned = sanitizePermissions(role.permissions || []).filter((key) =>
      PERMISSION_KEY_SET.has(key),
    )
    const scoped =
      role.slug === 'admin'
        ? cleaned
        : cleaned.filter(
            (key) =>
              !ADMIN_ONLY_MODULES.some(
                (module) =>
                  key === module || String(key).startsWith(`${module}.`),
              ),
          )

    // Non-canonical leftovers (not admin) → deactivate / delete
    if (!CANONICAL_SLUGS.has(role.slug)) {
      const staffCount = await User.countDocuments({ roleId: role._id })
      if (staffCount === 0) {
        await role.deleteOne()
        console.log(`  deleted unused obsolete role: ${role.slug}`)
      } else {
        role.isActive = false
        role.permissions = scoped
        await role.save()
        console.log(`  deactivated leftover role: ${role.slug}`)
      }
      continue
    }

    if (
      scoped.length !== (role.permissions || []).length ||
      scoped.some((key, index) => key !== role.permissions[index])
    ) {
      role.permissions = scoped
      await role.save()
      console.log(`  sanitized permissions: ${role.slug}`)
    }
  }
}

async function removeDemoStaff() {
  const result = await User.deleteMany({ email: { $in: DEMO_STAFF_EMAILS } })
  if (result.deletedCount) {
    console.log(`  removed ${result.deletedCount} demo staff`)
  }
}

/**
 * Roles that already had leads.* before Mailbox was split out keep parity.
 */
async function grantMailboxFromLeads() {
  const roles = await Role.find({
    permissions: { $elemMatch: { $regex: /^leads\./ } },
  })
  for (const role of roles) {
    if (role.slug === 'admin') continue
    const next = new Set(sanitizePermissions(role.permissions || []))
    let changed = false
    for (const action of ['read', 'write', 'execute']) {
      if (next.has(`leads.${action}`) && !next.has(`mailbox.${action}`)) {
        next.add(`mailbox.${action}`)
        changed = true
      }
    }
    if (!changed) continue
    role.permissions = [...next]
    await role.save()
    console.log(`  granted mailbox.* from leads.* on role: ${role.slug}`)
  }
}

function resolveAdminCredentials() {
  const email = String(
    process.env.CMS_ADMIN_EMAIL || env.smtp.user || '',
  )
    .trim()
    .toLowerCase()
  const password = String(
    process.env.CMS_ADMIN_PASSWORD || env.smtp.pass || '',
  )
  return { email, password }
}

async function upsertAdmin(rolesBySlug, { required = true } = {}) {
  const { email, password } = resolveAdminCredentials()

  if (!email || !password) {
    if (required) {
      throw new Error(
        'Set CMS_ADMIN_EMAIL/CMS_ADMIN_PASSWORD or SMTP_USER/SMTP_PASS to seed the admin account.',
      )
    }
    console.warn(
      '  admin skipped (set CMS_ADMIN_EMAIL/CMS_ADMIN_PASSWORD or SMTP_USER/SMTP_PASS)',
    )
    return null
  }

  if (password.length < 8) {
    if (required) {
      throw new Error(
        'Admin password must be at least 8 characters (User password rule).',
      )
    }
    console.warn('  admin skipped (password shorter than 8 characters)')
    return null
  }

  if (!rolesBySlug.admin) {
    throw new Error('Administrator role missing — cannot seed admin user.')
  }

  const adminRole = rolesBySlug.admin
  let user = await User.findOne({ email }).select('+password')

  if (!user) {
    user = await User.create({
      name: 'CMS Admin',
      email,
      password,
      role: 'admin',
      roleId: adminRole._id,
      isActive: true,
    })
    console.log(`  admin created: ${email}`)
  } else {
    user.name = user.name || 'CMS Admin'
    user.role = 'admin'
    user.roleId = adminRole._id
    user.isActive = true
    user.password = password
    await user.save()
    console.log(`  admin updated: ${email}`)
  }

  return user
}

/**
 * Idempotent RBAC ensure — safe to call on every API boot (Railway / local).
 * Does not connect or disconnect mongoose; caller must already be connected.
 */
export async function ensureRbacSeed() {
  console.log('Ensuring RBAC admin role…')
  const rolesBySlug = await upsertRoles()
  await removeDemoStaff()
  await cleanupObsoleteRoles(rolesBySlug)
  await grantMailboxFromLeads()
  const admin = await upsertAdmin(rolesBySlug, { required: false })
  if (!admin) {
    const existingAdmins = await User.countDocuments({
      role: 'admin',
      isActive: true,
    })
    if (!existingAdmins) {
      console.error(
        '  WARNING: no active CMS admin user — login will fail until SMTP_USER/SMTP_PASS (or CMS_ADMIN_*) are set on this host',
      )
    }
  }
  console.log('RBAC ensure complete')
  return rolesBySlug
}

async function main() {
  console.log('Seeding RBAC…')
  await mongoose.connect(env.mongoUri)
  console.log(`Connected: ${mongoose.connection.name}`)

  const rolesBySlug = await upsertRoles()
  await removeDemoStaff()
  await cleanupObsoleteRoles(rolesBySlug)
  await grantMailboxFromLeads()
  await upsertAdmin(rolesBySlug, { required: true })

  console.log('RBAC seed complete.')
  console.log('  roles:')
  for (const seed of SYSTEM_ROLE_SEEDS) {
    const role = rolesBySlug[seed.slug]
    const mods = [
      ...new Set((role?.permissions || []).map((key) => key.split('.')[0])),
    ].sort()
    console.log(`    - ${seed.name}: ${mods.join(', ')}`)
  }
  await mongoose.disconnect()
}

const isDirectRun =
  process.argv[1] &&
  (process.argv[1].endsWith('seedRbac.js') ||
    process.argv[1].includes(`${'seedRbac'}`))

if (isDirectRun) {
  main().catch(async (err) => {
    console.error('RBAC seed failed:', err.message)
    try {
      await mongoose.disconnect()
    } catch {
      // ignore
    }
    process.exit(1)
  })
}
