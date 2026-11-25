import { Router } from 'express'
import {
  createService,
  deleteService,
  getServiceBySlug,
  listServices,
  updateService,
} from '../controllers/services.controller.js'
import { authorize, protectCms } from '../middleware/auth.js'

const router = Router()

router.get('/', listServices)
router.get('/:slug', getServiceBySlug)
router.post('/', protectCms, authorize('admin', 'editor'), createService)
router.put('/:id', protectCms, authorize('admin', 'editor'), updateService)
router.delete('/:id', protectCms, authorize('admin', 'editor'), deleteService)

export default router
