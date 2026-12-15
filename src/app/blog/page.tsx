import BlogArchivePage, { archiveMetadata } from './BlogArchivePage';

export const metadata = archiveMetadata('nl');

export default function BlogPage() {
  return <BlogArchivePage lang="nl" />;
}
