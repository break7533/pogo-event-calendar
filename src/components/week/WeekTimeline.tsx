import { useMemo } from "react";
import type { Week } from "../../content/schema/index.ts";
import { rowLiveStatus } from "../../content/live.ts";
import { buildTimeline, type TimelineDay } from "../../content/timeline.ts";
import { formatDate, todayIn } from "../../lib/time/index.ts";
import { CategoryLabel } from "../common/CategoryLabel.tsx";
import { Disclosure } from "../common/Disclosure.tsx";
import { useViewerTimeZone } from "../common/useViewerTimeZone.ts";
import { useLiveClock } from "../events/context.ts";
import { LiveLabel } from "../events/Live.tsx";
import styles from "./WeekTimeline.module.css";

/** The days side by side, left to right like a calendar; the strip scrolls sideways when they do not fit. */
function DayList({ days, today, label }: { days: TimelineDay[]; today: string | null; label: string }) {
  const clock = useLiveClock();
  return (
    <div className={styles.strip} role="group" aria-label={label} tabIndex={0}>
    <ol className={styles.days}>
      {days.map((day) => (
        <li key={day.date} className={`${styles.day} ${day.date === today ? styles.isToday : ""}`} {...(day.date === today ? { "aria-current": "date" as const } : {})}>
          <h3 className={styles.date}>
            <time dateTime={day.date}>{formatDate(day.date)}</time>
            {day.date === today ? <span className={styles.today}>Today</span> : null}
          </h3>
          {day.rows.length > 0 ? (
            <ul className={styles.rows}>
              {day.rows.map((row) => (
                <li key={row.key} className={styles.row}>
                  <time
                    className={styles.time}
                    {...(row.dateTime ? { dateTime: row.dateTime } : {})}
                    {...(row.original ? { title: `Source time: ${row.original}` } : {})}
                  >
                    {row.time ?? "Time TBA"}
                  </time>
                  <span className={styles.what}>
                    {row.title}
                    {row.note ? <span className={styles.rowNote}> · {row.note}</span> : null}{" "}
                    <LiveLabel status={clock ? rowLiveStatus(row, clock.zone, clock.now) : null} />
                  </span>
                  <span className={styles.tag}>{row.category ? <CategoryLabel category={row.category} /> : row.tag}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.empty}>Nothing scheduled.</p>
          )}
        </li>
      ))}
    </ol>
    </div>
  );
}

/**
 * "At a glance": one card per day of the period (spec §6), side by side as a week strip (W8),
 * rows from buildTimeline. On the latest week, after mount and until it ends, the days before
 * today fold under "Earlier this week".
 */
export function WeekTimeline({ week }: { week: Week }) {
  const zone = useViewerTimeZone();
  const days = useMemo(() => buildTimeline(week, zone), [week, zone]);
  const clock = useLiveClock();
  const today = clock ? todayIn(clock.zone, clock.now) : null;
  const folding = today !== null && today <= week.endsOn;
  const earlier = folding ? days.filter((day) => day.date < today) : [];
  const shown = folding ? days.filter((day) => day.date >= today) : days;
  return (
    <section className={styles.section} aria-labelledby="at-a-glance-heading">
      <div className={styles.intro}>
        <h2 id="at-a-glance-heading" className={styles.heading}>
          At a glance
        </h2>
        <p className={styles.note}>Times are your local time unless a zone is shown.</p>
      </div>
      {earlier.length > 0 ? (
        <Disclosure summary={`Earlier this week (${earlier.length} ${earlier.length === 1 ? "day" : "days"})`} over>
          <DayList days={earlier} today={today} label="Earlier days" />
        </Disclosure>
      ) : null}
      <DayList days={shown} today={today} label={earlier.length > 0 ? "Today and the rest of the week" : "Days of the week"} />
    </section>
  );
}
