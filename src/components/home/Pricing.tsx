'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Check, ArrowRight, Clock, Zap, Star,
  Globe, Lightbulb, Sparkles, GraduationCap,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Package } from '@/lib/types';
import PackageRequestModal, { type PackageInfo } from './PackageRequestModal';

// ─── Icon mapping per package name ───────────────────────────────────────────

const ICON: Record<string, React.ReactNode> = {
  'Basic':                  <Clock size={20} />,
  'Standard':               <Zap size={20} />,
  'Premium':                <Star size={20} />,
  'Website Lancering':      <Globe size={20} />,
  'Strategisch ICT-Advies': <Lightbulb size={20} />,
  'AI-Infosessie':          <Sparkles size={20} />,
  'ICT-Workshop':           <GraduationCap size={20} />,
};

// ─── Color palette ────────────────────────────────────────────────────────────

const COLORS: Record<string, { iconBg: string; check: string }> = {
  blue:   { iconBg: 'bg-blue-100 text-blue-600',   check: 'text-blue-500' },
  purple: { iconBg: 'bg-purple-100 text-purple-600', check: 'text-purple-500' },
  indigo: { iconBg: 'bg-indigo-100 text-indigo-600', check: 'text-indigo-500' },
  green:  { iconBg: 'bg-green-100 text-green-600',  check: 'text-green-500' },
  orange: { iconBg: 'bg-orange-100 text-orange-600', check: 'text-orange-500' },
};

const safeColor = (c: string) => COLORS[c] ?? COLORS.blue;

interface PricingProps {
  monthlyPackages: Package[];
  oneTimePackages: Package[];
}

const guideIcons = [Globe, Lightbulb, Clock];
const cardRows = 'grid grid-rows-[auto_auto_auto_1fr_auto] gap-y-4 rounded-2xl border p-6 shadow-sm';

