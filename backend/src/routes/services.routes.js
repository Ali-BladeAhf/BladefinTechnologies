import { Router } from 'express'
import {
  createService,
  deleteService,
  getServiceBySlug,
  listServices,
  updateService,
} from '../controllers/services.controller.js'
import {
  optionalCmsAuth,
  protectCms,
  requirePermission,
} from '../middleware/auth.js'
import { publicCache } from '../middleware/publicCache.js'

const router = Router()
const canManage = [protectCms, requirePermission('services.write')]

router.get('/', publicCache(60), optionalCmsAuth, listServices)
router.get('/:slug', publicCache(60), getServiceBySlug)
router.post('/', ...canManage, createService)
router.put('/:id', ...canManage, updateService)
router.delete('/:id', ...canManage, deleteService)

export default router
