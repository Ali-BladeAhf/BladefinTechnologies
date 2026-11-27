import { Router } from 'express'
import {
  createService,
  deleteService,
  getServiceBySlug,
  listServices,
  updateService,
} from '../controllers/services.controller.js'
import { protectCms, requirePermission } from '../middleware/auth.js'

const router = Router()
const canManage = [protectCms, requirePermission('services.write')]

router.get('/', listServices)
router.get('/:slug', getServiceBySlug)
router.post('/', ...canManage, createService)
router.put('/:id', ...canManage, updateService)
router.delete('/:id', ...canManage, deleteService)

export default router
