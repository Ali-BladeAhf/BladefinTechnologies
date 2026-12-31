import { Router } from 'express'
import {
  createApplication,
  listApplications,
} from '../controllers/applications.controller.js'
import { protect, requirePermission } from '../middleware/auth.js'
import { uploadApplicationCv } from '../middleware/applicationUpload.js'
import { formLimiter } from '../middleware/rateLimit.js'

const router = Router()

router.post('/', formLimiter, uploadApplicationCv, createApplication)
router.get(
  '/',
  protect,
  requirePermission('applications.read'),
  listApplications,
)

export default router
