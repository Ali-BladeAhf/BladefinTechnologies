import mongoose from 'mongoose'
import {
  PERMISSION_KEYS,
  sanitizePermissions,
} from '../rbac/permissions.js'

const roleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    description: { type: String, default: '', trim: true },
    permissions: {
      type: [String],
      default: [],
      validate: {
        validator(value) {
          return value.every((key) => PERMISSION_KEYS.includes(key))
        },
        message: 'Role contains an unknown permission key',
      },
    },
    isSystem: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
)

roleSchema.pre('validate', function normalizePermissions() {
  this.permissions = sanitizePermissions(this.permissions || [])
})

roleSchema.index({ slug: 1 }, { unique: true })

export default mongoose.model('Role', roleSchema)
