import mongoose from 'mongoose'
import { WORK_COLLECTIONS, WORK_SECTION_KEYS } from './registry.js'

const workMetaSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'work',
      unique: true,
      trim: true,
    },
    title: { type: String, default: 'Work Page', trim: true },
    order: {
      type: [String],
      default: () => [...WORK_SECTION_KEYS],
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'published',
    },
    seo: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
    collection: WORK_COLLECTIONS.meta,
  }
)

export default (
  mongoose.models.WorkMeta ||
  mongoose.model('WorkMeta', workMetaSchema)
)
