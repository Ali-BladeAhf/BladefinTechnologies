import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'

const OTP_TTL_MS = 30 * 60 * 1000 // 30 minutes
const RESET_LINK_TTL_MS = 60 * 60 * 1000 // 1 hour (legacy link tokens)

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    /** Optional until invite activation / password reset completes. */
    password: { type: String, minlength: 8, select: false, default: null },
    /** Denormalized role slug for JWT / quick checks (set from Role.slug). */
    role: {
      type: String,
      default: '',
      trim: true,
      lowercase: true,
    },
    roleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Role',
      default: null,
    },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date, default: null },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    /** Hashed 6-digit OTP for invite activation or password reset. */
    otpHash: { type: String, select: false },
    otpExpires: { type: Date, select: false },
    otpPurpose: {
      type: String,
      default: null,
      select: false,
    },
  },
  { timestamps: true },
)

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password') || !this.password) return
  this.password = await bcrypt.hash(this.password, 12)
})

userSchema.methods.comparePassword = async function comparePassword(candidate) {
  if (!this.password) return false
  return bcrypt.compare(candidate, this.password)
}

userSchema.methods.createPasswordResetToken = function createPasswordResetToken() {
  const raw = crypto.randomBytes(32).toString('hex')
  this.passwordResetToken = crypto.createHash('sha256').update(raw).digest('hex')
  this.passwordResetExpires = new Date(Date.now() + RESET_LINK_TTL_MS)
  return raw
}

/**
 * Random 6-digit OTP (string). Stored hashed; raw returned for email.
 * purpose: 'invite' | 'reset'
 */
userSchema.methods.createOtp = function createOtp(purpose = 'invite') {
  const raw = String(crypto.randomInt(100000, 1000000))
  this.otpHash = crypto.createHash('sha256').update(raw).digest('hex')
  this.otpExpires = new Date(Date.now() + OTP_TTL_MS)
  this.otpPurpose = purpose
  return raw
}

userSchema.methods.clearOtp = function clearOtp() {
  this.otpHash = undefined
  this.otpExpires = undefined
  this.otpPurpose = undefined
}

userSchema.methods.verifyOtp = function verifyOtp(rawCode, purpose) {
  if (!this.otpHash || !this.otpExpires) return false
  if (purpose && this.otpPurpose !== purpose) return false
  if (this.otpExpires.getTime() <= Date.now()) return false
  const hashed = crypto.createHash('sha256').update(String(rawCode || '').trim()).digest('hex')
  return hashed === this.otpHash
}

userSchema.methods.isOtpExpired = function isOtpExpired() {
  if (!this.otpExpires) return true
  return this.otpExpires.getTime() <= Date.now()
}

export const INVITE_OTP_TTL_MS = OTP_TTL_MS

export default mongoose.model('User', userSchema)
