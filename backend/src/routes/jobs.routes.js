import { Router } from 'express'
import {
  createJob,
  deleteJob,
  getJob,
  listJobs,
  updateJob,
} from '../controllers/jobs.controller.js'
import { authorize, protectCms } from '../middleware/auth.js'

const router = Router()

router.get('/', listJobs)
router.get('/:id', getJob)
router.post('/', protectCms, authorize('admin', 'editor'), createJob)
router.put('/:id', protectCms, authorize('admin', 'editor'), updateJob)
router.delete('/:id', protectCms, authorize('admin', 'editor'), deleteJob)

export default router
