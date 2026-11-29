import mongoose from 'mongoose'
import User from '../models/User.js'
import Role from '../models/Role.js'
import env from '../config/env.js'
import { serializeAuthUser } from '../rbac/access.js'
import {
  sendMail,
  queueSendMail,
  isMailConfigured,
  getMailDeliveryMode,
} from '../services/mailer.js'

function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

async function resolveRole({ role, roleId }) {
  const rawId = roleId != null ? String(roleId).trim() : ''
  const rawRole = role != null ? String(role).trim() : ''

  let doc = null

  if (rawId) {
    if (mongoose.isValidObjectId(rawId)) {
      doc = await Role.findById(rawId)
    }
    if (!doc) {
      doc = await Role.findOne({
        $or: [
          { slug: rawId.toLowerCase() },
          { name: new RegExp(`^${escapeRegex(rawId)}$`, 'i') },
        ],
      })
    }
  }

  if (!doc && rawRole) {
    const slug = rawRole.toLowerCase()
    doc = await Role.findOne({
      $or: [
        { slug },
        { name: new RegExp(`^${escapeRegex(rawRole)}$`, 'i') },
      ],
    })
  }

  if (!doc) {
    throw Object.assign(
      new Error(
        'Selected access role was not found. Choose an active role from Access Roles, then try again.',
      ),
      { status: 400 },
    )
  }

  if (doc.isActive === false) {
    throw Object.assign(
      new Error(
        `Role “${doc.name}” is inactive. Activate it under Access Roles or pick a different role.`,
      ),
      { status: 400 },
    )
  }

  return { roleId: doc._id, role: doc.slug, roleDoc: doc }
}

function mapStaffUser(user) {
  const roleDoc = user.roleId
  const roleId =
    roleDoc && typeof roleDoc === 'object' ? roleDoc._id : roleDoc || null
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    roleId: roleId ? String(roleId) : null,
    roleName: roleDoc?.name || user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt || null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}

export async function listUsers(req, res, next) {
  try {
    const q = String(req.query.q || '').trim()
    const status = String(req.query.status || '').toLowerCase()
    const roleId = String(req.query.roleId || '').trim()

    const filter = {}
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
      ]
    }
    if (status === 'active') filter.isActive = true
    if (status === 'inactive') filter.isActive = false
    if (roleId) filter.roleId = roleId

    const users = await User.find(filter)
      .populate('roleId', 'name slug permissions isSystem')
      .sort({ createdAt: -1 })
      .lean()

    const data = users.map(mapStaffUser)
    res.json({ success: true, count: data.length, data })
  } catch (err) {
    next(err)
  }
}

