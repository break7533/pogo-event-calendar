import type { Week } from "../../content/schema/index.ts";
import { itemAnchor } from "../events/EventCards.tsx";
import styles from "./Highlights.module.css";

/** The week's three highlights, in rank order; each title links to its event or rotation. */
export function Highlights({ highlights }: { highlights: Week["highlights"] }) {
  const ranked = [...highlights].sort((a, b) => a.rank - b.rank);
  return (
    <section className={styles.section} aria-labelledby="highlights-heading">
      <h2 id="highlights-heading" className="visually-hidden">
        Highlights
      </h2>
      <ol className={styles.list}>
        {ranked.map((item) => (
          <li key={item.rank} className={styles.item}>
            <span className={styles.rank} aria-hidden="true">
              {item.rank}
            </span>
            <h3 className={styles.title}>
              <a href={`#${itemAnchor(item.refId)}`}>{item.title}</a>
            </h3>
            <p className={styles.text}>{item.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
