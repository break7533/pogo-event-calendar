import { PageHeader } from "../components/common/PageHeader.tsx";

/** "/" (latest week) and later "/weeks/:id". Content arrives in W2–W3. */
export function WeekPage() {
  return (
    <PageHeader
      kicker="This week"
      title="Weekly briefing"
      lead="Events, raids, deadlines and priorities for the Sunday-to-Sunday week will appear here."
    />
  );
}
