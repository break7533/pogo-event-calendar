import { useMemo } from "react";
import { PageHeader } from "../components/common/PageHeader.tsx";
import { ItemContext } from "../components/events/context.ts";
import { Highlights } from "../components/week/Highlights.tsx";
import { WeekAside } from "../components/week/WeekAside.tsx";
import { WeekHeader } from "../components/week/WeekHeader.tsx";
import {
  sharedVerification,
  VerificationNotice,
  WeekComingSoon,
  WeekEvents,
  WeekPasses,
  WeekPriorities,
  WeekRotations,
  WeekSourcesNotes,
} from "../components/week/WeekSections.tsx";
import { WeekTimeline } from "../components/week/WeekTimeline.tsx";
import type { Week } from "../content/schema/index.ts";
import styles from "./WeekPage.module.css";

/** "/" (latest week) and later "/weeks/:id": the whole briefing (W2, W3). */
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
  return <WeekContent week={week} />;
}

function WeekContent({ week }: { week: Week }) {
  const shared = sharedVerification(week);
  const items = useMemo(
    () => ({ sources: new Map(week.sources.map((source) => [source.id, source])), showVerification: shared === null }),
    [week.sources, shared],
  );
  return (
    <ItemContext value={items}>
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
        <div className={styles.rest}>
          {shared ? <VerificationNotice level={shared} /> : null}
          <WeekEvents week={week} />
          <WeekRotations week={week} />
          <WeekPasses week={week} />
          <WeekPriorities week={week} />
          <WeekComingSoon week={week} />
          <WeekSourcesNotes week={week} />
        </div>
      </div>
    </ItemContext>
  );
}
