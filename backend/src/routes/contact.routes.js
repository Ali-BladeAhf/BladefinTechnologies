import { Router } from 'express'
import {
  deleteContactSection,
  getContactMeta,
  getContactPage,
  getContactSection,
  upsertContactMeta,
  upsertContactPage,
  upsertContactSection,
} from '../controllers/contact.controller.js'
import { authorize, protectCms } from '../middleware/auth.js'

const router = Router()

router.get('/', getContactPage)
router.get('/meta', getContactMeta)
router.put('/meta', protectCms, authorize('admin', 'editor'), upsertContactMeta)
router.put('/', protectCms, authorize('admin', 'editor'), upsertContactPage)

router.get('/:sectionId', getContactSection)
router.put(
  '/:sectionId',
  protectCms,
  authorize('admin', 'editor'),
  upsertContactSection
)
router.patch(
  '/:sectionId',
  protectCms,
  authorize('admin', 'editor'),
  upsertContactSection
)
router.delete(
  '/:sectionId',
  protectCms,
  authorize('admin', 'editor'),
  deleteContactSection
)

export default router
