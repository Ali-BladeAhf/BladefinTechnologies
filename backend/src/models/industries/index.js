import IndustriesMeta from './IndustriesMeta.js'
import { createIndustriesSectionModel } from './createIndustriesSectionModel.js'
import {
  INDUSTRIES_COLLECTIONS,
  INDUSTRIES_SECTION_KEYS,
  isIndustriesSectionKey,
} from './registry.js'

const sectionModels = Object.fromEntries(
  INDUSTRIES_SECTION_KEYS.map((key) => [key, createIndustriesSectionModel(key)])
)

export {
  IndustriesMeta,
  sectionModels,
  INDUSTRIES_COLLECTIONS,
  INDUSTRIES_SECTION_KEYS,
  isIndustriesSectionKey,
}

export function getSectionModel(sectionKey) {
  const model = sectionModels[sectionKey]
  if (!model) {
    throw new Error(`No model for industries section "${sectionKey}"`)
  }
  return model
}
