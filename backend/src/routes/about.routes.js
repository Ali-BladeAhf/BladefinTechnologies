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
import { protectCms, requirePermission } from '../middleware/auth.js'
import { publicCache } from '../middleware/publicCache.js'

const router = Router()
const canManage = [protectCms, requirePermission('about.write')]

router.get('/', publicCache(45), getAboutPage)
router.get('/meta', publicCache(45), getAboutMeta)
router.put('/meta', ...canManage, upsertAboutMeta)
router.put('/', ...canManage, upsertAboutPage)

router.get('/:sectionId', getAboutSection)
router.put('/:sectionId', ...canManage, upsertAboutSection)
router.patch('/:sectionId', ...canManage, upsertAboutSection)
router.delete('/:sectionId', ...canManage, deleteAboutSection)

export default router
