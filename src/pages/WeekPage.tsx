import { PageHeader } from "../components/common/PageHeader.tsx";
import { Highlights } from "../components/week/Highlights.tsx";
import { WeekAside } from "../components/week/WeekAside.tsx";
import { WeekHeader } from "../components/week/WeekHeader.tsx";
import { WeekTimeline } from "../components/week/WeekTimeline.tsx";
import type { Week } from "../content/schema/index.ts";
import styles from "./WeekPage.module.css";

/** "/" (latest week) and later "/weeks/:id". Top half (W2); the rest of the week comes in W3. */
export function WeekPage({ week }: { week: Week | null }) {
  if (!week) {
    return (
      <PageHeader
        kicker="This week"
        title="No briefing yet"
        lead="The first weekly briefing will appear here once it is published."
      />
    );
  }
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <WeekHeader week={week} />
      </div>
      <div className={styles.highlights}>
        <Highlights highlights={week.highlights} />
      </div>
      <div className={styles.aside}>
        <WeekAside week={week} />
      </div>
      <div className={styles.timeline}>
        <WeekTimeline week={week} />
      </div>
    </div>
  );
}
