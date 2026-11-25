import { Router } from 'express'
import {
  deleteContent,
  deleteContentSection,
  getContentByKey,
  listContent,
  upsertContent,
  upsertContentSection,
} from '../controllers/content.controller.js'
import { authorize, optionalCmsAuth, protectCms } from '../middleware/auth.js'

const router = Router()

router.get('/', optionalCmsAuth, listContent)
router.get('/:key', optionalCmsAuth, getContentByKey)
router.put('/:key', protectCms, authorize('admin', 'editor'), upsertContent)
router.post('/', protectCms, authorize('admin', 'editor'), upsertContent)
router.patch(
  '/:key/sections/:sectionId',
  protectCms,
  authorize('admin', 'editor'),
  upsertContentSection
)
router.delete(
  '/:key/sections/:sectionId',
  protectCms,
  authorize('admin', 'editor'),
  deleteContentSection
)
router.delete('/:key', protectCms, authorize('admin'), deleteContent)

export default router
