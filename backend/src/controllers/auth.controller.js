import crypto from 'crypto'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import env from '../config/env.js'
import User from '../models/User.js'
import Role from '../models/Role.js'
import { getDemoQuickFillPublic } from '../config/demoAccounts.js'
import { serializeAuthUser } from '../rbac/access.js'
import { sendMail, queueSendMail, isMailConfigured } from '../services/mailer.js'
import { validatePasswordStrength } from '../utils/passwordPolicy.js'
import {
  clearAuthFailures,
  getLockoutStatus,
  recordAuthFailure,
} from '../utils/loginLockout.js'

function applyNoStore(res) {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate')
  res.setHeader('Pragma', 'no-cache')
}

function lockoutOpts() {
  return {
    maxAttempts: env.lockout.maxAttempts,
    lockMs: env.lockout.lockMs,
  }
}

function lockoutResponse(res, status) {
  res.setHeader('Retry-After', String(status.retryAfterSec))
  return res.status(429).json({
    success: false,
    message: `Too many failed attempts. Try again in ${status.retryAfterSec} seconds.`,
    retryAfter: status.retryAfterSec,
  })
}

/** Public demo quick-fill cards (labels match seeded Access Roles / Staff). */
export async function demoAccounts(_req, res) {
  res.json({
    success: true,
    data: getDemoQuickFillPublic(),
  })
}

function signAccessToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role, roleId: user.roleId || null },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn },
  )
}

function signRefreshToken(user) {
  return jwt.sign(
    { id: user._id, purpose: 'cms-refresh' },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn },
  )
}

async function buildAuthPayload(user) {
  const authUser = await serializeAuthUser(user)
  const accessToken = signAccessToken(user)
  const refreshToken = signRefreshToken(user)
  const now = Date.now()
  return {
    accessToken,
    refreshToken,
    token: accessToken, // backward compatibility
    user: authUser,
    session: {
      issuedAt: now,
      accessExpiresInMs: 15 * 60 * 1000,
      refreshExpiresInMs: 7 * 24 * 60 * 60 * 1000,
      idleTimeoutMs: env.session.idleTimeoutMs,
      absoluteTimeoutMs: env.session.absoluteTimeoutMs,
      warningMs: env.session.warningMs,
      reauthWindowMs: env.session.reauthWindowMs,
      absoluteExpiresAt: now + env.session.absoluteTimeoutMs,
    },
  }
}

async function resolveRoleAssignment({ role, roleId }) {
  const rawId = roleId != null ? String(roleId).trim() : ''
  const rawRole = role != null ? String(role).trim() : ''

  let doc = null
  if (rawId) {
    if (mongoose.isValidObjectId(rawId)) {
      doc = await Role.findById(rawId)
    }
    if (!doc) {
      doc = await Role.findOne({
        $or: [{ slug: rawId.toLowerCase() }, { name: rawId }],
      })
    }
  }
  if (!doc && rawRole) {
    const slug = rawRole.toLowerCase()
    doc = await Role.findOne({ $or: [{ slug }, { name: rawRole }] })
  }
  if (doc) {
    if (doc.isActive === false) {
      throw Object.assign(
        new Error(
          `Role “${doc.name}” is inactive. Activate it under Access Roles or pick another role.`,
        ),
        { status: 400 },
      )
    }
    return { roleId: doc._id, role: doc.slug }
  }

  throw Object.assign(
    new Error('Choose a valid access role for this staff account.'),
    { status: 400 },
  )
}

function otpEmailHtml({ title, intro, otp, linkUrl, linkLabel, expiresMinutes = 30 }) {
  return `
    <div style="font-family:system-ui,sans-serif;max-width:32rem;margin:0 auto;color:#003a3e">
      <h2 style="margin:0 0 0.75rem">${title}</h2>
      <p style="margin:0 0 1rem;line-height:1.5;color:#4a5c5e">${intro}</p>
      <p style="margin:0 0 0.35rem;font-size:0.85rem;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:#6b7c7e">Verification code</p>
      <p style="margin:0 0 1.25rem;font-size:1.85rem;font-weight:700;letter-spacing:0.28em">${otp}</p>
      <p style="margin:0 0 1rem;line-height:1.5;color:#4a5c5e">This code expires in <strong>${expiresMinutes} minutes</strong>.</p>
      ${
        linkUrl
          ? `<p style="margin:0 0 1rem"><a href="${linkUrl}" style="color:#0a8a8f">${linkLabel || linkUrl}</a></p>`
          : ''
      }
      <p style="margin:0;font-size:0.85rem;color:#6b7c7e">If you did not request this, you can ignore this email.</p>
    </div>
  `
}

