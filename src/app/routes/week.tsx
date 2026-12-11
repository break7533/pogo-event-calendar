import { data } from "react-router";
import { readWeeks } from "../../content/load.server.ts";
import { weekView } from "../../content/weeks.ts";
import { formatPeriod } from "../../lib/time/index.ts";
import { WeekPage } from "../../pages/WeekPage.tsx";
import { pageMeta } from "../meta.ts";
import type { Route } from "./+types/week";

/** /weeks/:weekId, prerendered for every published week (react-router.config.ts). */
export async function loader({ params }: Route.LoaderArgs) {
  const view = weekView(await readWeeks(), params.weekId);
  if (!view) throw data("Week not found", { status: 404 });
  return { view };
}

export const meta: Route.MetaFunction = ({ loaderData }) => {
  const week = loaderData?.view.week;
  return week ? pageMeta(`Week ${formatPeriod(week.startsOn, week.endsOn, { compact: true })}`, week.intro) : pageMeta("Week not found");
};

export default function WeekRoute({ loaderData }: Route.ComponentProps) {
  return <WeekPage {...loaderData.view} />;
}
