import { WeekPage } from "../../pages/WeekPage.tsx";
import { pageMeta } from "../meta.ts";

export const meta = () => pageMeta("This week");

export default function Home() {
  return <WeekPage />;
}
