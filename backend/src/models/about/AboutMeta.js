import mongoose from 'mongoose'
import { ABOUT_COLLECTIONS, ABOUT_SECTION_KEYS } from './registry.js'

const aboutMetaSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'about',
      unique: true,
      trim: true,
    },
    title: { type: String, default: 'About Page', trim: true },
    order: {
      type: [String],
      default: () => [...ABOUT_SECTION_KEYS],
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'published',
    },
  },
  {
    timestamps: true,
    collection: ABOUT_COLLECTIONS.meta,
  }
)

export default mongoose.models.AboutMeta || mongoose.model('AboutMeta', aboutMetaSchema)
