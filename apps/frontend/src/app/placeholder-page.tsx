import { EmptyState, PageHeader } from '../shared/ui';

/** Temporary page until the feature is built. */
export function PlaceholderPage({ title }: { title: string }) {
  return (
    <>
      <PageHeader title={title} />
      <EmptyState title="Coming soon" description="This page is not built yet." />
    </>
  );
}
