import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { AppLanguage, UI_COPY } from '../i18n/translations';

const LANG_STORAGE_KEY = 'pixeldrop_lang_v1';

interface LanguageContextValue {
  lang: AppLanguage;
  isArabic: boolean;
  setLang: (lang: AppLanguage) => void;
  toggleLang: () => void;
  t: typeof UI_COPY.en | typeof UI_COPY.ar;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function detectInitialLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const urlLang = new URLSearchParams(window.location.search).get('lang')?.toLowerCase();
    if (urlLang === 'ar' || urlLang === 'en') {
      return urlLang;
    }
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'ar' || saved === 'en') {
      return saved;
    }
  } catch {
    // Ignore storage/URL access issues
  }
  return 'en';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLanguage>(detectInitialLanguage);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'ar' ? 'en' : 'ar');
  }, [lang, setLang]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      isArabic: lang === 'ar',
      setLang,
      toggleLang,
      t: UI_COPY[lang],
    }),
    [lang, setLang, toggleLang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: 'en',
      isArabic: false,
      setLang: () => undefined,
      toggleLang: () => undefined,
      t: UI_COPY.en,
    };
  }
  return ctx;
}
