import { Router } from 'express'
import {
  createService,
  deleteService,
  getServiceBySlug,
  listServices,
  updateService,
} from '../controllers/services.controller.js'
import { authorize, protect } from '../middleware/auth.js'

const router = Router()

router.get('/', listServices)
router.get('/:slug', getServiceBySlug)
router.post('/', protect, authorize('admin', 'editor'), createService)
router.put('/:id', protect, authorize('admin', 'editor'), updateService)
router.delete('/:id', protect, authorize('admin'), deleteService)

export default router