export async function register(req, res, next) {
  try {
    applyNoStore(res)
    const { name, email, password, role, roleId } = req.body
    const strength = validatePasswordStrength(password)
    if (!strength.ok) {
      return res.status(400).json({ success: false, message: strength.message })
    }

    const exists = await User.findOne({ email })
    if (exists) {
      return res
        .status(409)
        .json({ success: false, message: 'Email already registered' })
    }

    const assignment = await resolveRoleAssignment({ role, roleId })
    const user = await User.create({
      name,
      email,
      password,
      role: assignment.role,
      roleId: assignment.roleId,
    })

    const auth = await buildAuthPayload(user)
    res.status(201).json({ success: true, ...auth })
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ success: false, message: err.message })
    }
    next(err)
  }
}

export async function login(req, res, next) {
  try {
    applyNoStore(res)
    const email = String(req.body.email || '').trim().toLowerCase()
    const password = String(req.body.password || '')
    const lockKey = email || req.ip || 'unknown'

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required.',
      })
    }

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required.',
      })
    }

    const locked = getLockoutStatus('login', lockKey, lockoutOpts())
    if (locked.locked) return lockoutResponse(res, locked)

    const user = await User.findOne({ email }).select('+password')

    if (!user) {
      const status = recordAuthFailure('login', lockKey, lockoutOpts())
      if (status.locked) return lockoutResponse(res, status)
      return res
        .status(401)
        .json({ success: false, message: 'Invalid email or password' })
    }

    if (!user.isActive) {
      return res
        .status(403)
        .json({ success: false, message: 'Account is inactive' })
    }

    if (!user.password) {
      return res.status(403).json({
        success: false,
        message:
          'Account is not activated yet. Use the invite link from your email to verify your OTP and set a password.',
      })
    }

    if (!(await user.comparePassword(password))) {
      const status = recordAuthFailure('login', lockKey, lockoutOpts())
      if (status.locked) return lockoutResponse(res, status)
      return res
        .status(401)
        .json({ success: false, message: 'Invalid email or password' })
    }

    clearAuthFailures('login', lockKey)
    user.lastLoginAt = new Date()
    await user.save({ validateBeforeSave: false })

    const auth = await buildAuthPayload(user)
    res.json({ success: true, ...auth })
  } catch (err) {
    next(err)
  }
}

export async function refreshAccessToken(req, res, next) {
  try {
    applyNoStore(res)
    const refreshToken = String(req.body?.refreshToken || '').trim()
    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token is required.',
      })
    }

    let decoded
    try {
      decoded = jwt.verify(refreshToken, env.jwtRefreshSecret)
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Refresh session is invalid or has expired.',
      })
    }

    if (decoded?.purpose !== 'cms-refresh') {
      return res.status(401).json({
        success: false,
        message: 'Refresh session is invalid or has expired.',
      })
    }

    const user = await User.findById(decoded.id)
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Refresh session is invalid or has expired.',
      })
    }

    const auth = await buildAuthPayload(user)
    res.json({
      success: true,
      message: 'Session refreshed successfully.',
      ...auth,
    })
  } catch (err) {
    next(err)
  }
}

export async function me(req, res, next) {
  try {
    applyNoStore(res)
    const authUser = await serializeAuthUser(req.user)
    res.json({ success: true, user: authUser })
  } catch (err) {
    next(err)
  }
}

/**
 * Step 1 — send a 6-digit reset OTP (30 min).
 */
