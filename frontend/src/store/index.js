import { configureStore } from '@reduxjs/toolkit'
import servicesReducer from './slices/servicesSlice'
import contentReducer from './slices/contentSlice'
import cmsHomeReducer from './slices/cms/cmsHomeSlice'
import cmsAboutReducer from './slices/cms/cmsAboutSlice'
import cmsIndustriesReducer from './slices/cms/cmsIndustriesSlice'
import cmsWorkReducer from './slices/cms/cmsWorkSlice'
import cmsContactReducer from './slices/cms/cmsContactSlice'
import cmsCareersReducer from './slices/cms/cmsCareersSlice'
import cmsLegalReducer from './slices/cms/cmsLegalSlice'
import cmsServicesReducer from './slices/cms/cmsServicesSlice'
import cmsMediaReducer from './slices/cms/cmsMediaSlice'
import cmsSettingsReducer from './slices/cms/cmsSettingsSlice'
import siteSettingsReducer from './slices/siteSettingsSlice'
import jobsReducer from './slices/jobsSlice'
import homeMetaReducer from './slices/home/homeMetaSlice'
import heroReducer from './slices/home/heroSlice'
import whoWeAreReducer from './slices/home/whoWeAreSlice'
import whyChooseUsReducer from './slices/home/whyChooseUsSlice'
import ourServicesReducer from './slices/home/ourServicesSlice'
import platformsReducer from './slices/home/platformsSlice'
import consultationReducer from './slices/home/consultationSlice'
import aboutMetaReducer from './slices/about/aboutMetaSlice'
import aboutHeroReducer from './slices/about/aboutHeroSlice'
import whyTrustReducer from './slices/about/whyTrustSlice'
import whatGuidesUsReducer from './slices/about/whatGuidesUsSlice'
import ourCultureReducer from './slices/about/ourCultureSlice'
import industriesMetaReducer from './slices/industries/industriesMetaSlice'
import industriesHeroReducer from './slices/industries/industriesHeroSlice'
import industriesServeReducer from './slices/industries/industriesServeSlice'
import workMetaReducer from './slices/work/workMetaSlice'
import workHeroReducer from './slices/work/workHeroSlice'
import workIntroReducer from './slices/work/workIntroSlice'
import workEngagementsReducer from './slices/work/workEngagementsSlice'
import workTestimonialsReducer from './slices/work/workTestimonialsSlice'
import workCtaReducer from './slices/work/workCtaSlice'
import contactMetaReducer from './slices/contact/contactMetaSlice'
import contactHeroReducer from './slices/contact/contactHeroSlice'
import contactOfficesReducer from './slices/contact/contactOfficesSlice'
import contactDetailsReducer from './slices/contact/contactDetailsSlice'
import careersMetaReducer from './slices/careers/careersMetaSlice'
import careersHeroReducer from './slices/careers/careersHeroSlice'
import careersOpenRolesReducer from './slices/careers/careersOpenRolesSlice'

export function makeStore() {
  return configureStore({
    reducer: {
      services: servicesReducer,
      content: contentReducer,
      jobs: jobsReducer,
      cmsHome: cmsHomeReducer,
      cmsAbout: cmsAboutReducer,
      cmsIndustries: cmsIndustriesReducer,
      cmsWork: cmsWorkReducer,
      cmsContact: cmsContactReducer,
      cmsCareers: cmsCareersReducer,
      cmsLegal: cmsLegalReducer,
      cmsServices: cmsServicesReducer,
      cmsMedia: cmsMediaReducer,
      cmsSettings: cmsSettingsReducer,
      siteSettings: siteSettingsReducer,
      homeMeta: homeMetaReducer,
      homeHero: heroReducer,
      homeWhoWeAre: whoWeAreReducer,
      homeWhyChooseUs: whyChooseUsReducer,
      homeOurServices: ourServicesReducer,
      homePlatforms: platformsReducer,
      homeConsultation: consultationReducer,
      aboutMeta: aboutMetaReducer,
      aboutHero: aboutHeroReducer,
      aboutWhyTrust: whyTrustReducer,
      aboutWhatGuidesUs: whatGuidesUsReducer,
      aboutOurCulture: ourCultureReducer,
      industriesMeta: industriesMetaReducer,
      industriesHero: industriesHeroReducer,
      industriesServe: industriesServeReducer,
      workMeta: workMetaReducer,
      workHero: workHeroReducer,
      workIntro: workIntroReducer,
      workEngagements: workEngagementsReducer,
      workTestimonials: workTestimonialsReducer,
      workCta: workCtaReducer,
      contactMeta: contactMetaReducer,
      contactHero: contactHeroReducer,
      contactOffices: contactOfficesReducer,
      contactDetails: contactDetailsReducer,
      careersMeta: careersMetaReducer,
      careersHero: careersHeroReducer,
      careersOpenRoles: careersOpenRolesReducer,
    },
    devTools: process.env.NODE_ENV !== 'production',
  })
}
