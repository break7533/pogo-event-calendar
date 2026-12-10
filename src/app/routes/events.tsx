import { EventsPage } from "../../pages/EventsPage.tsx";
import { pageMeta } from "../meta.ts";

export const meta = () => pageMeta("Events");

export default function Events() {
  return <EventsPage />;
}
