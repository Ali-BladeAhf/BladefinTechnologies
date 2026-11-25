import mongoose from 'mongoose'
import { CAREERS_COLLECTIONS, CAREERS_SECTION_KEYS } from './registry.js'

const careersMetaSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'careers',
      unique: true,
      trim: true,
    },
    title: { type: String, default: 'Careers Page', trim: true },
    order: {
      type: [String],
      default: () => [...CAREERS_SECTION_KEYS],
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'published',
    },
  },
  {
    timestamps: true,
    collection: CAREERS_COLLECTIONS.meta,
  }
)

export default (
  mongoose.models.CareersMeta ||
  mongoose.model('CareersMeta', careersMetaSchema)
)
