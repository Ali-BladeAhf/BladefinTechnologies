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
import { protectCms, requirePermission } from '../middleware/auth.js'
import { publicCache } from '../middleware/publicCache.js'

const router = Router()
const canManage = [protectCms, requirePermission('contact.write')]

router.get('/', publicCache(45), getContactPage)
router.get('/meta', publicCache(45), getContactMeta)
router.put('/meta', ...canManage, upsertContactMeta)
router.put('/', ...canManage, upsertContactPage)

router.get('/:sectionId', getContactSection)
router.put('/:sectionId', ...canManage, upsertContactSection)
router.patch('/:sectionId', ...canManage, upsertContactSection)
router.delete('/:sectionId', ...canManage, deleteContactSection)

export default router
