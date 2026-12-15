import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Check } from 'lucide-react';
import Header from '@/components/common/Header';
import Footer from '@/components/common/Footer';
import { findServicePage, servicePages } from '@/data/service-pages';

type Props = { params: Promise<{ slug: string }> };
const base = '/oplossingen';

export const dynamicParams = false;
export function generateStaticParams() {
  return servicePages.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const service = findServicePage((await params).slug);
  if (!service) notFound();
  const url = `${base}/${service.slug}`;
  return {
    title: service.name,
    description: service.summary,
    alternates: { canonical: url },
    openGraph: { title: service.title, description: service.summary, url, locale: 'nl_BE' },
  };
}

export default async function ServicePage({ params }: Props) {
  const service = findServicePage((await params).slug);
  if (!service) notFound();
  const contactUrl = `/contact?dienst=${service.slug}#contact-form`;

  return (
    <>
      <Header />
      <main id="main-content" lang="nl-BE">
        <section className="bg-slate-950 px-6 pb-16 pt-28 text-white sm:pt-36">
          <div className="mx-auto max-w-5xl">
            <Link href={base} className="inline-flex min-h-11 items-center text-sm font-semibold text-blue-200 hover:underline">Alle oplossingen</Link>
            <p className="mt-4 font-semibold text-blue-300">{service.name}</p>
            <h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">{service.title}</h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-300">{service.summary}</p>
            <Link href={contactUrl} className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 font-semibold hover:bg-blue-800">
              Bespreek je project <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>

        <div className="mx-auto grid max-w-5xl gap-6 px-6 py-14 md:grid-cols-2">
          <section aria-labelledby="scope" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 id="scope" className="text-2xl font-bold text-slate-900">Wat we kunnen doen</h2>
            <ul className="mt-5 space-y-3">
              {service.scope.map((item) => <li key={item} className="flex items-start gap-3 text-slate-700"><Check size={18} aria-hidden="true" className="mt-1 shrink-0 text-blue-700" />{item}</li>)}
            </ul>
          </section>
          <section aria-labelledby="example" className="rounded-2xl bg-blue-50 p-6 sm:p-8">
            <h2 id="example" className="text-2xl font-bold text-slate-900">Een voorbeeld</h2>
            <p className="mt-5 leading-relaxed text-slate-700">{service.example}</p>
          </section>
          <section aria-labelledby="cost" className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 md:col-span-2">
            <h2 id="cost" className="text-2xl font-bold text-slate-900">Wat bepaalt de prijs?</h2>
            <p className="mt-4 max-w-2xl leading-relaxed text-slate-700">{service.cost}</p>
            <Link href="/#pricing" className="mt-4 inline-flex min-h-11 items-center font-semibold text-blue-800 hover:underline">Bekijk het prijsoverzicht</Link>
          </section>
          <div className="flex flex-wrap gap-x-6 md:col-span-2">
            <Link href={`/blog/${service.slug}`} className="inline-flex min-h-11 items-center font-semibold text-blue-800 hover:underline">Lees het achtergrondartikel</Link>
            <Link href="/portfolio" className="inline-flex min-h-11 items-center font-semibold text-blue-800 hover:underline">Bekijk het portfolio</Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
