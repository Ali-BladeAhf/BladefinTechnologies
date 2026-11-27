/**
 * Seed dynamic RBAC roles + bootstrap admin + demo quick-fill staff.
 *
 * Usage: npm run seed:rbac
 * Also runs automatically on API boot via ensureRbacSeed() (Railway-safe).
 *
 * SMTP admin: SMTP_USER / SMTP_PASS (optional on boot — skipped if missing).
 * Demo staff: always upserted from demoAccounts.js (password DemoPass123!).
 */
import mongoose from 'mongoose'
import env from '../config/env.js'
import Role from '../models/Role.js'
import User from '../models/User.js'
import {
  DEMO_PASSWORD,
  DEMO_QUICK_FILL,
} from '../config/demoAccounts.js'
import {
  ADMIN_ONLY_MODULES,
  ALL_PERMISSIONS,
  DUMMY_ROLE_SEEDS,
  EDITOR_PERMISSIONS,
  OBSOLETE_ROLE_REMAP,
  PERMISSION_KEYS,
  sanitizePermissions,
  VIEWER_PERMISSIONS,
} from '../rbac/permissions.js'

const PERMISSION_KEY_SET = new Set(PERMISSION_KEYS)

/** Non-admin seeded roles never keep users.* / roles.* from the seed catalog. */
function scopedPermissions(seed) {
  const list = sanitizePermissions(seed.permissions || [])
  if (seed.slug === 'admin') return [...ALL_PERMISSIONS]
  return list.filter(
    (key) =>
      !ADMIN_ONLY_MODULES.some(
        (module) =>
          key === module || String(key).startsWith(`${module}.`),
      ),
  )
}

const SYSTEM_ROLE_SEEDS = [
  {
    name: 'Administrator',
    slug: 'admin',
    description: 'Full CMS access including staff and roles',
    permissions: ALL_PERMISSIONS,
    isSystem: true,
  },
  {
    name: 'Editor',
    slug: 'editor',
    description: 'Manage pages, catalog, legal, media, and inbox (not staff/roles/settings)',
    permissions: EDITOR_PERMISSIONS,
    isSystem: true,
  },
  {
    name: 'Viewer',
    slug: 'viewer',
    description: 'Read-only browse of pages, catalog, legal, and media',
    permissions: VIEWER_PERMISSIONS,
    isSystem: true,
  },
]

const CANONICAL_SLUGS = new Set([
  ...SYSTEM_ROLE_SEEDS.map((seed) => seed.slug),
  ...DUMMY_ROLE_SEEDS.map((seed) => seed.slug),
])

const LEGACY_DEMO_EMAILS = [
  'manager@bladefin.demo',
  'maintenance@bladefin.demo',
  'finance@bladefin.demo',
  'lettings@bladefin.demo',
  'warehouse@bladefin.demo',
]

async function upsertRole(seed) {
  const permissions = scopedPermissions(seed)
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
  for (const seed of DUMMY_ROLE_SEEDS) {
    if (bySlug[seed.slug]) continue
    bySlug[seed.slug] = await upsertRole({ ...seed, isSystem: false })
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

    // Drop unknown permission keys (legacy typos like "catalog", "pages")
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

    // Non-canonical leftovers (not in current seed) → deactivate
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

async function removeLegacyDemoStaff() {
  const demoEmails = new Set(DEMO_QUICK_FILL.map((item) => item.email))
  const legacy = LEGACY_DEMO_EMAILS.filter((email) => !demoEmails.has(email))
  if (!legacy.length) return
  const result = await User.deleteMany({ email: { $in: legacy } })
  if (result.deletedCount) {
    console.log(`  removed ${result.deletedCount} legacy demo staff`)
  }
}

async function upsertAdmin(rolesBySlug, { required = true } = {}) {
  const email = String(env.smtp.user || '')
    .trim()
    .toLowerCase()
  const password = String(env.smtp.pass || '')

  if (!email || !password) {
    if (required) {
      throw new Error(
        'SMTP_USER and SMTP_PASS must be set to seed the admin account.',
      )
    }
    console.log('  SMTP admin skipped (SMTP_USER / SMTP_PASS not set)')
    return null
  }

  if (password.length < 8) {
    if (required) {
      throw new Error(
        'SMTP_PASS must be at least 8 characters (User password rule).',
      )
    }
    console.log('  SMTP admin skipped (SMTP_PASS shorter than 8 characters)')
    return null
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

async function upsertDemoUser(seed, rolesBySlug) {
  const role = rolesBySlug[seed.roleSlug] || rolesBySlug.editor
  let user = await User.findOne({ email: seed.email }).select('+password')
  if (!user) {
    user = await User.create({
      name: seed.name,
      email: seed.email,
      password: DEMO_PASSWORD,
      role: role.slug,
      roleId: role._id,
      isActive: true,
    })
    console.log(`  demo user created: ${seed.email} (${seed.label})`)
  } else {
    user.name = seed.name
    user.role = role.slug
    user.roleId = role._id
    user.isActive = true
    user.password = DEMO_PASSWORD
    await user.save()
    console.log(`  demo user updated: ${seed.email} (${seed.label})`)
  }
}

async function upsertDemoStaff(rolesBySlug) {
  for (const seed of DEMO_QUICK_FILL) {
    await upsertDemoUser(seed, rolesBySlug)
  }
}

/**
 * Idempotent RBAC ensure — safe to call on every API boot (Railway / local).
 * Does not connect or disconnect mongoose; caller must already be connected.
 */
export async function ensureRbacSeed() {
  console.log('Ensuring RBAC roles + demo staff…')
  const rolesBySlug = await upsertRoles()
  await cleanupObsoleteRoles(rolesBySlug)
  await removeLegacyDemoStaff()
  await upsertAdmin(rolesBySlug, { required: false })
  await upsertDemoStaff(rolesBySlug)
  console.log(`RBAC ensure complete (demo password: ${DEMO_PASSWORD})`)
  return rolesBySlug
}

async function main() {
  console.log('Seeding RBAC…')
  await mongoose.connect(env.mongoUri)
  console.log(`Connected: ${mongoose.connection.name}`)

  const rolesBySlug = await upsertRoles()
  await cleanupObsoleteRoles(rolesBySlug)
  await removeLegacyDemoStaff()
  await upsertAdmin(rolesBySlug, { required: true })
  await upsertDemoStaff(rolesBySlug)

  console.log('RBAC seed complete.')
  console.log(`  demo staff password: ${DEMO_PASSWORD}`)
  console.log('  distinct roles:')
  for (const seed of [...SYSTEM_ROLE_SEEDS, ...DUMMY_ROLE_SEEDS]) {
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
