'use client';

import Link from 'next/link';
import { ArrowRight, CalendarDays, Globe2, LayoutDashboard } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import Header from '@/components/common/Header';
import Footer from '@/components/common/Footer';
import BackToTop from '@/components/common/BackToTop';

const copy = {
  nl: {
    label: 'Eigen project • Live',
    title: 'IntrICT.com: van eerste bezoek tot opvolging',
    intro: 'We bouwden onze eigen website als werkend voorbeeld van wat maatwerk kan doen: diensten uitleggen, een afspraak mogelijk maken en de opvolging op één plek houden.',
    challenge: 'De uitdaging',
    challengeText: 'Een bezoeker wil snel weten wat je doet en hoe die je kan bereiken. Zodra er contact is, wil je niet elke afspraak, elk bericht en elke factuur moeten terugzoeken in aparte tools.',
    built: 'Wat we hebben gebouwd',
    builtText: 'Een tweetalige website en een aparte omgeving voor de opvolging. Hieronder zie je hoe het publieke en private deel op elkaar aansluiten.',
    steps: [
      { title: 'Oriënteren', text: 'Bezoekers bekijken de diensten en lezen artikels in het Nederlands of Engels.' },
      { title: 'Afspreken', text: 'Via de contactpagina kan een bezoeker een beschikbaar moment kiezen voor een gesprek.' },
      { title: 'Opvolgen', text: 'Het klantendashboard bundelt berichten en facturen, apart van de publieke site.' },
    ],
    evidence: 'Zelf bekijken',
    evidenceText: 'De website en de boekingspagina zijn publiek. Het klantendashboard is afgeschermd.',
    publicSite: 'Bekijk de website',
    booking: 'Bekijk de boekingspagina',
    ctaTitle: 'Waar loopt jouw website vandaag vast?',
    ctaText: 'Vertel ons waar klanten afhaken of wat je nog manueel opvolgt. Dan bekijken we welke aanpassing het meeste verschil kan maken.',
    cta: 'Bespreek je project',
  },
  en: {
    label: 'In-house project • Live',
    title: 'IntrICT.com: from first visit to follow-up',
    intro: 'We built our own website as a working example of what custom development can do: explain services, let visitors book a meeting, and keep follow-up in one place.',
    challenge: 'The challenge',
    challengeText: 'Visitors want to know what you do and how to reach you. Once they get in touch, you shouldn’t have to look up every appointment, message and invoice in separate tools.',
    built: 'What we built',
    builtText: 'A bilingual website and a separate workspace for follow-up. Here’s how the public and private sides fit together.',
    steps: [
      { title: 'Explore', text: 'Visitors can explore services and read articles in Dutch or English.' },
      { title: 'Book', text: 'Visitors can choose an available time for a conversation from the contact page.' },
      { title: 'Follow up', text: 'The client dashboard keeps messages and invoices together, separate from the public site.' },
    ],
    evidence: 'See it for yourself',
    evidenceText: 'The website and booking page are public. The client dashboard is private.',
    publicSite: 'Explore the website',
    booking: 'See the booking page',
    ctaTitle: 'Where is your website getting in the way?',
    ctaText: 'Tell us where customers drop off or what you still follow up by hand. We’ll look at which change could make the biggest difference.',
    cta: 'Discuss your project',
  },
};

const stepIcons = [Globe2, CalendarDays, LayoutDashboard];
const primary = 'inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600';

export default function Portfolio() {
  const { lang } = useLanguage();
  const t = copy[lang];

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 via-blue-50 to-indigo-50">
      <Header />
      <main id="main-content">
        <section className="bg-slate-900 px-4 pb-20 pt-32 text-white sm:px-6">
          <div className="mx-auto max-w-5xl">
            <p className="mb-5 text-sm font-semibold text-blue-300">{t.label}</p>
            <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">{t.title}</h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-300">{t.intro}</p>
          </div>
        </section>

        <div className="mx-auto max-w-5xl space-y-12 px-4 py-14 sm:px-6 sm:py-20">
          <section aria-labelledby="case-challenge">
            <h2 id="case-challenge" className="text-2xl font-bold text-slate-900">{t.challenge}</h2>
            <p className="mt-3 max-w-3xl leading-relaxed text-slate-700">{t.challengeText}</p>
          </section>

          <section aria-labelledby="case-solution">
            <h2 id="case-solution" className="text-2xl font-bold text-slate-900">{t.built}</h2>
            <p className="mt-3 max-w-3xl leading-relaxed text-slate-700">{t.builtText}</p>
            <ol className="mt-6 grid gap-4 md:grid-cols-3">
              {t.steps.map((step, index) => {
                const Icon = stepIcons[index];
                return (
                  <li key={step.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="mb-5 flex items-center justify-between">
                      <Icon aria-hidden="true" size={24} className="text-blue-700" />
                      <span aria-hidden="true" className="font-mono text-sm text-slate-500">0{index + 1}</span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700">{step.text}</p>
                  </li>
                );
              })}
            </ol>
          </section>

          <section aria-labelledby="case-preview" className="rounded-2xl border border-blue-100 bg-blue-50 p-6 sm:p-8">
            <h2 id="case-preview" className="text-2xl font-bold text-slate-900">{t.evidence}</h2>
            <p className="mt-3 text-slate-700">{t.evidenceText}</p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Link href="/" className="font-semibold text-blue-800 underline underline-offset-4">{t.publicSite}</Link>
              <Link href="/contact?mode=appointment" className="font-semibold text-blue-800 underline underline-offset-4">{t.booking}</Link>
            </div>
          </section>

          <section aria-labelledby="case-contact" className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-slate-900 p-6 sm:p-8 md:flex-row md:items-center">
            <div>
              <h2 id="case-contact" className="text-2xl font-bold text-white">{t.ctaTitle}</h2>
              <p className="mt-3 max-w-xl leading-relaxed text-slate-300">{t.ctaText}</p>
            </div>
            <Link href="/contact" className={primary}>{t.cta}<ArrowRight size={16} aria-hidden="true" /></Link>
          </section>
        </div>
      </main>
      <Footer />
      <BackToTop />
    </div>
  );
}
