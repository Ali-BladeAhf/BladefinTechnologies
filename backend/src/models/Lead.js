import mongoose from 'mongoose'

const leadSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: String,
    company: String,
    service: { type: String, trim: true },
    message: String,
    source: { type: String, default: 'website' },
    page: String,
    status: {
      type: String,
      enum: ['new', 'reviewed', 'contacted', 'closed'],
      default: 'new',
    },
    emailedAt: Date,
    emailError: String,
  },
  { timestamps: true },
)

export default mongoose.model('Lead', leadSchema)