export async function forgotPassword(req, res, next) {
  try {
    applyNoStore(res)
    const email = String(req.body.email || '')
      .trim()
      .toLowerCase()
    if (!email) {
      return res
        .status(400)
        .json({ success: false, message: 'Email is required' })
    }

    const generic = {
      success: true,
      message:
        'If an account exists for that email, a verification code has been sent.',
    }

    const user = await User.findOne({ email }).select(
      '+otpHash +otpExpires +otpPurpose +password',
    )
    if (!user || !user.isActive || !user.password) {
      return res.json(generic)
    }

    if (!isMailConfigured()) {
      return res.status(503).json({
        success: false,
        message:
          'Password reset email is unavailable (SMTP is not configured on the server).',
      })
    }

    const otp = user.createOtp('reset')
    await user.save({ validateBeforeSave: false })

    const verifyUrl = `${env.clientUrl.replace(/\/$/, '')}/cms/forgot-password?email=${encodeURIComponent(user.email)}&step=verify`

    await sendMail({
      to: user.email,
      subject: 'Your Bladefin CMS password reset code',
      text: `Your verification code is ${otp}. It expires in 30 minutes.\n\nOpen: ${verifyUrl}\n`,
      html: otpEmailHtml({
        title: 'Reset your password',
        intro: 'Enter this verification code to continue resetting your Bladefin CMS password.',
        otp,
        linkUrl: verifyUrl,
        linkLabel: 'Continue password reset',
      }),
      replyTo: env.smtp.from || env.smtp.user,
    })

    res.json(generic)
  } catch (err) {
    next(err)
  }
}

/**
 * Step 2 — verify reset OTP; returns a short-lived reset ticket.
 */
