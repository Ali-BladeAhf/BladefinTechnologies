import CareersMeta from './CareersMeta.js'
import { createCareersSectionModel } from './createCareersSectionModel.js'
import {
  CAREERS_COLLECTIONS,
  CAREERS_SECTION_KEYS,
  isCareersSectionKey,
} from './registry.js'

const sectionModels = Object.fromEntries(
  CAREERS_SECTION_KEYS.map((key) => [key, createCareersSectionModel(key)])
)

export {
  CareersMeta,
  sectionModels,
  CAREERS_COLLECTIONS,
  CAREERS_SECTION_KEYS,
  isCareersSectionKey,
}

export function getSectionModel(sectionKey) {
  const model = sectionModels[sectionKey]
  if (!model) {
    throw new Error(`No model for careers section "${sectionKey}"`)
  }
  return model
}
