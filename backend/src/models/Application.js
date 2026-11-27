import mongoose from 'mongoose'

const applicationSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    gender: { type: String, trim: true },
    currentTitle: { type: String, trim: true },
    desiredRole: { type: String, trim: true },
    roleType: { type: String, trim: true },
    notes: { type: String, trim: true },
    cv: {
      originalName: String,
      filename: String,
      mimeType: String,
      size: Number,
      url: String,
    },
    source: { type: String, default: 'careers' },
    status: {
      type: String,
      enum: ['new', 'reviewed', 'interviewing', 'closed'],
      default: 'new',
    },
    emailedAt: Date,
    emailError: String,
  },
  { timestamps: true },
)

export default mongoose.model('Application', applicationSchema)
