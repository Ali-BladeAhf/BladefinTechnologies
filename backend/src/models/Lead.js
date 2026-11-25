import mongoose from 'mongoose'

const leadSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: String,
    company: String,
    message: String,
    source: { type: String, default: 'website' },
    page: String,
    status: {
      type: String,
      enum: ['new', 'reviewed', 'contacted', 'closed'],
      default: 'new',
    },
  },
  { timestamps: true }
)

export default mongoose.model('Lead', leadSchema)
