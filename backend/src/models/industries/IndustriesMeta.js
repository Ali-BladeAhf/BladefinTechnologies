import mongoose from 'mongoose'
import { INDUSTRIES_COLLECTIONS, INDUSTRIES_SECTION_KEYS } from './registry.js'

const industriesMetaSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'industries',
      unique: true,
      trim: true,
    },
    title: { type: String, default: 'Industries Page', trim: true },
    order: {
      type: [String],
      default: () => [...INDUSTRIES_SECTION_KEYS],
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'published',
    },
  },
  {
    timestamps: true,
    collection: INDUSTRIES_COLLECTIONS.meta,
  }
)

export default (
  mongoose.models.IndustriesMeta ||
  mongoose.model('IndustriesMeta', industriesMetaSchema)
)
