import BlogArchivePage, { archiveMetadata } from '@/app/blog/BlogArchivePage';

export const metadata = archiveMetadata('en');

export default function EnglishBlogPage() {
  return <BlogArchivePage lang="en" />;
}
