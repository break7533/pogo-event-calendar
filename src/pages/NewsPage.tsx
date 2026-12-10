import { PageHeader } from "../components/common/PageHeader.tsx";

/** "/news". Content arrives in W5. */
export function NewsPage() {
  return (
    <PageHeader
      kicker="News"
      title="Coming soon"
      lead="Announced events with dates, and those with dates or details still pending, will appear here."
    />
  );
}
