import { readSeasons, readWeeks } from "../../content/load.server.ts";
import { getActiveSeason } from "../../content/seasons.ts";
import { latestPublished } from "../../content/weeks.ts";
import { SeasonPage } from "../../pages/SeasonPage.tsx";
import { pageMeta } from "../meta.ts";
import type { Route } from "./+types/season";

/** Build time: every season, the one active now (until the viewer's date takes over), and the briefing's detected season. */
export async function loader() {
  const seasons = await readSeasons();
  const latest = latestPublished(await readWeeks());
  const detected = latest?.season.detected?.find((item) => item.id === latest.season.currentSeasonId) ?? null;
  return { seasons, activeId: getActiveSeason(seasons, "Etc/UTC", Date.now())?.id ?? null, detected };
}

export const meta = () => pageMeta("Season");

export default function SeasonRoute({ loaderData }: Route.ComponentProps) {
  return <SeasonPage seasons={loaderData.seasons} seasonId={loaderData.activeId} byDate detected={loaderData.detected} />;
}
