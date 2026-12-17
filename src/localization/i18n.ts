import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'react-native-localize';

import { localStorage } from '../core/storage/localStorage';
import en from './locales/en.json';
import es from './locales/es.json';
import hi from './locales/hi.json';
import ja from './locales/ja.json';
import kn from './locales/kn.json';
import ml from './locales/ml.json';
import ta from './locales/ta.json';
import te from './locales/te.json';
import zh from './locales/zh.json';

/**
 * Internationalization setup.
 *
 * Languages: English, Tamil, Hindi, Spanish, Malayalam, Telugu,
 * Kannada, Chinese (Simplified) and Japanese today. New ones can be
 * added by dropping in a locale file and registering it here — no
 * screen code changes needed.
 *
 * Language resolution order:
 *   1. the user's explicit in-app choice (persisted in MMKV)
 *   2. the account's server-side preference (applied after sign-in,
 *      so a partner's language follows their account across devices)
 *   3. the device language
 * Fallback is always English.
 */

export const SUPPORTED_LANGUAGES = [
  'en',
  'ta',
  'hi',
  'es',
  'ml',
  'kn',
  'te',
  'zh',
  'ja',
] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

/** Each language's name in its own script, for language pickers. */
export const LANGUAGE_NATIVE_LABELS: Record<SupportedLanguage, string> = {
  en: 'English',
  ta: 'தமிழ்',
  hi: 'हिन्दी',
  es: 'Español',
  ml: 'മലയാളം',
  te: 'తెలుగు',
  kn: 'ಕನ್ನಡ',
  zh: '中文',
  ja: '日本語',
};

const LANGUAGE_STORAGE_KEY = 'app.language';
const FALLBACK_LANGUAGE: SupportedLanguage = 'en';

/** 'ta-IN' | 'hi_Tamil' | 'es-MX' | 'EN' -> supported code (or fallback). */
export function normalizeLanguage(
  input: string | null | undefined,
): SupportedLanguage {
  if (!input) {
    return FALLBACK_LANGUAGE;
  }
  const primary = input.trim().toLowerCase().split(/[-_]/)[0] ?? '';
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(primary)
    ? (primary as SupportedLanguage)
    : FALLBACK_LANGUAGE;
}

/** The device's primary language, normalized. Safe in Jest/SSR. */
export function deviceLanguage(): SupportedLanguage {
  try {
    const locales = getLocales();
    return normalizeLanguage(locales?.[0]?.languageCode);
  } catch {
    return FALLBACK_LANGUAGE;
  }
}

/** Explicit in-app choice (a supported code), or null for "system". */
export function getExplicitLanguage(): SupportedLanguage | null {
  const stored = localStorage.getString(LANGUAGE_STORAGE_KEY);
  if (!stored || stored === 'system') {
    return null;
  }
  return normalizeLanguage(stored);
}

function resolveInitialLanguage(): SupportedLanguage {
  return getExplicitLanguage() ?? deviceLanguage();
}

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ta: { translation: ta },
    hi: { translation: hi },
    es: { translation: es },
    ml: { translation: ml },
    kn: { translation: kn },
    te: { translation: te },
    zh: { translation: zh },
    ja: { translation: ja },
  },
  lng: resolveInitialLanguage(),
  fallbackLng: FALLBACK_LANGUAGE,
  supportedLngs: [...SUPPORTED_LANGUAGES],
  interpolation: {
    // React Native has no HTML injection surface to escape for.
    escapeValue: false,
  },
  returnNull: false,
});

/**
 * Apply a concrete language: an explicit choice is persisted; 'system'
 * clears the choice and follows the device language.
 */
export function setLanguage(language: SupportedLanguage | 'system'): void {
  if (language === 'system') {
    localStorage.remove(LANGUAGE_STORAGE_KEY);
    void i18n.changeLanguage(deviceLanguage());
    return;
  }
  localStorage.setString(LANGUAGE_STORAGE_KEY, language);
  void i18n.changeLanguage(language);
}

/**
 * Apply the signed-in account's language preference from the server.
 * An explicit in-app choice always wins; this only steers the
 * "system"/unset case so each partner keeps their own language.
 */
export function applyServerLocale(locale: string | null | undefined): void {
  if (getExplicitLanguage() !== null) {
    return;
  }
  const normalized = normalizeLanguage(locale);
  if (normalized !== normalizeLanguage(i18n.language)) {
    void i18n.changeLanguage(normalized);
  }
}

/** The language currently in effect, normalized to a supported code. */
export function getEffectiveLanguage(): SupportedLanguage {
  return normalizeLanguage(i18n.language);
}

export default i18n;
