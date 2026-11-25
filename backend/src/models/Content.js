import mongoose from 'mongoose'

/**
 * Keyed CMS documents for site content (work, location, legal, careers, etc.).
 * Source of truth lives in MongoDB — not frontend modules or Redux initial state.
 */
const contentSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    title: { type: String, trim: true },
    data: { type: mongoose.Schema.Types.Mixed, required: true, default: {} },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'published',
      index: true,
    },
  },
  { timestamps: true }
)

export default mongoose.model('Content', contentSchema)
