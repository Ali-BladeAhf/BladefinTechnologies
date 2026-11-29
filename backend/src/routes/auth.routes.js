import { Router } from 'express'
import {
  activateInvite,
  changePassword,
  demoAccounts,
  forgotPassword,
  login,
  me,
  reauth,
  refreshAccessToken,
  register,
  resendInviteOtp,
  resendResetOtp,
  resetPassword,
  verifyInviteOtp,
  verifyResetOtp,
} from '../controllers/auth.controller.js'
import { protect, requirePermission } from '../middleware/auth.js'

const router = Router()

router.get('/demo-accounts', demoAccounts)
router.post('/login', login)
router.post('/refresh-token', refreshAccessToken)
router.post('/forgot-password', forgotPassword)
router.post('/verify-reset-otp', verifyResetOtp)
router.post('/resend-reset-otp', resendResetOtp)
router.post('/reset-password', resetPassword)
router.post('/verify-invite-otp', verifyInviteOtp)
router.post('/activate-invite', activateInvite)
router.post('/resend-invite-otp', resendInviteOtp)
router.post('/change-password', protect, changePassword)
router.post('/reauth', protect, reauth)
router.post('/register', protect, requirePermission('users.write'), register)
router.get('/me', protect, me)

export default router
