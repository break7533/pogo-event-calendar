import { CalendarDays, Radio } from "lucide-react";
import { useMemo } from "react";
import { keyDates, rightNow, type PanelItem } from "../../content/now.ts";
import type { Week } from "../../content/schema/index.ts";
import { TimeRange, TimeText } from "../common/TimeText.tsx";
import { useLiveClock } from "../events/context.ts";
import { itemAnchor } from "../events/EventCards.tsx";
import styles from "./RightNow.module.css";

function When({ item }: { item: PanelItem }) {
  switch (item.kind) {
    case "now":
      return (
        <span className={`${styles.when} ${styles.live}`}>
          <Radio aria-hidden="true" size={14} strokeWidth={2} />
          Happening now · <TimeRange window={item.window} />
        </span>
      );
    case "running":
      return (
        <span className={styles.when}>
          Running · ends <TimeText point={item.ends} />
        </span>
      );
    case "next":
      return (
        <span className={`${styles.when} ${styles.next}`}>
          Next · {item.window ? <TimeRange window={item.window} /> : <TimeText point={item.at} />}
        </span>
      );
    case "key":
      return (
        <span className={`${styles.when} ${styles.next}`}>
          <TimeRange window={item.window} />
        </span>
      );
  }
}

/**
 * The panel under the hero (W8). On the latest week, after mount: what runs now and what is
 * next. Before mount, on older weeks and once nothing is left: the featured events' dates.
 */
export function RightNow({ week }: { week: Week }) {
  const clock = useLiveClock();
  const zone = clock?.zone;
  const now = clock?.now;
  const live = useMemo(() => (zone !== undefined && now !== undefined ? rightNow(week, zone, now) : []), [week, zone, now]);
  const items = live.length > 0 ? live : keyDates(week);
  if (items.length === 0) return null;
  const isLive = live.length > 0;
  const Icon = isLive ? Radio : CalendarDays;
  return (
    <section className={styles.panel} aria-labelledby="right-now-heading">
      <h2 id="right-now-heading" className={`${styles.heading} ${isLive ? styles.live : ""}`}>
        <Icon aria-hidden="true" size={16} strokeWidth={2} />
        {isLive ? "Right now" : "Key dates"}
      </h2>
      <ul className={styles.items}>
        {items.map((item) => (
          <li key={`${item.kind}-${item.key}`} className={styles.item}>
            <When item={item} />
            <strong className={styles.title}>
              {item.kind === "key" || item.kind === "running" ? <a href={`#${itemAnchor(item.key)}`}>{item.title}</a> : item.title}
            </strong>
            <span className={styles.tag}>{"note" in item && item.note ? `${item.tag} · ${item.note}` : item.tag}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
