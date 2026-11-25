import mongoose from 'mongoose'
import { HOME_COLLECTIONS, HOME_SECTION_KEYS } from './registry.js'

const homeMetaSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'home',
      unique: true,
      trim: true,
    },
    title: { type: String, default: 'Home Page', trim: true },
    order: {
      type: [String],
      default: () => [...HOME_SECTION_KEYS],
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'published',
    },
  },
  {
    timestamps: true,
    collection: HOME_COLLECTIONS.meta,
  }
)

export default mongoose.models.HomeMeta || mongoose.model('HomeMeta', homeMetaSchema)
