'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { translations, type Lang, type Translations } from '@/i18n';

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Translations;
}

export const LanguageContext = createContext<LanguageContextValue>({
  lang: 'nl',
  setLang: () => {},
  t: translations.nl,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('nl');

  useEffect(() => {
    try {
      const stored = localStorage.getItem('lang') as Lang | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (stored === 'nl' || stored === 'en') setLangState(stored);
    } catch { /* */ }
  }, []);

  // Follow the selected UI language after hydration; keep the server's NL default
  // for non-blog pages. Blog pages keep their language tied to their URL.
  useEffect(() => {
    if (!document.querySelector('[data-page-language]')) {
      document.documentElement.lang = lang === 'en' ? 'en' : 'nl-BE';
    }
  }, [lang]);

  const setLang = (l: Lang) => {
    setLangState(l);
    try { localStorage.setItem('lang', l); } catch { /* */ }
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: translations[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