function buildInviteMail(user, otp) {
  const activateUrl = `${env.clientUrl.replace(/\/$/, '')}/cms/activate?email=${encodeURIComponent(user.email)}`
  return {
    to: user.email,
    subject: 'Activate your Bladefin CMS account',
    text: `You have been invited to the Bladefin CMS.\n\nYour verification code: ${otp}\nThis code expires in 30 minutes.\n\nOpen this link, enter the code, then set your sign-in password:\n${activateUrl}\n`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:32rem;margin:0 auto;color:#003a3e">
      <h2 style="margin:0 0 0.75rem">Activate your CMS account</h2>
      <p style="margin:0 0 1rem;line-height:1.5;color:#4a5c5e">Hi ${user.name}, you have been invited to the <strong>Bladefin CMS</strong>. Use the verification code below, then set your sign-in credentials.</p>
      <p style="margin:0 0 0.35rem;font-size:0.85rem;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:#6b7c7e">Verification code</p>
      <p style="margin:0 0 1.25rem;font-size:1.85rem;font-weight:700;letter-spacing:0.28em">${otp}</p>
      <p style="margin:0 0 1rem;line-height:1.5;color:#4a5c5e">This code expires in <strong>30 minutes</strong>. After it expires you can request a new code from the activation page.</p>
      <p style="margin:0 0 1rem"><a href="${activateUrl}" style="color:#0a8a8f">Open activation page</a></p>
    </div>`,
    replyTo: env.smtp.from || env.smtp.user,
  }
}

/**
 * Persist invite OTP, then deliver email.
 * Railway blocks Gmail SMTP — when mail cannot be sent, return the OTP so the
 * admin can share it manually (staff create must still succeed).
 */
async function prepareAndQueueStaffInvite(user) {
  const otp = user.createOtp('invite')
  await user.save()
  const payload = buildInviteMail(user, otp)
  const mode = getMailDeliveryMode()
  const activateUrl = payload.text?.match(/https?:\/\/\S+/)?.[0] || ''

  if (mode === 'https') {
    try {
      await sendMail(payload)
      return {
        inviteQueued: true,
        inviteSent: true,
        delivery: 'sent',
        activateUrl,
      }
    } catch (err) {
      console.error(
        `[staff-invite] HTTPS mail failed for ${user.email}:`,
        err.message || err,
      )
      return {
        inviteQueued: false,
        inviteSent: false,
        delivery: 'manual',
        inviteOtp: otp,
        activateUrl,
        mailError: err.message || String(err),
      }
    }
  }

  if (mode === 'smtp') {
    queueSendMail(payload, 'staff-invite')
    return {
      inviteQueued: true,
      inviteSent: true,
      delivery: 'queued',
      activateUrl,
    }
  }

  // SMTP unavailable on Railway (or no provider) — do not hang; surface OTP.
  console.warn(
    `[staff-invite] mail delivery unavailable for ${user.email}; returning OTP to admin`,
  )
  return {
    inviteQueued: false,
    inviteSent: false,
    delivery: 'manual',
    inviteOtp: otp,
    activateUrl,
    mailError:
      'Outbound Gmail SMTP is blocked on Railway. Configure EMAIL_WEBHOOK_URL or RESEND_API_KEY, or share the OTP manually.',
  }
}

/**
 * Invite staff: create account + email activation/reset link (no password set).
 * Pending invites (no password yet) can be re-sent instead of failing as duplicates.
 */
export async function createUser(req, res, next) {
  try {
    const name = String(req.body.name || '').trim()
    const email = String(req.body.email || '').trim().toLowerCase()

    if (!name || !email) {
      return res.status(400).json({
        success: false,
        message: 'Name and email are required.',
      })
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid work email.',
      })
    }

    if (!req.body.roleId && !req.body.role) {
      return res.status(400).json({
        success: false,
        message: 'Please select an access role for this staff member.',
      })
    }

    const assignment = await resolveRole({
      role: req.body.role,
      roleId: req.body.roleId,
    })

    const sendInvite = req.body.sendInvite !== false
    const existing = await User.findOne({ email }).select('+password')

    if (existing?.password) {
      return res.status(409).json({
        success: false,
        message:
          'This email is already registered as active staff. Edit that person in the Staff list, or use a different email.',
      })
    }

    if (existing && !sendInvite) {
      return res.status(409).json({
        success: false,
        message:
          'This email already has a pending invite. Enable send invite to resend the activation code.',
      })
    }

    if (sendInvite && !isMailConfigured()) {
      return res.status(503).json({
        success: false,
        message:
          'SMTP is not configured — cannot send the staff activation email.',
      })
    }

    let user = existing
    if (user) {
      user.name = name
      user.role = assignment.role
      user.roleId = assignment.roleId
      user.isActive = req.body.isActive !== false
    } else {
      user = new User({
        name,
        email,
        password: undefined,
        role: assignment.role,
        roleId: assignment.roleId,
        isActive: req.body.isActive !== false,
      })
    }

    let inviteMeta = {
      inviteQueued: false,
      inviteSent: false,
      delivery: null,
      inviteOtp: null,
      activateUrl: '',
      mailError: null,
    }

    if (sendInvite) {
      inviteMeta = await prepareAndQueueStaffInvite(user)
    } else {
      const password = String(req.body.password || '')
      if (password.length < 8) {
        return res.status(400).json({
          success: false,
          message:
            'Provide a password (min 8 characters) or leave sendInvite enabled.',
        })
      }
      user.password = password
      await user.save()
    }

    const message =
      inviteMeta.delivery === 'manual' && inviteMeta.inviteOtp
        ? existing
          ? `Staff updated. Email could not be sent from the server — share this OTP: ${inviteMeta.inviteOtp}`
          : `Staff created. Email could not be sent from the server — share this OTP: ${inviteMeta.inviteOtp}`
        : inviteMeta.inviteQueued || inviteMeta.inviteSent
          ? existing
            ? 'Staff updated. Activation email is sending.'
            : 'Staff created. Activation email is sending.'
          : 'Staff member created.'

    res.status(existing ? 200 : 201).json({
      success: true,
      inviteSent: Boolean(inviteMeta.inviteSent || inviteMeta.inviteQueued),
      inviteQueued: Boolean(inviteMeta.inviteQueued),
      delivery: inviteMeta.delivery,
      inviteOtp: inviteMeta.inviteOtp || undefined,
      activateUrl: inviteMeta.activateUrl || undefined,
      mailError: inviteMeta.mailError || undefined,
      resent: Boolean(existing),
      message,
      data: mapStaffUser({
        ...user.toObject(),
        roleId: assignment.roleDoc || user.roleId,
      }),
    })
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ success: false, message: err.message })
    }
    if (err?.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          'This email is already registered as staff. Edit that person in the Staff list, or use a different email.',
      })
    }
    next(err)
  }
}

export async function updateUser(req, res, next) {
  try {
    const user = await User.findById(req.params.id).select('+password')
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' })
    }

    if (req.body.name != null) user.name = String(req.body.name).trim()
    // Email is immutable in the staff UI (matches reference).
    if (req.body.isActive != null) user.isActive = Boolean(req.body.isActive)
    if (req.body.password) {
      if (String(req.body.password).length < 8) {
        return res.status(400).json({
          success: false,
          message: 'Password must be at least 8 characters.',
        })
      }
      user.password = String(req.body.password)
    }

    if (req.body.role != null || req.body.roleId != null) {
      const assignment = await resolveRole({
        role: req.body.role,
        roleId: req.body.roleId,
      })
      if (assignment) {
        user.role = assignment.role
        user.roleId = assignment.roleId
      }
    }

    await user.save()
    const populated = await User.findById(user._id)
      .populate('roleId', 'name slug permissions isSystem')
      .lean()
    res.json({
      success: true,
      message: 'Staff member updated.',
      data: mapStaffUser(populated),
    })
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ success: false, message: err.message })
    }
    next(err)
  }
}

export async function deleteUser(req, res, next) {
  try {
    if (String(req.user._id) === String(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot remove your own account while signed in.',
      })
    }

    const user = await User.findByIdAndDelete(req.params.id)
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' })
    }
    res.json({ success: true, message: 'Staff member removed.' })
  } catch (err) {
    next(err)
  }
}

export async function getUser(req, res, next) {
  try {
    const user = await User.findById(req.params.id)
      .populate('roleId', 'name slug permissions isSystem')
      .lean()
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' })
    }
    res.json({ success: true, data: mapStaffUser(user) })
  } catch (err) {
    next(err)
  }
}

// Keep serialize helper available for register path
export { serializeAuthUser }
