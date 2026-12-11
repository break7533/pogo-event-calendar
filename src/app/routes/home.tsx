import { readWeeks } from "../../content/load.server.ts";
import { latestPublished } from "../../content/weeks.ts";
import { WeekPage } from "../../pages/WeekPage.tsx";
import { pageMeta } from "../meta.ts";
import type { Route } from "./+types/home";

/** Runs at build time (prerender): the latest published week goes into the static HTML. */
export async function loader() {
  return { week: latestPublished(await readWeeks()) };
}

export const meta: Route.MetaFunction = ({ loaderData }) => pageMeta("This week", loaderData?.week?.intro);

export default function Home({ loaderData }: Route.ComponentProps) {
  return <WeekPage week={loaderData.week} />;
}
