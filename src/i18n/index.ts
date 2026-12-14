import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import 'dayjs/locale/en';
import fr from '../locales/fr.json';
import en from '../locales/en.json';

export const SUPPORTED_LANGUAGES = ['fr', 'en'] as const;
export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const LANGUAGE_STORAGE_KEY = 'admin_language';
const DEFAULT_LANGUAGE: AppLanguage = 'fr';

function readStoredLanguage(): AppLanguage {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored && (SUPPORTED_LANGUAGES as readonly string[]).includes(stored)) {
      return stored as AppLanguage;
    }
  } catch {
    // localStorage unavailable: fall back to default
  }
  return DEFAULT_LANGUAGE;
}

function applySideEffects(lng: string) {
  const lang: AppLanguage = lng === 'en' ? 'en' : 'fr';
  dayjs.locale(lang);
  document.documentElement.lang = lang;
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // ignore
  }
}

const initialLanguage = readStoredLanguage();

i18n.use(initReactI18next).init({
  resources: {
    fr: { translation: fr },
    en: { translation: en },
  },
  lng: initialLanguage,
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: SUPPORTED_LANGUAGES as unknown as string[],
  interpolation: { escapeValue: false },
  returnNull: false,
});

applySideEffects(initialLanguage);
i18n.on('languageChanged', applySideEffects);

/** Current UI language ('fr' | 'en'), safe to call outside React. */
export function currentLanguage(): AppLanguage {
  return i18n.resolvedLanguage === 'en' ? 'en' : 'fr';
}

/** BCP-47 locale for Intl / toLocaleString calls. */
export function currentLocale(): string {
  return currentLanguage() === 'en' ? 'en-GB' : 'fr-FR';
}

export default i18n;
