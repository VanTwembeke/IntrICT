import { describe, expect, it } from 'vitest';
import { findServicePage, servicePages } from '../src/data/service-pages.ts';
import sitemap from '../src/app/sitemap.ts';

describe('public service pages', () => {
  it('lists every dedicated service once in the sitemap without invented English alternates', () => {
    const routes = sitemap();
    for (const service of servicePages) {
      const match = routes.filter(({ url }) => url === `https://www.intrict.com/oplossingen/${service.slug}`);
      expect(match).toHaveLength(1);
      expect(match[0].alternates).toBeUndefined();
      expect(findServicePage(service.slug)?.prompt).toBe(service.prompt);
    }
  });

  it('rejects unknown and repeated service query values for contact prefill', () => {
    expect(findServicePage('unknown')).toBeUndefined();
    expect(findServicePage(undefined)).toBeUndefined();
    expect(findServicePage(['website-ontwikkeling', 'logo-en-branding'])).toBeUndefined();
  });
});
