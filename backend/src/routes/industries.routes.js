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
import { protectCms, requirePermission } from '../middleware/auth.js'
import { publicCache } from '../middleware/publicCache.js'

const router = Router()
const canManage = [protectCms, requirePermission('industries.write')]

router.get('/', publicCache(45), getIndustriesPage)
router.get('/meta', publicCache(45), getIndustriesMeta)
router.put('/meta', ...canManage, upsertIndustriesMeta)
router.put('/', ...canManage, upsertIndustriesPage)

router.get('/:sectionId', getIndustriesSection)
router.put('/:sectionId', ...canManage, upsertIndustriesSection)
router.patch('/:sectionId', ...canManage, upsertIndustriesSection)
router.delete('/:sectionId', ...canManage, deleteIndustriesSection)

export default router
