import { Router } from 'express'
import {
  createApplication,
  listApplications,
} from '../controllers/applications.controller.js'
import { authorize, protect } from '../middleware/auth.js'
import { applicationUpload } from '../middleware/applicationUpload.js'

const router = Router()

router.post('/', applicationUpload.single('cv'), createApplication)
router.get('/', protect, authorize('admin', 'editor'), listApplications)

export default router
