import type { Deadline, Week } from "../../content/schema/index.ts";
import { formatTimePoint, startEdge } from "../../lib/time/index.ts";
import { deadlinePassed } from "../../content/live.ts";
import { Disclosure } from "../common/Disclosure.tsx";
import { useViewerTimeZone } from "../common/useViewerTimeZone.ts";
import { useLiveClock } from "../events/context.ts";
import styles from "./WeekAside.module.css";

const KIND_LABELS: Record<Deadline["kind"], string> = {
  ends: "Ends",
  "claim-by": "Claim by",
  "evolve-by": "Evolve by",
  expires: "Expires",
  "last-chance": "Last chance",
};

/** Sort key: the deadline's moment in UTC; unknown dates last. Only the order depends on it. */
const sortKey = (deadline: Deadline) => startEdge(deadline.at, "Etc/UTC") ?? Number.POSITIVE_INFINITY;

function DeadlineItem({ deadline, passed }: { deadline: Deadline; passed: boolean }) {
  const zone = useViewerTimeZone();
  const when = formatTimePoint(deadline.at, zone ? { zone } : {});
  return (
    <li className={`${styles.deadline} ${passed ? styles.passed : ""}`}>
      <span className={styles.top}>
        <time
          className={styles.when}
          {...(when.dateTime ? { dateTime: when.dateTime } : {})}
          {...(when.original ? { title: `Source time: ${when.original}` } : {})}
        >
          {when.text}
        </time>
        <span className={styles.kind}>{passed ? `Passed · ${KIND_LABELS[deadline.kind]}` : KIND_LABELS[deadline.kind]}</span>
      </span>
      <span className={styles.label}>{deadline.label}</span>
    </li>
  );
}

/**
 * Deadlines and the short priority list, as two cards. On wide screens the page puts this in a
 * sticky side column, capped at the viewport height and scrollable on its own (so it is
 * focusable, for keyboard scrolling); on narrow screens it comes first in the featured band.
 * On the latest week, after mount, passed deadlines fold away under "Passed (n)".
 */
export function WeekAside({ week }: { week: Week }) {
  const clock = useLiveClock();
  const deadlines = [...week.deadlines].sort((a, b) => sortKey(a) - sortKey(b));
  const isPassed = (deadline: Deadline) => (clock ? deadlinePassed(deadline.at, clock.zone, clock.now) : false);
  const upcoming = deadlines.filter((deadline) => !isPassed(deadline));
  const passed = deadlines.filter(isPassed);
  const priorities = [...week.priorities].sort((a, b) => a.rank - b.rank);
  return (
    <div className={styles.aside} role="region" aria-label="Deadlines and priorities" tabIndex={0}>
      {deadlines.length > 0 ? (
        <section aria-labelledby="expiring-heading" className={styles.card}>
          <h2 id="expiring-heading" className={styles.heading}>
            Expiring
          </h2>
          {upcoming.length > 0 ? (
            <ul className={styles.deadlines}>
              {upcoming.map((deadline) => (
                <DeadlineItem key={deadline.id} deadline={deadline} passed={false} />
              ))}
            </ul>
          ) : (
            <p className={styles.none}>Nothing left to expire this week.</p>
          )}
          {passed.length > 0 ? (
            <Disclosure summary={`Passed (${passed.length})`} over>
              <ul className={styles.deadlines}>
                {passed.map((deadline) => (
                  <DeadlineItem key={deadline.id} deadline={deadline} passed />
                ))}
              </ul>
            </Disclosure>
          ) : null}
        </section>
      ) : null}
      {priorities.length > 0 ? (
        <section aria-labelledby="worth-doing-heading" className={styles.card}>
          <h2 id="worth-doing-heading" className={styles.heading}>
            Worth doing
          </h2>
          <ol className={styles.priorities}>
            {priorities.map((priority) => (
              <li key={priority.rank}>{priority.title}</li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
