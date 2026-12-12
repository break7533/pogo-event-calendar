import { Link, useSearchParams } from "react-router";
import { DEFAULT_RANGE, filterEntries, monthOf, RANGE_LABELS, RANGES, type CalendarEntry, type CalendarFilter, type Range } from "../content/aggregate.ts";
import { CATEGORIES, getCategory, type CategoryId } from "../content/categories.ts";
import { CONFIRMATION_LABELS, STATUS_LABELS } from "../content/labels.ts";
import { itemHref } from "../content/links.ts";
import { windowLiveStatus } from "../content/live.ts";
import { CategoryLabel } from "../components/common/CategoryLabel.tsx";
import { PageHeader } from "../components/common/PageHeader.tsx";
import { Container } from "../components/layout/Container.tsx";
import { TimeRange } from "../components/common/TimeText.tsx";
import { useHydrated } from "../components/common/useHydrated.ts";
import { useNow } from "../components/common/useNow.ts";
import { useViewerTimeZone } from "../components/common/useViewerTimeZone.ts";
import { LiveLabel } from "../components/events/Live.tsx";
import { formatDate, formatMonth, windowStatus } from "../lib/time/index.ts";
import styles from "./EventsPage.module.css";

type Props = { entries: CalendarEntry[]; latestId: string | null };

const isRange = (value: string | null): value is Range => RANGES.includes(value as Range);
const CATEGORY_IDS = new Set<string>(CATEGORIES.map((category) => category.id));

function readFilter(params: URLSearchParams): CalendarFilter {
  const category = params.get("category");
  const range = params.get("range");
  return { category: category && CATEGORY_IDS.has(category) ? (category as CategoryId) : null, range: isRange(range) ? range : DEFAULT_RANGE };
}

function startDay(entry: CalendarEntry): string | null {
  const start = entry.window.start;
  if (start.kind === "local" || start.kind === "zoned") return start.at.slice(0, 10);
  return start.kind === "date" ? start.on : null;
}

function Row({ entry, latestId, clock }: { entry: CalendarEntry; latestId: string | null; clock: { zone: string; now: number } | null }) {
  const day = startDay(entry);
  const status = entry.status ? STATUS_LABELS[entry.status] : null;
  return (
    <li className={styles.row}>
      <span className={styles.day}>{day ? <time dateTime={day}>{formatDate(day)}</time> : "Date TBA"}</span>
      <div className={styles.body}>
        <Link to={itemHref(entry.weekId, entry.id, latestId)} className={styles.title}>
          {entry.title}
        </Link>
        <TimeRange window={entry.window} className={styles.when} />
        <p className={styles.meta}>
          {entry.category ? <CategoryLabel category={entry.category} /> : null}
          {status ? <span className={entry.status === "cancelled" || entry.status === "postponed" ? styles.alert : undefined}>{status}</span> : null}
          {entry.kind === "news" && entry.confirmation ? <span>Announced · {CONFIRMATION_LABELS[entry.confirmation].toLowerCase()}</span> : null}
          <LiveLabel status={clock ? windowLiveStatus(entry.window, clock.zone, clock.now) : null} />
        </p>
      </div>
    </li>
  );
}

/**
 * "/events": every event and dated announcement from every briefing, by month (spec §5, §6).
 * Filters live in the URL (?category=…&range=…) and apply after mount, because the prerendered
 * HTML knows neither the query string nor today's date. Before that, everything is listed.
 */
export function EventsPage({ entries, latestId }: Props) {
  const hydrated = useHydrated();
  const zone = useViewerTimeZone();
  const now = useNow();
  const [params, setParams] = useSearchParams();
  const clock = hydrated && zone !== undefined && now !== undefined ? { zone, now } : null;
  const filter = clock ? readFilter(params) : { category: null, range: "all" as const };
  const shown = clock ? filterEntries(entries, filter, clock.zone, clock.now) : entries;

  const present = new Set(entries.flatMap((entry) => (entry.category ? [entry.category] : [])));
  const categories = CATEGORIES.filter((category) => present.has(category.id));
  // Outside "All", items already running go first under "Ongoing" instead of their start month.
  const groupOf = (entry: CalendarEntry) => {
    if (clock && filter.range !== "all" && ["active", "between"].includes(windowStatus(entry.window, clock.zone, clock.now))) return "ongoing";
    return monthOf(entry.window);
  };
  const groups = new Map<string, CalendarEntry[]>();
  for (const entry of shown) groups.set(groupOf(entry), [...(groups.get(groupOf(entry)) ?? []), entry]);
  const rank = (key: string) => (key === "ongoing" ? 0 : key === "tba" ? 2 : 1);
  const months = [...groups].sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b));
  const heading = (key: string) => (key === "ongoing" ? "Ongoing" : key === "tba" ? "Date to be announced" : formatMonth(key));

  const withParam = (key: string, value: string | null, fallback?: string) => {
    const next = new URLSearchParams(params);
    if (value === null || value === fallback) next.delete(key);
    else next.set(key, value);
    const search = next.toString();
    return search ? `?${search}` : "?";
  };

  return (
    <>
      <PageHeader kicker="Events" title="Event calendar" lead="Every event and dated announcement from the weekly briefings, by month." />
    <Container spaced>
    <div className={styles.page}>
      <div className={styles.filters}>
        <label className={styles.select}>
          <span>Category</span>
          <select
            value={filter.category ?? ""}
            onChange={(event) => setParams(new URLSearchParams(withParam("category", event.target.value || null).slice(1)), { replace: true, preventScrollReset: true })}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
        </label>
        <div role="group" aria-label="Range" className={styles.ranges}>
          {RANGES.map((range) => (
            <Link
              key={range}
              to={{ search: withParam("range", range, DEFAULT_RANGE) }}
              replace
              preventScrollReset
              className={styles.range}
              {...(range === filter.range ? { "aria-current": "true" as const } : {})}
            >
              {RANGE_LABELS[range]}
            </Link>
          ))}
        </div>
      </div>
      <p className={styles.count} aria-live="polite">
        {shown.length} {shown.length === 1 ? "item" : "items"}
        {filter.category ? ` in ${getCategory(filter.category).label}` : ""}
      </p>
      {months.map(([month, items]) => (
        <section key={month} className={styles.month} aria-labelledby={`month-${month}`}>
          <h2 id={`month-${month}`} className={styles.monthHeading}>
            {heading(month)}
          </h2>
          <ul className={styles.rows}>
            {items.map((entry) => (
              <Row key={`${entry.kind}-${entry.id}`} entry={entry} latestId={latestId} clock={clock} />
            ))}
          </ul>
        </section>
      ))}
      {shown.length === 0 ? <p className={styles.empty}>{entries.length === 0 ? "No briefing has been published yet." : "Nothing matches these filters."}</p> : null}
    </div>
    </Container>
    </>
  );
}