export async function verifyResetOtp(req, res, next) {
  try {
    applyNoStore(res)
    const email = String(req.body.email || '')
      .trim()
      .toLowerCase()
    const otp = String(req.body.otp || '').trim()
    const lockKey = email || req.ip || 'unknown'

    if (!email || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: 'Email and a 6-digit verification code are required.',
      })
    }

    const locked = getLockoutStatus('otp-reset', lockKey, lockoutOpts())
    if (locked.locked) return lockoutResponse(res, locked)

    const user = await User.findOne({ email }).select(
      '+otpHash +otpExpires +otpPurpose',
    )
    if (!user || !user.isActive) {
      recordAuthFailure('otp-reset', lockKey, lockoutOpts())
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code.',
      })
    }

    if (user.isOtpExpired()) {
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired. Request a new code.',
        expired: true,
      })
    }

    if (!user.verifyOtp(otp, 'reset')) {
      const status = recordAuthFailure('otp-reset', lockKey, lockoutOpts())
      if (status.locked) return lockoutResponse(res, status)
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code.',
      })
    }

    clearAuthFailures('otp-reset', lockKey)

    const resetTicket = jwt.sign(
      { id: user._id, purpose: 'password-reset' },
      env.jwtSecret,
      { expiresIn: '15m' },
    )

    res.json({
      success: true,
      message: 'Code verified. Set your new password.',
      resetTicket,
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Step 3 — set password with reset ticket (OTP flow) or legacy link token.
 */
export async function resetPassword(req, res, next) {
  try {
    applyNoStore(res)
    const password = String(req.body.password || '')
    const resetTicket = String(req.body.resetTicket || '').trim()
    const token = String(req.body.token || '').trim()

    const strength = validatePasswordStrength(password)
    if (!strength.ok) {
      return res.status(400).json({
        success: false,
        message: strength.message,
      })
    }

    let user = null

    if (resetTicket) {
      let decoded
      try {
        decoded = jwt.verify(resetTicket, env.jwtSecret)
      } catch {
        return res.status(400).json({
          success: false,
          message: 'Reset session is invalid or has expired. Start again.',
        })
      }
      if (decoded.purpose !== 'password-reset') {
        return res.status(400).json({
          success: false,
          message: 'Reset session is invalid or has expired. Start again.',
        })
      }
      user = await User.findById(decoded.id).select(
        '+password +otpHash +otpExpires +otpPurpose +passwordResetToken +passwordResetExpires',
      )
    } else if (token) {
      const hashed = crypto.createHash('sha256').update(token).digest('hex')
      user = await User.findOne({
        passwordResetToken: hashed,
        passwordResetExpires: { $gt: new Date() },
      }).select(
        '+password +passwordResetToken +passwordResetExpires +otpHash +otpExpires +otpPurpose',
      )
    } else {
      return res.status(400).json({
        success: false,
        message: 'A valid reset session or token is required.',
      })
    }

    if (!user || !user.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Reset link is invalid or has expired.',
      })
    }

    user.password = password
    user.passwordResetToken = undefined
    user.passwordResetExpires = undefined
    user.clearOtp()
    await user.save()

    const auth = await buildAuthPayload(user)
    res.json({
      success: true,
      message: 'Password updated. You are now signed in.',
      ...auth,
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Authenticated change password (current + new).
 */
export async function changePassword(req, res, next) {
  try {
    applyNoStore(res)
    const currentPassword = String(req.body.currentPassword || '')
    const newPassword = String(req.body.newPassword || '')

    if (!currentPassword) {
      return res.status(400).json({
        success: false,
        message:
          'Current password and a new password (min 8 characters) are required.',
      })
    }

    const strength = validatePasswordStrength(newPassword)
    if (!strength.ok) {
      return res.status(400).json({
        success: false,
        message: strength.message,
      })
    }

    const user = await User.findById(req.user._id).select('+password')
    if (!user || !user.password) {
      return res.status(400).json({
        success: false,
        message: 'Password change is not available for this account.',
      })
    }

    if (!(await user.comparePassword(currentPassword))) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      })
    }

    user.password = newPassword
    user.clearOtp()
    user.passwordResetToken = undefined
    user.passwordResetExpires = undefined
    await user.save()

    res.json({ success: true, message: 'Password updated successfully.' })
  } catch (err) {
    next(err)
  }
}

/**
 * Step-up auth for sensitive CMS actions (staff invite/delete, role changes, etc.).
 * Verifies password and returns a short-lived reauth token.
 */
export async function reauth(req, res, next) {
  try {
    applyNoStore(res)
    const password = String(req.body.password || '')
    const lockKey = String(req.user?._id || req.ip || 'unknown')
    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required to continue.',
      })
    }

    const locked = getLockoutStatus('reauth', lockKey, lockoutOpts())
    if (locked.locked) return lockoutResponse(res, locked)

    const user = await User.findById(req.user._id).select('+password')
    if (!user || !user.password) {
      return res.status(400).json({
        success: false,
        message: 'Reauthentication is not available for this account.',
      })
    }

    if (!(await user.comparePassword(password))) {
      const status = recordAuthFailure('reauth', lockKey, lockoutOpts())
      if (status.locked) return lockoutResponse(res, status)
      return res.status(401).json({
        success: false,
        message: 'Password is incorrect.',
      })
    }

    clearAuthFailures('reauth', lockKey)

    const expiresInMs = env.session.reauthWindowMs
    const reauthToken = jwt.sign(
      { id: user._id, purpose: 'cms-reauth' },
      env.jwtSecret,
      { expiresIn: Math.max(60, Math.round(expiresInMs / 1000)) },
    )

    res.json({
      success: true,
      message: 'Reauthenticated.',
      reauthToken,
      expiresInMs,
      expiresAt: Date.now() + expiresInMs,
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Invite activation — verify OTP from staff invite email.
 */
export async function verifyInviteOtp(req, res, next) {
  try {
    applyNoStore(res)
    const email = String(req.body.email || '')
      .trim()
      .toLowerCase()
    const otp = String(req.body.otp || '').trim()
    const lockKey = email || req.ip || 'unknown'

    if (!email || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: 'Email and a 6-digit verification code are required.',
      })
    }

    const locked = getLockoutStatus('otp-invite', lockKey, lockoutOpts())
    if (locked.locked) return lockoutResponse(res, locked)

    const user = await User.findOne({ email }).select(
      '+otpHash +otpExpires +otpPurpose +password',
    )
    if (!user || !user.isActive) {
      recordAuthFailure('otp-invite', lockKey, lockoutOpts())
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code.',
      })
    }

    if (user.password) {
      return res.status(400).json({
        success: false,
        message: 'This account is already activated. Please sign in.',
      })
    }

    if (user.isOtpExpired()) {
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired. Request a new code.',
        expired: true,
      })
    }

    if (!user.verifyOtp(otp, 'invite')) {
      const status = recordAuthFailure('otp-invite', lockKey, lockoutOpts())
      if (status.locked) return lockoutResponse(res, status)
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code.',
      })
    }

    clearAuthFailures('otp-invite', lockKey)

    const activateTicket = jwt.sign(
      { id: user._id, purpose: 'invite-activate' },
      env.jwtSecret,
      { expiresIn: '30m' },
    )

    res.json({
      success: true,
      message: 'Code verified. Set your sign-in credentials.',
      activateTicket,
      email: user.email,
      name: user.name,
    })
  } catch (err) {
    next(err)
  }
}

