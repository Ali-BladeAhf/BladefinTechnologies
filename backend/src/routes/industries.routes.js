import { Router } from 'express'
import {
  deleteIndustriesSection,
  getIndustriesMeta,
  getIndustriesPage,
  getIndustriesSection,
  upsertIndustriesMeta,
  upsertIndustriesPage,
  upsertIndustriesSection,
} from '../controllers/industries.controller.js'
import { authorize, protectCms } from '../middleware/auth.js'

const router = Router()

router.get('/', getIndustriesPage)
router.get('/meta', getIndustriesMeta)
router.put('/meta', protectCms, authorize('admin', 'editor'), upsertIndustriesMeta)
router.put('/', protectCms, authorize('admin', 'editor'), upsertIndustriesPage)

router.get('/:sectionId', getIndustriesSection)
router.put(
  '/:sectionId',
  protectCms,
  authorize('admin', 'editor'),
  upsertIndustriesSection
)
router.patch(
  '/:sectionId',
  protectCms,
  authorize('admin', 'editor'),
  upsertIndustriesSection
)
router.delete(
  '/:sectionId',
  protectCms,
  authorize('admin', 'editor'),
  deleteIndustriesSection
)

export default router
