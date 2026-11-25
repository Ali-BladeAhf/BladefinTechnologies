import mongoose from 'mongoose'
import { CONTACT_COLLECTIONS, CONTACT_SECTION_KEYS } from './registry.js'

const contactMetaSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'contact',
      unique: true,
      trim: true,
    },
    title: { type: String, default: 'Contact Page', trim: true },
    order: {
      type: [String],
      default: () => [...CONTACT_SECTION_KEYS],
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'published',
    },
  },
  {
    timestamps: true,
    collection: CONTACT_COLLECTIONS.meta,
  }
)

export default (
  mongoose.models.ContactMeta ||
  mongoose.model('ContactMeta', contactMetaSchema)
)
