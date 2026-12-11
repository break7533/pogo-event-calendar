import { newsEntries } from "../../content/aggregate.ts";
import { readWeeks } from "../../content/load.server.ts";
import { latestPublished } from "../../content/weeks.ts";
import { NewsPage } from "../../pages/NewsPage.tsx";
import { pageMeta } from "../meta.ts";
import type { Route } from "./+types/news";

/** Build time: every published week's news, merged; items that became events are left out (W5). */
export async function loader() {
  const weeks = await readWeeks();
  return { items: newsEntries(weeks), latestId: latestPublished(weeks)?.id ?? null };
}

export const meta = () => pageMeta("News");

export default function News({ loaderData }: Route.ComponentProps) {
  return <NewsPage items={loaderData.items} latestId={loaderData.latestId} />;
}
