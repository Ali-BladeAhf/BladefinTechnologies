import { Router } from 'express'
import { login, me, register } from '../controllers/auth.controller.js'
import { authorize, protect } from '../middleware/auth.js'

const router = Router()

router.post('/login', login)
router.post('/register', protect, authorize('admin'), register)
router.get('/me', protect, me)

export default router
