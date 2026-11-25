import { Router } from 'express'
import {
  deleteWorkSection,
  getWorkMeta,
  getWorkPage,
  getWorkSection,
  upsertWorkMeta,
  upsertWorkPage,
  upsertWorkSection,
} from '../controllers/work.controller.js'
import { authorize, protectCms } from '../middleware/auth.js'

const router = Router()

router.get('/', getWorkPage)
router.get('/meta', getWorkMeta)
router.put('/meta', protectCms, authorize('admin', 'editor'), upsertWorkMeta)
router.put('/', protectCms, authorize('admin', 'editor'), upsertWorkPage)

router.get('/:sectionId', getWorkSection)
router.put(
  '/:sectionId',
  protectCms,
  authorize('admin', 'editor'),
  upsertWorkSection
)
router.patch(
  '/:sectionId',
  protectCms,
  authorize('admin', 'editor'),
  upsertWorkSection
)
router.delete(
  '/:sectionId',
  protectCms,
  authorize('admin', 'editor'),
  deleteWorkSection
)

export default router
