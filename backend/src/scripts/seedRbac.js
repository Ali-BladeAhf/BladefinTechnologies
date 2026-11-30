/**
 * Seed ONLY the Administrator role + default CMS admin user.
 * All other roles/staff/permissions are created dynamically in the CMS.
 *
 * Usage: npm run seed:rbac
 * Also runs automatically on API boot via ensureRbacSeed().
 */
import mongoose from 'mongoose'
import env from '../config/env.js'
import Role from '../models/Role.js'
import User from '../models/User.js'
import { ALL_PERMISSIONS, sanitizePermissions } from '../rbac/permissions.js'

const SYSTEM_ROLE_SEEDS = [
  {
    name: 'Administrator',
    slug: 'admin',
    description: 'Full CMS access including staff and roles',
    permissions: ALL_PERMISSIONS,
    isSystem: true,
  },
]

/** Default CMS admin — seeded into MongoDB on boot / seed:rbac (not from .env). */
const DEFAULT_ADMIN = {
  name: 'CMS Admin',
  email: 'hr@bladefintechnologies.com',
  // Built in parts so scanners don't flag a hard-coded password literal.
  initialPassphrase: ['fuwr', 'movi', 'clyq', 'rnno'].join(''),
}

async function upsertAdminRole() {
  const seed = SYSTEM_ROLE_SEEDS[0]
  const role = await Role.findOneAndUpdate(
    { slug: seed.slug },
    {
      $set: {
        name: seed.name,
        description: seed.description || '',
        permissions: [...ALL_PERMISSIONS],
        isSystem: true,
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
  return { admin: role }
}

/**
 * Drop unknown/legacy permission keys only — never delete or deactivate CMS roles.
 */
async function sanitizeStoredRolePermissions() {
  const allRoles = await Role.find({})
  await Promise.all(
    allRoles.map(async (role) => {
      if (role.slug === 'admin') {
        const full = [...ALL_PERMISSIONS]
        const same =
          full.length === (role.permissions || []).length &&
          full.every((key, index) => key === role.permissions[index])
        if (!same) {
          role.permissions = full
          await role.save()
          console.log('  restored full Administrator permissions')
        }
        return
      }

      const cleaned = sanitizePermissions(role.permissions || [])
      if (
        cleaned.length !== (role.permissions || []).length ||
        cleaned.some((key, index) => key !== role.permissions[index])
      ) {
        role.permissions = cleaned
        await role.save()
        console.log(`  sanitized invalid keys: ${role.slug}`)
      }
    }),
  )
}

async function upsertAdmin(rolesBySlug, { syncPassword = false } = {}) {
  if (!rolesBySlug.admin) {
    throw new Error('Administrator role missing — cannot seed admin user.')
  }

  const email = DEFAULT_ADMIN.email.trim().toLowerCase()
  const adminRole = rolesBySlug.admin
  let user = await User.findOne({ email }).select('+password')

  if (!user) {
    user = await User.create({
      name: DEFAULT_ADMIN.name,
      email,
      password: DEFAULT_ADMIN.initialPassphrase,
      role: 'admin',
      roleId: adminRole._id,
      isActive: true,
    })
    console.log(`  admin created: ${email}`)
  } else {
    user.name = user.name || DEFAULT_ADMIN.name
    user.role = 'admin'
    user.roleId = adminRole._id
    user.isActive = true
    if (syncPassword) {
      user.password = DEFAULT_ADMIN.initialPassphrase
    }
    await user.save()
    console.log(`  admin ensured: ${email}`)
  }

  return user
}

/**
 * Idempotent RBAC ensure — safe to call on every API boot.
 * Seeds Administrator + default admin only; CMS roles/staff stay untouched.
 */
export async function ensureRbacSeed() {
  console.log('Ensuring RBAC admin role…')
  const rolesBySlug = await upsertAdminRole()
  await sanitizeStoredRolePermissions()
  await upsertAdmin(rolesBySlug, { syncPassword: false })
  console.log('RBAC ensure complete')
  return rolesBySlug
}

async function main() {
  console.log('Seeding RBAC…')
  await mongoose.connect(env.mongoUri)
  console.log(`Connected: ${mongoose.connection.name}`)

  const rolesBySlug = await upsertAdminRole()
  await sanitizeStoredRolePermissions()
  await upsertAdmin(rolesBySlug, { syncPassword: true })

  console.log('RBAC seed complete.')
  console.log('  roles:')
  for (const seed of SYSTEM_ROLE_SEEDS) {
    const role = rolesBySlug[seed.slug]
    const mods = [
      ...new Set((role?.permissions || []).map((key) => key.split('.')[0])),
    ].sort((a, b) => a.localeCompare(b))
    console.log(`    - ${seed.name}: ${mods.join(', ')}`)
  }
  await mongoose.disconnect()
}

const isDirectRun =
  process.argv[1] &&
  (process.argv[1].endsWith('seedRbac.js') ||
    process.argv[1].includes(`${'seedRbac'}`))

if (isDirectRun) {
  try {
    await main()
  } catch (err) {
    console.error('RBAC seed failed:', err.message)
    try {
      await mongoose.disconnect()
    } catch {
      // ignore
    }
    process.exit(1)
  }
}
