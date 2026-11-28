import mongoose from 'mongoose'

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    department: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    employmentType: {
      type: String,
      enum: ['full-time', 'part-time', 'contract', 'internship'],
      default: 'full-time',
    },
    description: { type: String, default: '' },
    text: { type: String, default: '' },
    logo: { type: String, default: '' },
    experience: { type: String, default: '' },
    vacancies: { type: String, default: '' },
    gender: { type: String, default: 'Open' },
    requirements: [String],
    offset: { type: Boolean, default: false },
    /** Careers card clip-path style 1–5; null = unset */
    clipStyle: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    isOpen: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
)

export default mongoose.models.Job || mongoose.model('Job', jobSchema)
