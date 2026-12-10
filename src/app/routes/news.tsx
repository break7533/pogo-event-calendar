import { NewsPage } from "../../pages/NewsPage.tsx";
import { pageMeta } from "../meta.ts";

export const meta = () => pageMeta("News");

export default function News() {
  return <NewsPage />;
}
