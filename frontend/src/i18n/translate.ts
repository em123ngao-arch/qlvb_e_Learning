import { useEffect, useState } from 'react';
import vi from './vi.json';
import en from './en.json';

export type SupportedLanguage = 'vi' | 'en';

const DICTIONARIES: Record<SupportedLanguage, Record<string, unknown>> = { vi, en };

function getStoredLang(): SupportedLanguage {
  if (typeof window === 'undefined') return 'vi';
  return localStorage.getItem('elearning_lang') === 'en' ? 'en' : 'vi';
}

function resolveKey(dict: Record<string, unknown>, path: string): string | null {
  const parts = path.split('.');
  let current: unknown = dict;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return null;
    }
  }
  return typeof current === 'string' ? current : null;
}

export function t(key: string, params?: Record<string, string | number>, lang?: SupportedLanguage): string {
  const activeLang = lang || getStoredLang();
  const raw = resolveKey(DICTIONARIES[activeLang], key) ?? resolveKey(DICTIONARIES.vi, key) ?? key;
  if (!params) return raw;
  return raw.replace(/\{\{(\w+)\}\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{{${k}}}`));
}

export function setLanguage(lang: SupportedLanguage): void {
  localStorage.setItem('elearning_lang', lang);
  window.dispatchEvent(new Event('elearning_lang_changed'));
}

export function useTranslation() {
  const [currentLang, setCurrentLang] = useState<SupportedLanguage>(getStoredLang);

  useEffect(() => {
    const onLangChange = () => setCurrentLang(getStoredLang());
    window.addEventListener('elearning_lang_changed', onLangChange);
    window.addEventListener('storage', onLangChange);
    return () => {
      window.removeEventListener('elearning_lang_changed', onLangChange);
      window.removeEventListener('storage', onLangChange);
    };
  }, []);

  return {
    currentLang,
    setLanguage,
    t: (key: string, params?: Record<string, string | number>) => t(key, params, currentLang),
  };
}
