import { Router } from 'express'
import {
  deleteAboutSection,
  getAboutMeta,
  getAboutPage,
  getAboutSection,
  upsertAboutMeta,
  upsertAboutPage,
  upsertAboutSection,
} from '../controllers/about.controller.js'
import { authorize, protectCms } from '../middleware/auth.js'

const router = Router()

router.get('/', getAboutPage)
router.get('/meta', getAboutMeta)
router.put('/meta', protectCms, authorize('admin', 'editor'), upsertAboutMeta)
router.put('/', protectCms, authorize('admin', 'editor'), upsertAboutPage)

router.get('/:sectionId', getAboutSection)
router.put('/:sectionId', protectCms, authorize('admin', 'editor'), upsertAboutSection)
router.patch('/:sectionId', protectCms, authorize('admin', 'editor'), upsertAboutSection)
router.delete('/:sectionId', protectCms, authorize('admin', 'editor'), deleteAboutSection)

export default router
