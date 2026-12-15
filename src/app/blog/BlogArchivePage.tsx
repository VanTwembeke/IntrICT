import type { Metadata } from 'next';
import type { Lang } from '@/i18n';
import BlogClient from './BlogClient';
import BlogLanguage from './BlogLanguage';

const site = 'https://www.intrict.com';
export const archives = { nl: '/blog', en: '/en/blog' } as const;

const copy = {
  nl: {
    title: 'Blog — Inzichten over Web, AI & Digitale Strategie',
    description: 'Praktische artikelen van IntrICT over webontwikkeling, AI, SEO en digitale strategie voor Belgische en Nederlandse ondernemers.',
  },
  en: {
    title: 'Blog — Web Development, AI & Digital Strategy',
    description: 'Practical IntrICT guides to web development, AI, search and digital strategy for small businesses.',
  },
};

export function archiveMetadata(lang: Lang): Metadata {
  return {
    ...copy[lang],
    alternates: {
      canonical: archives[lang],
      languages: { 'nl-BE': archives.nl, en: archives.en, 'x-default': archives.nl },
    },
    openGraph: {
      ...copy[lang],
      type: 'website',
      url: site + archives[lang],
      locale: lang === 'en' ? 'en' : 'nl_BE',
      images: [{ url: site + '/og-image.jpg', width: 1200, height: 630, alt: 'IntrICT Blog' }],
    },
  };
}

export default function BlogArchivePage({ lang }: { lang: Lang }) {
  const url = site + archives[lang];
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': url,
    url,
    name: 'IntrICT Blog',
    description: copy[lang].description,
    publisher: { '@id': site + '/#organization' },
    inLanguage: lang === 'en' ? 'en' : 'nl-BE',
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <BlogLanguage lang={lang} alternateHref={archives[lang === 'en' ? 'nl' : 'en']}>
        <BlogClient />
      </BlogLanguage>
    </>
  );
}
