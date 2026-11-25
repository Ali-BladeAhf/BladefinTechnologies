import ContactMeta from './ContactMeta.js'
import { createContactSectionModel } from './createContactSectionModel.js'
import {
  CONTACT_COLLECTIONS,
  CONTACT_SECTION_KEYS,
  isContactSectionKey,
} from './registry.js'

const sectionModels = Object.fromEntries(
  CONTACT_SECTION_KEYS.map((key) => [key, createContactSectionModel(key)])
)

export {
  ContactMeta,
  sectionModels,
  CONTACT_COLLECTIONS,
  CONTACT_SECTION_KEYS,
  isContactSectionKey,
}

export function getSectionModel(sectionKey) {
  const model = sectionModels[sectionKey]
  if (!model) {
    throw new Error(`No model for contact section "${sectionKey}"`)
  }
  return model
}
