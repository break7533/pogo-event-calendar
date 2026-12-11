import { data, useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";
import { readSeasons } from "../../content/load.server.ts";
import { SeasonPage } from "../../pages/SeasonPage.tsx";
import { pageMeta } from "../meta.ts";

// Types are declared here, not generated (+types): routes.ts registers this route only when a
// season file exists, and typegen skips unregistered routes.

/** /seasons/:seasonId, prerendered per season file; the page uses that season's palette. */
export async function loader({ params }: LoaderFunctionArgs) {
  const season = (await readSeasons()).find((item) => item.id === params.seasonId);
  if (!season) throw data("Season not found", { status: 404 });
  return { season, seasonId: season.id };
}

export const meta: MetaFunction<typeof loader> = ({ loaderData: loaded }) => pageMeta(loaded?.season.name ?? "Season not found");

export default function SeasonDetail() {
  const { season } = useLoaderData<typeof loader>();
  return <SeasonPage seasons={[season]} seasonId={season.id} />;
}
