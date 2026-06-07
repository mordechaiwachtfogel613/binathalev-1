import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'

// Hebrew locale files
import heErrors from './locales/he/errors.json'
import heCommon from './locales/he/common.json'
import heHome from './locales/he/home.json'
import heDashboard from './locales/he/dashboard.json'
import heDiagnosis from './locales/he/diagnosis.json'
import heVideo from './locales/he/video.json'
import heCheckout from './locales/he/checkout.json'
import heProducts from './locales/he/products.json'
import heAuth from './locales/he/auth.json'
import heContact from './locales/he/contact.json'
import heShare from './locales/he/share.json'
import heConsent from './locales/he/consent.json'
import hePricing from './locales/he/pricing.json'
import heAdmin from './locales/he/admin.json'
import heBookOrder from './locales/he/bookOrder.json'
import heLanding from './locales/he/landing.json'

// English locale files
import enErrors from './locales/en/errors.json'
import enCommon from './locales/en/common.json'
import enHome from './locales/en/home.json'
import enDashboard from './locales/en/dashboard.json'
import enDiagnosis from './locales/en/diagnosis.json'
import enVideo from './locales/en/video.json'
import enCheckout from './locales/en/checkout.json'
import enProducts from './locales/en/products.json'
import enAuth from './locales/en/auth.json'
import enContact from './locales/en/contact.json'
import enShare from './locales/en/share.json'
import enConsent from './locales/en/consent.json'
import enPricing from './locales/en/pricing.json'
import enAdmin from './locales/en/admin.json'
import enBookOrder from './locales/en/bookOrder.json'
import enLanding from './locales/en/landing.json'

export const defaultNS = 'common'
export const supportedLngs = ['he', 'en'] as const
export type SupportedLanguage = (typeof supportedLngs)[number]

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      he: {
        errors: heErrors,
        common: heCommon,
        home: heHome,
        dashboard: heDashboard,
        diagnosis: heDiagnosis,
        video: heVideo,
        checkout: heCheckout,
        products: heProducts,
        auth: heAuth,
        contact: heContact,
        share: heShare,
        consent: heConsent,
        pricing: hePricing,
        admin: heAdmin,
        bookOrder: heBookOrder,
        landing: heLanding,
      },
      en: {
        errors: enErrors,
        common: enCommon,
        home: enHome,
        dashboard: enDashboard,
        diagnosis: enDiagnosis,
        video: enVideo,
        checkout: enCheckout,
        products: enProducts,
        auth: enAuth,
        contact: enContact,
        share: enShare,
        consent: enConsent,
        pricing: enPricing,
        admin: enAdmin,
        bookOrder: enBookOrder,
        landing: enLanding,
      },
    },
    fallbackLng: 'he',
    supportedLngs: ['he', 'en'],
    defaultNS: 'common',
    ns: ['errors', 'common', 'home', 'dashboard', 'diagnosis', 'video', 'checkout', 'products', 'auth', 'contact', 'share', 'consent', 'pricing', 'admin', 'bookOrder', 'landing'],
    interpolation: {
      escapeValue: false, // React already escapes
    },
    detection: {
      order: ['localStorage'],
      lookupLocalStorage: 'i18nextLng',
      caches: ['localStorage'],
    },
  })

export default i18n
