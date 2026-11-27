import { Router } from 'express'
import {
  createRole,
  deleteRole,
  getRole,
  listPermissions,
  listRoles,
  updateRole,
} from '../controllers/roles.controller.js'
import { protect, requirePermission } from '../middleware/auth.js'

const router = Router()

router.use(protect)

router.get(
  '/permissions',
  requirePermission('roles.read', 'roles.write', 'roles.execute'),
  listPermissions,
)
router.get(
  '/',
  requirePermission('roles.read', 'roles.write', 'users.read', 'users.write'),
  listRoles,
)
router.get(
  '/:id',
  requirePermission('roles.read', 'roles.write', 'roles.execute'),
  getRole,
)
router.post('/', requirePermission('roles.write', 'roles.execute'), createRole)
router.put(
  '/:id',
  requirePermission('roles.write', 'roles.execute'),
  updateRole,
)
router.delete('/:id', requirePermission('roles.execute'), deleteRole)

export default router
