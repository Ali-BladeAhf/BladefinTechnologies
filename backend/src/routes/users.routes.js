import { Router } from 'express'
import {
  createUser,
  deleteUser,
  getUser,
  listUsers,
  updateUser,
} from '../controllers/users.controller.js'
import { protect, requirePermission } from '../middleware/auth.js'

const router = Router()

router.use(protect)

router.get('/', requirePermission('users.read', 'users.write'), listUsers)
router.get('/:id', requirePermission('users.read', 'users.write'), getUser)
router.post('/', requirePermission('users.write', 'users.execute'), createUser)
router.put(
  '/:id',
  requirePermission('users.write', 'users.execute'),
  updateUser,
)
router.delete('/:id', requirePermission('users.execute'), deleteUser)

export default router
