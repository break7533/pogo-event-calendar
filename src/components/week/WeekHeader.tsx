import { ChevronLeft, ChevronRight, Info } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { isStale } from "../../content/live.ts";
import type { Week } from "../../content/schema/index.ts";
import type { WeekRef } from "../../content/weeks.ts";
import { formatPeriod } from "../../lib/time/index.ts";
import { useLiveClock } from "../events/context.ts";
import { Container } from "../layout/Container.tsx";
import styles from "./WeekHeader.module.css";

type Props = { week: Week; previous: WeekRef | null; next: WeekRef | null; isLatest: boolean };

const weekPath = (ref: WeekRef) => (ref.latest ? "/" : `/weeks/${ref.id}`);

/** ‹ Previous week / Next week ›, each with its period. Absent at the ends. */
function WeekNav({ previous, next }: Pick<Props, "previous" | "next">) {
  if (!previous && !next) return null;
  return (
    <nav aria-label="Week" className={styles.nav}>
      {previous ? (
        <Link to={weekPath(previous)} className={styles.navLink} rel="prev">
          <ChevronLeft aria-hidden="true" size={16} strokeWidth={2} />
          <span>
            Previous week<span className={styles.navPeriod}>{formatPeriod(previous.startsOn, previous.endsOn, { compact: true })}</span>
          </span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link to={weekPath(next)} className={`${styles.navLink} ${styles.next}`} rel="next">
          <span>
            Next week<span className={styles.navPeriod}>{formatPeriod(next.startsOn, next.endsOn, { compact: true })}</span>
          </span>
          <ChevronRight aria-hidden="true" size={16} strokeWidth={2} />
        </Link>
      ) : null}
    </nav>
  );
}

/** Fixture, older and stale notices (spec §11 ContentNotice). Stale is known only after mount. */
function WeekNotices({ week, isLatest }: Pick<Props, "week" | "isLatest">) {
  const clock = useLiveClock();
  const notices: { key: string; content: ReactNode }[] = [];
  if (week.contentStatus === "fixture") notices.push({ key: "fixture", content: "Development fixture: this is not a published briefing." });
  if (!isLatest) {
    notices.push({
      key: "older",
      content: (
        <>
          Older briefing for {formatPeriod(week.startsOn, week.endsOn, { compact: true })}. <Link to="/">See this week's briefing</Link>
        </>
      ),
    });
  }
  if (isLatest && clock && isStale(week, clock.zone, clock.now)) {
    notices.push({ key: "stale", content: "This briefing has ended. The next one is on its way." });
  }
  return (
    <>
      {notices.map((notice) => (
        <p key={notice.key} className={styles.notice} role="status">
          <Info aria-hidden="true" size={18} strokeWidth={2} className={styles.noticeIcon} />
          <span>{notice.content}</span>
        </p>
      ))}
    </>
  );
}

/** The week's hero band in the season color (W8): week nav, period, season chip, headline, notices, intro. */
export function WeekHeader({ week, previous, next, isLatest }: Props) {
  const { currentSeasonId, detected } = week.season;
  const season = detected?.find((item) => item.id === currentSeasonId);
  return (
    <header className={styles.hero}>
      <Container className={styles.header}>
      <WeekNav previous={previous} next={next} />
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
      <WeekNotices week={week} isLatest={isLatest} />
      <p className={styles.intro}>{week.intro}</p>
      </Container>
    </header>
  );
}
