'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { LanguageContext, useLanguage } from '@/contexts/LanguageContext';
import { translations, type Lang } from '@/i18n';

/** The URL, not a browser preference, determines the language of a blog page. */
export default function BlogLanguage({ lang, alternateHref, children }: {
  lang: Lang;
  alternateHref: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const preference = useLanguage();
  const htmlLang = lang === 'en' ? 'en' : 'nl-BE';
  useEffect(() => {
    document.documentElement.lang = htmlLang;
    return () => { document.documentElement.lang = preference.lang === 'en' ? 'en' : 'nl-BE'; };
  }, [htmlLang, preference.lang]);

  return (
    <LanguageContext.Provider value={{
      lang,
      t: translations[lang],
      setLang(next) {
        if (next === lang) return;
        preference.setLang(next);
        router.push(alternateHref);
      },
    }}>
      <div lang={htmlLang} data-page-language className="contents">{children}</div>
    </LanguageContext.Provider>
  );
}
