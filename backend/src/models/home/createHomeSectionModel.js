import mongoose from 'mongoose'
import { HOME_COLLECTIONS } from './registry.js'

/**
 * One Mongo collection per home section (singleton document per collection).
 * Section fields are stored in `content` as Mixed so CMS can evolve freely.
 */
export function createHomeSectionModel(sectionKey) {
  const collection = HOME_COLLECTIONS[sectionKey]
  if (!collection) {
    throw new Error(`Unknown home section: ${sectionKey}`)
  }

  const modelName = `HomeSection_${sectionKey}`
  if (mongoose.models[modelName]) {
    return mongoose.models[modelName]
  }

  const schema = new mongoose.Schema(
    {
      sectionKey: {
        type: String,
        required: true,
        unique: true,
        default: sectionKey,
        trim: true,
      },
      label: { type: String, trim: true },
      enabled: { type: Boolean, default: true },
      status: {
        type: String,
        enum: ['draft', 'published'],
        default: 'published',
      },
      content: {
        type: mongoose.Schema.Types.Mixed,
        required: true,
        default: {},
      },
    },
    {
      timestamps: true,
      collection,
    }
  )

  return mongoose.model(modelName, schema)
}

export function getHomeSectionModel(sectionKey) {
  return createHomeSectionModel(sectionKey)
}
