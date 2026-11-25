import { Router } from 'express'
import {
  deleteHomeSection,
  getHomeMeta,
  getHomePage,
  getHomeSection,
  upsertHomeMeta,
  upsertHomePage,
  upsertHomeSection,
} from '../controllers/home.controller.js'
import { authorize, protectCms } from '../middleware/auth.js'

const router = Router()

router.get('/', getHomePage)
router.get('/meta', getHomeMeta)
router.put('/meta', protectCms, authorize('admin', 'editor'), upsertHomeMeta)
router.put('/', protectCms, authorize('admin', 'editor'), upsertHomePage)

router.get('/:sectionId', getHomeSection)
router.put('/:sectionId', protectCms, authorize('admin', 'editor'), upsertHomeSection)
router.patch('/:sectionId', protectCms, authorize('admin', 'editor'), upsertHomeSection)
router.delete('/:sectionId', protectCms, authorize('admin', 'editor'), deleteHomeSection)

export default router
