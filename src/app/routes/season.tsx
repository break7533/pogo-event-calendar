import { SeasonPage } from "../../pages/SeasonPage.tsx";
import { pageMeta } from "../meta.ts";

export const meta = () => pageMeta("Season");

export default function Season() {
  return <SeasonPage />;
}
