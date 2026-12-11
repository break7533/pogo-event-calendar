import { data, useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";
import { readSeasons, readWeeks } from "../../content/load.server.ts";
import { weekSeasonId } from "../../content/seasons.ts";
import { weekView } from "../../content/weeks.ts";
import { formatPeriod } from "../../lib/time/index.ts";
import { WeekPage } from "../../pages/WeekPage.tsx";
import { pageMeta } from "../meta.ts";

// Types are declared here, not generated (+types): routes.ts registers this route only when a
// published week exists, and typegen skips unregistered routes.

/** /weeks/:weekId, prerendered for every published week (react-router.config.ts). */
export async function loader({ params }: LoaderFunctionArgs) {
  const view = weekView(await readWeeks(), params.weekId);
  if (!view) throw data("Week not found", { status: 404 });
  const seasonId = weekSeasonId(view.week, await readSeasons());
  if (import.meta.env.DEV && view.week.season.currentSeasonId && !seasonId) {
    console.warn(`GO Field Guide: week ${view.week.id} names season "${view.week.season.currentSeasonId}", which has no file in content/seasons/; using the neutral palette.`);
  }
  // `seasonId` pins this page's palette to the week's own season (spec §9.7), or neutral.
  return { view, seasonId };
}

export const meta: MetaFunction<typeof loader> = ({ loaderData: loaded }) => {
  const week = loaded?.view.week;
  return week ? pageMeta(`Week ${formatPeriod(week.startsOn, week.endsOn, { compact: true })}`, week.intro) : pageMeta("Week not found");
};

export default function WeekRoute() {
  const { view } = useLoaderData<typeof loader>();
  return <WeekPage {...view} />;
}
