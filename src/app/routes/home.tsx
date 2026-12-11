import { readWeeks } from "../../content/load.server.ts";
import { weekView } from "../../content/weeks.ts";
import { WeekPage } from "../../pages/WeekPage.tsx";
import { pageMeta } from "../meta.ts";
import type { Route } from "./+types/home";

/** Runs at build time (prerender): the latest published week goes into the static HTML. */
export async function loader() {
  return { view: weekView(await readWeeks()) };
}

export const meta: Route.MetaFunction = ({ loaderData }) => pageMeta("This week", loaderData?.view?.week.intro);

export default function Home({ loaderData }: Route.ComponentProps) {
  const { view } = loaderData;
  return view ? <WeekPage {...view} /> : <WeekPage week={null} />;
}
