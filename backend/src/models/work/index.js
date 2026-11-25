import WorkMeta from './WorkMeta.js'
import { createWorkSectionModel } from './createWorkSectionModel.js'
import {
  WORK_COLLECTIONS,
  WORK_SECTION_KEYS,
  isWorkSectionKey,
} from './registry.js'

const sectionModels = Object.fromEntries(
  WORK_SECTION_KEYS.map((key) => [key, createWorkSectionModel(key)])
)

export {
  WorkMeta,
  sectionModels,
  WORK_COLLECTIONS,
  WORK_SECTION_KEYS,
  isWorkSectionKey,
}

export function getSectionModel(sectionKey) {
  const model = sectionModels[sectionKey]
  if (!model) {
    throw new Error(`No model for work section "${sectionKey}"`)
  }
  return model
}
