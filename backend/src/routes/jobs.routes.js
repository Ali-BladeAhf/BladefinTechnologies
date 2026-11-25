import { Router } from 'express'
import {
  createJob,
  deleteJob,
  getJob,
  listJobs,
  updateJob,
} from '../controllers/jobs.controller.js'
import { authorize, protect } from '../middleware/auth.js'

const router = Router()

router.get('/', listJobs)
router.get('/:id', getJob)
router.post('/', protect, authorize('admin', 'editor'), createJob)
router.put('/:id', protect, authorize('admin', 'editor'), updateJob)
router.delete('/:id', protect, authorize('admin'), deleteJob)

export default router
