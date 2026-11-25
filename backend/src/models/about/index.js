import AboutMeta from './AboutMeta.js'
import { createAboutSectionModel } from './createAboutSectionModel.js'
import {
  ABOUT_COLLECTIONS,
  ABOUT_SECTION_KEYS,
  isAboutSectionKey,
} from './registry.js'

const sectionModels = Object.fromEntries(
  ABOUT_SECTION_KEYS.map((key) => [key, createAboutSectionModel(key)])
)

export {
  AboutMeta,
  sectionModels,
  ABOUT_COLLECTIONS,
  ABOUT_SECTION_KEYS,
  isAboutSectionKey,
}

export function getSectionModel(sectionKey) {
  const model = sectionModels[sectionKey]
  if (!model) {
    throw new Error(`No model for about section "${sectionKey}"`)
  }
  return model
}
