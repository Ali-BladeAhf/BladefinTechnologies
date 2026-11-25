import { Router } from 'express'
import {
  deleteCareersSection,
  getCareersMeta,
  getCareersPage,
  getCareersSection,
  upsertCareersMeta,
  upsertCareersPage,
  upsertCareersSection,
} from '../controllers/careers.controller.js'
import { authorize, protectCms } from '../middleware/auth.js'

const router = Router()

router.get('/', getCareersPage)
router.get('/meta', getCareersMeta)
router.put('/meta', protectCms, authorize('admin', 'editor'), upsertCareersMeta)
router.put('/', protectCms, authorize('admin', 'editor'), upsertCareersPage)

router.get('/:sectionId', getCareersSection)
router.put(
  '/:sectionId',
  protectCms,
  authorize('admin', 'editor'),
  upsertCareersSection
)
router.patch(
  '/:sectionId',
  protectCms,
  authorize('admin', 'editor'),
  upsertCareersSection
)
router.delete(
  '/:sectionId',
  protectCms,
  authorize('admin', 'editor'),
  deleteCareersSection
)

export default router
