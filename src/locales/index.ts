import type { Language } from '../types/academic';
import { ar, type LocaleDict } from './ar';
import { en } from './en';
import { fr } from './fr';

export const LOCALES: Record<Language, LocaleDict> = {
  ar,
  en,
  fr,
};

export const LANGUAGE_OPTIONS: { code: Language; label: string; short: string }[] = [
  { code: 'ar', label: 'العربية', short: 'AR' },
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'fr', label: 'Français', short: 'FR' },
];

export function getLocale(lang: Language): LocaleDict {
  return LOCALES[lang] || ar;
}

export function isRtlLanguage(lang: Language): boolean {
  return lang === 'ar';
}

export type { LocaleDict };
