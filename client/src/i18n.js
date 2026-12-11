import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import enTranslation from './locales/en.json';

const LOCALE_LOADERS = {
  de: () => import(/* webpackChunkName: "i18n-de" */ './locales/de.json'),
  fr: () => import(/* webpackChunkName: "i18n-fr" */ './locales/fr.json'),
  es: () => import(/* webpackChunkName: "i18n-es" */ './locales/es.json'),
  it: () => import(/* webpackChunkName: "i18n-it" */ './locales/it.json'),
  pt: () => import(/* webpackChunkName: "i18n-pt" */ './locales/pt.json'),
  ja: () => import(/* webpackChunkName: "i18n-ja" */ './locales/ja.json'),
};

const inFlightLoads = new Map();

export function ensureUiLanguageLoaded(lng) {
  const code = String(lng || 'en').split('-')[0].toLowerCase();
  if (code === 'en' || !LOCALE_LOADERS[code]) return Promise.resolve();
  if (i18n.hasResourceBundle(code, 'translation')) return Promise.resolve();
  if (inFlightLoads.has(code)) return inFlightLoads.get(code);

  const p = LOCALE_LOADERS[code]()
    .then((mod) => {
      const data = mod?.default || mod;
      if (data) {
        i18n.addResourceBundle(code, 'translation', data, true, true);
      }
    })
    .catch(() => {})
    .finally(() => {
      inFlightLoads.delete(code);
    });

  inFlightLoads.set(code, p);
  return p;
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: enTranslation },
    },
    fallbackLng: 'en',
    supportedLngs: ['en', 'de', 'fr', 'es', 'it', 'pt', 'ja'],
    debug: false,
    interpolation: {
      escapeValue: false,
    },
    react: {
      bindI18n: 'languageChanged loaded',
      bindI18nStore: 'added removed',
    },
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      convertDetectedLanguage: (lng) => lng.split('-')[0],
    },
  });

i18n.on('languageChanged', (lng) => {
  ensureUiLanguageLoaded(lng);
});

ensureUiLanguageLoaded(i18n.resolvedLanguage || i18n.language);

export default i18n;
