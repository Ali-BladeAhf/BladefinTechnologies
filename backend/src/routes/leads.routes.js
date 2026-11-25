import { Router } from 'express'
import {
  createLead,
  listLeads,
  updateLead,
} from '../controllers/leads.controller.js'
import { authorize, protect } from '../middleware/auth.js'

const router = Router()

router.post('/', createLead)
router.get('/', protect, authorize('admin', 'editor'), listLeads)
router.put('/:id', protect, authorize('admin', 'editor'), updateLead)

export default router
