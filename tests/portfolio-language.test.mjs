import React from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { LanguageProvider, useLanguage } from '../src/contexts/LanguageContext';
import Portfolio from '../src/app/portfolio/PortfolioClient';

vi.mock('lenis', () => ({ default: class { raf() {} destroy() {} } }));
vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} });
// Isolate shared chrome; the page and language state are real.
vi.mock('@/components/common/Header', () => ({ default: function Header() {
  const { setLang } = useLanguage();
  return React.createElement('nav', null, ...['nl', 'en'].map(locale => React.createElement('button', { key: locale, onClick: () => setLang(locale) }, locale)));
} }));
vi.mock('@/components/common/Footer', () => ({ default: () => null }));
vi.mock('@/components/common/BackToTop', () => ({ default: () => null }));
afterEach(() => { cleanup(); localStorage.clear(); document.documentElement.lang = 'nl-BE'; });

test('portfolio presents a bilingual first-party case and links to the real booking flow', () => {
  render(React.createElement(LanguageProvider, null, React.createElement(Portfolio)));
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('IntrICT.com: van eerste bezoek tot opvolging');
  expect(screen.getByText('Eigen project • Live')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'en' }));
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('IntrICT.com: from first visit to follow-up');
  expect(screen.getByText('In-house project • Live')).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'What we built' })).toBeTruthy();
  expect(screen.getByText(/client dashboard keeps messages and invoices/)).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Explore the website' }).getAttribute('href')).toBe('/');
  expect(screen.getByRole('link', { name: 'See the booking page' }).getAttribute('href')).toBe('/contact?mode=appointment');
  expect(screen.queryByText(/first client project/i)).toBeNull();
  expect(document.documentElement.lang).toBe('en');
  fireEvent.click(screen.getByRole('button', { name: 'nl' }));
  expect(screen.getByRole('heading', { name: 'Wat we hebben gebouwd' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Bekijk de boekingspagina' }).getAttribute('href')).toBe('/contact?mode=appointment');
});
