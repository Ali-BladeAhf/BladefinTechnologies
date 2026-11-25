import { configureStore } from '@reduxjs/toolkit'
import servicesReducer from './slices/servicesSlice'
import contentReducer from './slices/contentSlice'
import cmsHomeReducer from './slices/cms/cmsHomeSlice'
import homeMetaReducer from './slices/home/homeMetaSlice'
import heroReducer from './slices/home/heroSlice'
import whoWeAreReducer from './slices/home/whoWeAreSlice'
import whyChooseUsReducer from './slices/home/whyChooseUsSlice'
import ourServicesReducer from './slices/home/ourServicesSlice'
import platformsReducer from './slices/home/platformsSlice'
import consultationReducer from './slices/home/consultationSlice'

export function makeStore() {
  return configureStore({
    reducer: {
      services: servicesReducer,
      content: contentReducer,
      cmsHome: cmsHomeReducer,
      homeMeta: homeMetaReducer,
      homeHero: heroReducer,
      homeWhoWeAre: whoWeAreReducer,
      homeWhyChooseUs: whyChooseUsReducer,
      homeOurServices: ourServicesReducer,
      homePlatforms: platformsReducer,
      homeConsultation: consultationReducer,
    },
    devTools: process.env.NODE_ENV !== 'production',
  })
}
