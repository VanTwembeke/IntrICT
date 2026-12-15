import { expect, test } from 'vitest';
import history from './fixtures/blog-publication-history.json';
import { blogPostsNl, blogPostsEn, getAllBlogPosts } from '../src/lib/blog-api';

const all = [...blogPostsNl, ...blogPostsEn];
const findPost = (slug) => all.find(post => post.slug === slug);
const archiveEnd = '2026-12-14';

test('the authorized archive is one bilingual edition per Monday, from 10 August to 14 December', () => {
  const nl = blogPostsNl.filter(post => post.publishedAt <= archiveEnd).sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
  const en = blogPostsEn.filter(post => post.publishedAt <= archiveEnd);
  expect(nl).toHaveLength(19);
  expect(en).toHaveLength(19);
  for (const [index, post] of nl.entries()) {
    const expected = new Date(Date.UTC(2026, 7, 10 + index * 7)).toISOString().slice(0, 10);
    expect(post.publishedAt, post.slug).toBe(expected);
    const translation = en.find(entry => entry.slug === post.translationSlug);
    expect(translation?.publishedAt).toBe(post.publishedAt);
    expect(translation?.translationSlug).toBe(post.slug);
  }
  expect(nl.at(-1)?.publishedAt).toBe(archiveEnd);
});

test('recorded first publication dates survive redistribution and show in both locales', async () => {
  for (const snapshot of history) {
    const post = findPost(snapshot.slug);
    expect(post, snapshot.slug).toBeTruthy();
    expect(post.originalPublishedAt ?? post.publishedAt, snapshot.slug).toBe(snapshot.publishedAt);
    expect(post.translationSlug).toBe(snapshot.translationSlug);
    expect(post.updatedAt >= (post.originalPublishedAt ?? post.publishedAt)).toBe(true);
  }
  for (const locale of ['nl', 'en']) {
    const metadata = await getAllBlogPosts(locale);
    const expected = [...(locale === 'nl' ? blogPostsNl : blogPostsEn)].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    expect(metadata.map(p => p.slug)).toEqual(expected.map(p => p.slug));
    for (const post of metadata) expect(post.originalPublishedAt).toBe(findPost(post.slug).originalPublishedAt);
  }
});

for (const [originalDate, image, nl, en] of [
  ['2026-10-16', 'contact-form-clear-safe.webp', 'contactformulier-kmo-veilig-toegankelijk', 'contact-forms-sme-safe-accessible'],
  ['2026-10-19', 'native-popover.webp', 'native-popover-kmo-website', 'native-popovers-sme-website'],
  ['2026-10-26', 'image-loading-order.webp', 'afbeeldingen-kmo-website-laadvolgorde', 'sme-website-image-loading-order'],
]) test(`the ${nl} pair retains its real publication date, edits and unique artwork`, () => {
  const pair = [findPost(nl), findPost(en)];
  expect(pair[0]?.translationSlug).toBe(en);
  expect(pair[1]?.translationSlug).toBe(nl);
  for (const post of pair) {
    expect(post.originalPublishedAt ?? post.publishedAt).toBe(originalDate);
    expect(post.updatedAt).toBe(originalDate);
    expect(post.image).toBe('/images/blog/' + image);
  }
  expect(all.filter(post => post.image === pair[0].image).map(post => post.slug).sort()).toEqual([nl, en].sort());
});
