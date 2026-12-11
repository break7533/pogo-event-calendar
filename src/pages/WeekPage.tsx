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
import type { WeekRef } from "../content/weeks.ts";
import styles from "./WeekPage.module.css";

type Props = {
  week: Week | null;
  previous?: WeekRef | null;
  next?: WeekRef | null;
  /** Only the latest week gets live labels and the stale notice. */
  isLatest?: boolean;
  /** Items new since the previous week. */
  newIds?: readonly string[];
};

/** "/" (latest week) and "/weeks/:id": the whole briefing (W2–W4). */
export function WeekPage({ week, previous = null, next = null, isLatest = true, newIds = [] }: Props) {
  if (!week) {
    return (
      <PageHeader
        kicker="This week"
        title="No briefing yet"
        lead="The first weekly briefing will appear here once it is published."
      />
    );
  }
  return <WeekContent week={week} previous={previous} next={next} isLatest={isLatest} newIds={newIds} />;
}

function WeekContent({ week, previous, next, isLatest, newIds }: Required<Props> & { week: Week }) {
  const shared = sharedVerification(week);
  const items = useMemo(
    () => ({
      sources: new Map(week.sources.map((source) => [source.id, source])),
      showVerification: shared === null,
      live: isLatest,
      newIds: new Set(newIds),
    }),
    [week.sources, shared, isLatest, newIds],
  );
  return (
    <ItemContext value={items}>
      <div className={styles.page}>
        <div className={styles.header}>
          <WeekHeader week={week} previous={previous} next={next} isLatest={isLatest} />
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
