import HomeMeta from './HomeMeta.js'
import { createHomeSectionModel } from './createHomeSectionModel.js'
import {
  HOME_COLLECTIONS,
  HOME_SECTION_KEYS,
  isHomeSectionKey,
} from './registry.js'

const sectionModels = Object.fromEntries(
  HOME_SECTION_KEYS.map((key) => [key, createHomeSectionModel(key)])
)

export {
  HomeMeta,
  sectionModels,
  HOME_COLLECTIONS,
  HOME_SECTION_KEYS,
  isHomeSectionKey,
}

export function getSectionModel(sectionKey) {
  const model = sectionModels[sectionKey]
  if (!model) {
    throw new Error(`No model for home section "${sectionKey}"`)
  }
  return model
}
