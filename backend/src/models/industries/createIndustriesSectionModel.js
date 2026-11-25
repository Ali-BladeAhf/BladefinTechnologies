import mongoose from 'mongoose'
import { INDUSTRIES_COLLECTIONS } from './registry.js'

export function createIndustriesSectionModel(sectionKey) {
  const collection = INDUSTRIES_COLLECTIONS[sectionKey]
  if (!collection) {
    throw new Error(`Unknown industries section: ${sectionKey}`)
  }

  const modelName = `IndustriesSection_${sectionKey}`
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
