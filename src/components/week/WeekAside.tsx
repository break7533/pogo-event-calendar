import { countdown, groupDeadlines, type DeadlineGroup } from "../../content/deadlines.ts";
import type { Deadline, Week } from "../../content/schema/index.ts";
import { formatTimePoint, SEP } from "../../lib/time/index.ts";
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

const DATE_RE = /^(\w{3}) (\d{1,2}) (\w{3})(?: (\d{4}))?$/;

/** A calendar tile (Sun / 13 / Dec) and the time of day, read from the formatted point. */
function DeadlineWhen({ deadline }: { deadline: Deadline }) {
  const zone = useViewerTimeZone();
  const clock = useLiveClock();
  const when = formatTimePoint(deadline.at, zone ? { zone } : {});
  const [datePart = "", ...rest] = when.text.split(SEP);
  const date = DATE_RE.exec(datePart);
  const left = clock ? countdown(deadline, clock.zone, clock.now) : null;
  return (
    <>
      {date ? (
        <span className={styles.tile} aria-hidden="true">
          <span className={styles.tileDay}>{date[1]}</span>
          <span className={styles.tileDate}>{date[2]}</span>
          <span className={styles.tileMonth}>{date[3]}</span>
        </span>
      ) : null}
      <span className={styles.when}>
        <time
          {...(when.dateTime ? { dateTime: when.dateTime } : {})}
          {...(when.original ? { title: `Source time: ${when.original}` } : {})}
        >
          {date ? (
            <>
              <span className="visually-hidden">{when.text}</span>
              <span aria-hidden="true">{rest.length > 0 ? rest.join(SEP) : "Any time"}</span>
            </>
          ) : (
            when.text
          )}
        </time>
        {left ? <span className={styles.countdown}>{left}</span> : null}
      </span>
    </>
  );
}

function DeadlineList({ deadlines, passed }: { deadlines: Deadline[]; passed: boolean }) {
  return (
    <ul className={styles.deadlines}>
      {deadlines.map((deadline) => (
        <li key={deadline.id} className={`${styles.deadline} ${passed ? styles.passed : ""}`}>
          <DeadlineWhen deadline={deadline} />
          <span className={styles.what}>
            <span className={styles.kind}>{passed ? `Passed · ${KIND_LABELS[deadline.kind]}` : KIND_LABELS[deadline.kind]}</span>
            <span className={styles.label}>{deadline.label}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Group({ group }: { group: DeadlineGroup }) {
  if (group.key === "passed") {
    return (
      <Disclosure summary={`Passed (${group.deadlines.length})`} over>
        <DeadlineList deadlines={group.deadlines} passed />
      </Disclosure>
    );
  }
  return (
    <div className={`${styles.group} ${group.key === "soon" ? styles.soon : ""}`}>
      <h3 className={styles.groupTitle}>{group.label}</h3>
      <DeadlineList deadlines={group.deadlines} passed={false} />
    </div>
  );
}

/**
 * Expiring, beside the featured cards (W8): deadlines grouped by urgency, each with a date tile
 * and, on the latest week after mount, a countdown; passed ones fold away. Sticky and scrollable
 * on its own from 960px (so it is focusable, for keyboard scrolling); one copy in the DOM.
 */
export function WeekAside({ week }: { week: Week }) {
  const clock = useLiveClock();
  if (week.deadlines.length === 0) return null;
  const groups = groupDeadlines(week, clock);
  return (
    <div className={styles.aside} role="region" aria-label="Deadlines" tabIndex={0}>
      <section aria-labelledby="expiring-heading" className={styles.card}>
        <h2 id="expiring-heading" className={styles.heading}>
          Expiring
        </h2>
        {groups.every((group) => group.key === "passed") ? <p className={styles.none}>Nothing left to expire.</p> : null}
        {groups.map((group) => (
          <Group key={group.key} group={group} />
        ))}
      </section>
    </div>
  );
}
