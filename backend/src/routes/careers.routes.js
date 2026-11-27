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

const router = Router()
const canManage = [protectCms, requirePermission('careers.write')]

router.get('/', getCareersPage)
router.get('/meta', getCareersMeta)
router.put('/meta', ...canManage, upsertCareersMeta)
router.put('/', ...canManage, upsertCareersPage)

router.get('/:sectionId', getCareersSection)
router.put('/:sectionId', ...canManage, upsertCareersSection)
router.patch('/:sectionId', ...canManage, upsertCareersSection)
router.delete('/:sectionId', ...canManage, deleteCareersSection)

export default router
