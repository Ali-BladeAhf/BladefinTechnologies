import mongoose from 'mongoose'

const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true },
    value: { type: mongoose.Schema.Types.Mixed, required: true },
    group: {
      type: String,
      enum: ['general', 'contact', 'seo', 'social', 'analytics', 'legal'],
      default: 'general',
    },
    label: String,
  },
  { timestamps: true }
)

export default mongoose.model('Setting', settingSchema)
