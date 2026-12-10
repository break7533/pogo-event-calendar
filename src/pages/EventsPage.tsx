import { PageHeader } from "../components/common/PageHeader.tsx";

/** "/events". Content arrives in W5. */
export function EventsPage() {
  return (
    <PageHeader
      kicker="Events"
      title="Event calendar"
      lead="Every event from every briefing, by month, with filters for category and status, will appear here."
    />
  );
}
