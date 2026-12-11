import type { Week } from "../../content/schema/index.ts";
import { formatPeriod } from "../../lib/time/index.ts";
import styles from "./WeekHeader.module.css";

/** Period, headline, season chip and intro. Prev/next and notices come with W4. */
export function WeekHeader({ week }: { week: Week }) {
  const { currentSeasonId, detected } = week.season;
  const season = detected?.find((item) => item.id === currentSeasonId);
  return (
    <header className={styles.header}>
      <div className={styles.meta}>
        <p className={styles.period}>{formatPeriod(week.startsOn, week.endsOn)}</p>
        {season ? (
          <p className={styles.season}>
            <span className="visually-hidden">Season: </span>
            {season.name}
          </p>
        ) : null}
      </div>
      <h1 className={styles.title}>{week.title}</h1>
      <p className={styles.intro}>{week.intro}</p>
    </header>
  );
}
