import mongoose from 'mongoose'
import { ABOUT_COLLECTIONS } from './registry.js'

/**
 * One Mongo collection per about section (singleton document per collection).
 */
export function createAboutSectionModel(sectionKey) {
  const collection = ABOUT_COLLECTIONS[sectionKey]
  if (!collection) {
    throw new Error(`Unknown about section: ${sectionKey}`)
  }

  const modelName = `AboutSection_${sectionKey}`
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

export function getAboutSectionModel(sectionKey) {
  return createAboutSectionModel(sectionKey)
}
