import { liveHighlights, type LiveHighlight } from "../../content/liveWeek.ts";
import type { Week } from "../../content/schema/index.ts";
import { useLiveClock } from "../events/context.ts";
import { itemAnchor } from "../events/EventCards.tsx";
import styles from "./Highlights.module.css";

/**
 * The week's three highlights, in rank order; each title links to its event or rotation. On the
 * latest week, after mount, an ended highlight gives its place to the next event in the briefing's
 * ranking, or stays last marked "Ended" when there is none (W9, liveHighlights).
 */
export function Highlights({ week }: { week: Week }) {
  const clock = useLiveClock();
  const rows: LiveHighlight[] = clock
    ? liveHighlights(week, clock)
    : [...week.highlights].sort((a, b) => a.rank - b.rank).map((item) => ({ ...item, promoted: false, ended: false }));
  return (
    <section className={styles.section} aria-labelledby="highlights-heading">
      <h2 id="highlights-heading" className="visually-hidden">
        Highlights
      </h2>
      <ol className={styles.list}>
        {rows.map((item) => (
          <li key={`${item.rank}:${item.refId}`} className={styles.item} {...(item.ended ? { "data-ended": "" } : {})}>
            <span className={styles.rank} aria-hidden="true">
              {item.rank}
            </span>
            <h3 className={styles.title}>
              {item.ended ? <span className={styles.ended}>Ended</span> : null}
              <a href={`#${itemAnchor(item.refId)}`}>{item.title}</a>
            </h3>
            <p className={styles.text}>{item.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
