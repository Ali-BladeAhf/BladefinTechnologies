import { Router } from 'express'
import {
  deleteContent,
  deleteContentSection,
  getContentByKey,
  listContent,
  upsertContent,
  upsertContentSection,
} from '../controllers/content.controller.js'
import { optionalCmsAuth, protectCms, requirePermission } from '../middleware/auth.js'

const router = Router()
const canManage = [protectCms, requirePermission('legal.write')]
const canDelete = [protectCms, requirePermission('legal.execute')]

router.get('/', optionalCmsAuth, listContent)
router.get('/:key', optionalCmsAuth, getContentByKey)
router.put('/:key', ...canManage, upsertContent)
router.post('/', ...canManage, upsertContent)
router.patch('/:key/sections/:sectionId', ...canManage, upsertContentSection)
router.delete('/:key/sections/:sectionId', ...canManage, deleteContentSection)
router.delete('/:key', ...canDelete, deleteContent)

export default router
