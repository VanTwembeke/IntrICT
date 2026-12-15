'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

const copy = {
  nl: {
    label: 'Eigen project',
    heading: 'Een website die ook achter de schermen werkt',
    body: 'IntrICT.com combineert een tweetalige website met online afspraken en een klantendashboard voor berichten en facturen.',
    link: 'Bekijk hoe het is opgebouwd',
  },
  en: {
    label: 'In-house project',
    heading: 'A website that works behind the scenes, too',
    body: 'IntrICT.com combines a bilingual website with online booking and a client dashboard for messages and invoices.',
    link: 'See how we built it',
  },
};

export default function PortfolioHighlight() {
  const { lang } = useLanguage();
  const t = copy[lang];
  return (
    <section aria-labelledby="home-case-heading" className="px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-3xl bg-slate-900 p-7 text-white sm:p-10 md:flex-row md:items-center">
        <div>
          <p className="text-sm font-semibold text-blue-300">{t.label}</p>
          <h2 id="home-case-heading" className="mt-2 text-2xl font-bold sm:text-3xl">{t.heading}</h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-slate-300">{t.body}</p>
        </div>
        <Link href="/portfolio" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-300">
          {t.link}<ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