export default function Pricing({ monthlyPackages, oneTimePackages }: PricingProps) {
  const { t, lang } = useLanguage();
  const p = t.pricing;
  const [tab, setTab] = useState<'monthly' | 'onetime'>('monthly');
  const [activePkg, setActivePkg] = useState<PackageInfo | null>(null);
  const hasMonthly = monthlyPackages.length > 0;
  const hasOneTime = oneTimePackages.length > 0;
  const hasPackages = hasMonthly || hasOneTime;
  const isMonthly = hasMonthly && (!hasOneTime || tab === 'monthly');
  const packages = isMonthly ? monthlyPackages : oneTimePackages;
  const locale = lang === 'en' ? 'en-BE' : 'nl-BE';
  const currency = new Intl.NumberFormat(locale, {
    style: 'currency', currency: 'EUR', minimumFractionDigits: 0,
  });

  return (
    <section id="pricing" lang={lang === 'en' ? 'en' : 'nl-BE'} aria-labelledby="pricing-heading" className="scroll-mt-24 bg-slate-50 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <header className="mx-auto mb-10 max-w-2xl text-center">
          <span className="mb-4 inline-block rounded-full bg-blue-100 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-blue-800">{p.badge}</span>
          <h2 id="pricing-heading" className="mb-4 text-4xl font-bold leading-tight text-slate-900 md:text-5xl">{p.heading}</h2>
          <p className="text-lg leading-relaxed text-slate-600">{p.subtitle}</p>
        </header>

        {hasPackages && (
          <div className="mx-auto mb-6 flex w-fit flex-wrap justify-center gap-1 rounded-2xl bg-slate-200 p-1" role="group" aria-label={p.badge}>
            {([['monthly', p.tabMonthly], ['onetime', p.tabOneTime]] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                disabled={key === 'monthly' ? !hasMonthly : !hasOneTime}
                aria-pressed={key === 'monthly' ? isMonthly : !isMonthly}
                aria-controls="pricing-offers"
                onClick={() => setTab(key)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${(key === 'monthly' ? isMonthly : !isMonthly) ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-700 hover:bg-slate-100'}`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <div id="pricing-offers">
          <p className="mx-auto mb-6 max-w-2xl text-center text-sm text-slate-600">
            {hasPackages ? (isMonthly ? p.monthlySubtitle : p.oneTimeSubtitle) : p.guideIntro}
          </p>
          {hasPackages ? (
            <div className={`grid auto-rows-fr grid-cols-1 gap-5 sm:auto-rows-auto sm:grid-cols-2 ${isMonthly ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}>
              {packages.map((pkg) => {
                const c = safeColor(pkg.color);
                return (
                  <article
                    key={pkg.id}
                    className={`${cardRows} sm:row-span-5 sm:grid-rows-subgrid ${pkg.highlight ? 'border-blue-700 bg-linear-to-br from-blue-700 to-indigo-800 text-white shadow-blue-200' : 'border-slate-200 bg-white text-slate-900'}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span aria-hidden="true" className={`rounded-xl p-2.5 ${pkg.highlight ? 'bg-white/20 text-white' : c.iconBg}`}>{ICON[pkg.name] ?? <Globe size={20} />}</span>
                      {pkg.highlight && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-950">{p.popular}</span>}
                    </div>
                    <div>
                      <h3 className="mb-2 text-xl font-bold">{pkg.name}</h3>
                      <p className="flex flex-wrap items-baseline gap-x-1.5">
                        <span className="text-3xl font-bold tabular-nums">{currency.format(pkg.price)}</span>
                        <span className={`text-sm ${pkg.highlight ? 'text-blue-100' : 'text-slate-600'}`}>{isMonthly ? p.perMonth : p.oneTime}</span>
                      </p>
                    </div>
                    <p className={`text-sm leading-relaxed ${pkg.highlight ? 'text-blue-50' : 'text-slate-600'}`}>{pkg.description}</p>
                    <ul className="space-y-2.5">
                      {pkg.features.map((feature) => (
                        <li key={feature} className={`flex items-start gap-2 text-sm ${pkg.highlight ? 'text-blue-50' : 'text-slate-700'}`}>
                          <Check size={15} aria-hidden="true" className={`mt-0.5 shrink-0 ${pkg.highlight ? 'text-blue-100' : c.check}`} />
                          {feature}
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      aria-label={`${p.cta} ${pkg.name}`}
                      onClick={() => setActivePkg({ name: pkg.name, price: pkg.price, billing_interval: pkg.billing_interval })}
                      className={`flex min-h-11 items-center justify-center gap-2 self-end rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${pkg.highlight ? 'bg-white text-blue-800 hover:bg-blue-50' : 'bg-slate-900 text-white hover:bg-slate-700'}`}
                    >
                      {p.cta} <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="grid auto-rows-fr gap-5 lg:auto-rows-auto lg:grid-cols-3">
              {p.guide.map((option, index) => {
                const Icon = guideIcons[index] ?? Globe;
                return (
                  <article key={option.title} className={`${cardRows} border-slate-200 bg-white text-slate-900 lg:row-span-5 lg:grid-rows-subgrid`}>
                    <span aria-hidden="true" className="w-fit rounded-xl bg-blue-100 p-2.5 text-blue-800"><Icon size={20} /></span>
                    <div>
                      <h3 className="mb-1 text-xl font-bold">{option.title}</h3>
                      <p className="text-sm font-semibold text-blue-800">{option.model}</p>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-700">{option.description}</p>
                    <p className="border-t border-slate-200 pt-4 text-sm leading-relaxed text-slate-600"><strong>{p.costDrivers}:</strong> {option.drivers}</p>
                    <Link href="/contact" aria-label={`${p.guideCta}: ${option.title}`} className="flex min-h-11 items-center justify-center gap-2 self-end rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700">
                      {p.guideCta} <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
          {hasPackages && <p className="mt-4 text-center text-sm text-slate-600">{p.vatNote}</p>}
        </div>

        <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-bold text-slate-900">{p.contactHeading}</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{p.contactSubtitle}</p>
          </div>
          <Link href="/contact" className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-xl px-2 font-semibold text-blue-800 hover:underline sm:self-auto">
            {p.contactCta} <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
      <PackageRequestModal pkg={activePkg} onClose={() => setActivePkg(null)} />
    </section>
  );
}