/**
 * After invite OTP — set password and sign in.
 */
export async function activateInvite(req, res, next) {
  try {
    applyNoStore(res)
    const activateTicket = String(req.body.activateTicket || '').trim()
    const password = String(req.body.password || '')

    if (!activateTicket) {
      return res.status(400).json({
        success: false,
        message:
          'A valid activation session and password (min 8 characters) are required.',
      })
    }

    const strength = validatePasswordStrength(password)
    if (!strength.ok) {
      return res.status(400).json({
        success: false,
        message: strength.message,
      })
    }

    let decoded
    try {
      decoded = jwt.verify(activateTicket, env.jwtSecret)
    } catch {
      return res.status(400).json({
        success: false,
        message: 'Activation session is invalid or has expired.',
      })
    }

    if (decoded.purpose !== 'invite-activate') {
      return res.status(400).json({
        success: false,
        message: 'Activation session is invalid or has expired.',
      })
    }

    const user = await User.findById(decoded.id).select(
      '+password +otpHash +otpExpires +otpPurpose',
    )
    if (!user || !user.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Account not found or inactive.',
      })
    }

    user.password = password
    user.clearOtp()
    user.passwordResetToken = undefined
    user.passwordResetExpires = undefined
    user.lastLoginAt = new Date()
    await user.save()

    const auth = await buildAuthPayload(user)
    res.json({
      success: true,
      message: 'Account activated. You are now signed in.',
      ...auth,
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Resend invite OTP (allowed anytime; useful after expiry).
 */
export async function resendInviteOtp(req, res, next) {
  try {
    const email = String(req.body.email || '')
      .trim()
      .toLowerCase()
    if (!email) {
      return res
        .status(400)
        .json({ success: false, message: 'Email is required' })
    }

    const generic = {
      success: true,
      message:
        'If an unactivated account exists for that email, a new code has been sent.',
    }

    const user = await User.findOne({ email }).select(
      '+password +otpHash +otpExpires +otpPurpose',
    )
    if (!user || !user.isActive || user.password) {
      return res.json(generic)
    }

    if (!isMailConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'SMTP is not configured — cannot resend the activation code.',
      })
    }

    const otp = user.createOtp('invite')
    await user.save({ validateBeforeSave: false })

    const activateUrl = `${env.clientUrl.replace(/\/$/, '')}/cms/activate?email=${encodeURIComponent(user.email)}`

    queueSendMail(
      {
        to: user.email,
        subject: 'Your new Bladefin CMS activation code',
        text: `Your new verification code is ${otp}. It expires in 30 minutes.\n\nOpen: ${activateUrl}\n`,
        html: otpEmailHtml({
          title: 'Activate your CMS account',
          intro: `Hi ${user.name}, here is a new verification code to finish setting up your Bladefin CMS account.`,
          otp,
          linkUrl: activateUrl,
          linkLabel: 'Continue activation',
        }),
        replyTo: env.smtp.from || env.smtp.user,
      },
      'invite-resend',
    )

    res.json(generic)
  } catch (err) {
    next(err)
  }
}

/**
 * Resend reset OTP after expiry (or on request).
 */
export async function resendResetOtp(req, res, next) {
  try {
    const email = String(req.body.email || '')
      .trim()
      .toLowerCase()
    if (!email) {
      return res
        .status(400)
        .json({ success: false, message: 'Email is required' })
    }

    // Reuse forgotPassword logic
    req.body = { email }
    return forgotPassword(req, res, next)
  } catch (err) {
    next(err)
  }
}

