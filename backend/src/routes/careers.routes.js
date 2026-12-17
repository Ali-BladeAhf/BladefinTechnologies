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
import { protectCms, requirePermission } from '../middleware/auth.js'
import { publicCache } from '../middleware/publicCache.js'

const router = Router()
const canManage = [protectCms, requirePermission('careers.write')]

router.get('/', publicCache(45), getCareersPage)
router.get('/meta', publicCache(45), getCareersMeta)
router.put('/meta', ...canManage, upsertCareersMeta)
router.put('/', ...canManage, upsertCareersPage)

router.get('/:sectionId', getCareersSection)
router.put('/:sectionId', ...canManage, upsertCareersSection)
router.patch('/:sectionId', ...canManage, upsertCareersSection)
router.delete('/:sectionId', ...canManage, deleteCareersSection)

export default router
