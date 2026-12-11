import { calendarEntries } from "../../content/aggregate.ts";
import { readWeeks } from "../../content/load.server.ts";
import { latestPublished } from "../../content/weeks.ts";
import { EventsPage } from "../../pages/EventsPage.tsx";
import { pageMeta } from "../meta.ts";
import type { Route } from "./+types/events";

/** Build time: every published week's events and dated news, merged (W5). */
export async function loader() {
  const weeks = await readWeeks();
  return { entries: calendarEntries(weeks), latestId: latestPublished(weeks)?.id ?? null };
}

export const meta = () => pageMeta("Events");

export default function Events({ loaderData }: Route.ComponentProps) {
  return <EventsPage entries={loaderData.entries} latestId={loaderData.latestId} />;
}
