import { ArrowRight, CircleCheck, Info } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { getCategory, type CategoryId } from "../../content/categories.ts";
import { entryName, simultaneousLabel, VERIFICATION_NOTICES } from "../../content/labels.ts";
import { windowLiveStatus } from "../../content/live.ts";
import { featuredEvents, liveFeatured, livePriorities, type LivePriority } from "../../content/liveWeek.ts";
import type { Event, Rotation, RotationEntry, Verification, Week } from "../../content/schema/index.ts";
import { formatDate, startEdge } from "../../lib/time/index.ts";
import { Disclosure } from "../common/Disclosure.tsx";
import { PokemonList, ShinyLegend } from "../common/PokemonName.tsx";
import { TimeRange, TimeText } from "../common/TimeText.tsx";
import { Caveats, SourceLinks, VerificationLabel } from "../events/Attestation.tsx";
import { useLiveClock } from "../events/context.ts";
import { EventFeature, EventSummary, itemAnchor, passAnchor } from "../events/EventCards.tsx";
import { LiveLabel } from "../events/Live.tsx";
import { NoteList, PaidList } from "../events/EventParts.tsx";
import blocks from "../events/blocks.module.css";
import styles from "./WeekSections.module.css";

function Section({ id, title, aside, children }: { id: string; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className={styles.section} aria-labelledby={`${id}-heading`}>
      <div className={styles.headingRow}>
        <h2 id={`${id}-heading`} className={styles.heading}>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** The one verification level every item shares, or null when they differ. */
export function sharedVerification(week: Week): Verification | null {
  const levels = new Set([...week.events, ...week.rotations, ...week.news].map((item) => item.verification));
  return levels.size === 1 ? ([...levels][0] ?? null) : null;
}

export function VerificationNotice({ level }: { level: Verification }) {
  return (
    <p className={styles.notice}>
      <Info aria-hidden="true" size={18} strokeWidth={2} className={styles.noticeIcon} />
      {VERIFICATION_NOTICES[level]}
    </p>
  );
}

const startKey = (event: Event) => startEdge(event.window.start, "Etc/UTC") ?? Number.NEGATIVE_INFINITY;

/**
 * The featured events: the briefing's own (featuredEventIds, in order) before mount and on older
 * weeks; on the latest week, after mount, without the ended ones and with promoted events in
 * their slots (W9, liveFeatured).
 */
function useFeatured(week: Week): Event[] {
  const clock = useLiveClock();
  return clock ? liveFeatured(week, clock) : featuredEvents(week);
}

/** Feature cards, in featured order, with the chip legend. */
export function WeekFeatured({ week }: { week: Week }) {
  const featured = useFeatured(week);
  if (featured.length === 0) return null;
  const hasShiny = featured.some((event) => event.encounters?.some((group) => group.pokemon.some((pokemon) => pokemon.shiny?.availability === "available")));
  return (
    <Section id="featured" title="Featured" aside={hasShiny ? <ShinyLegend /> : null}>
      <div className={styles.features}>
        {featured.map((event) => (
          <EventFeature key={event.id} event={event} />
        ))}
      </div>
    </Section>
  );
}

/** Ended on the latest week, after mount; never on older weeks or before mount. */
function useIsOver() {
  const clock = useLiveClock();
  return (span: Event["window"]) => (clock ? windowLiveStatus(span, clock.zone, clock.now) === "ended" : false);
}

/**
 * The events that are not featured (GO Passes go to Passes), as cards by start. Category pills
 * filter them in the page; what has ended folds under "Already over (n)" (W8).
 */
export function WeekOtherEvents({ week }: { week: Week }) {
  const isOver = useIsOver();
  const [category, setCategory] = useState<CategoryId | null>(null);
  const featuredIds = new Set(useFeatured(week).map((event) => event.id));
  const others = week.events
    .filter((event) => !featuredIds.has(event.id) && !(event.category === "go-pass" && event.pass))
    .sort((a, b) => startKey(a) - startKey(b));
  if (others.length === 0) return null;
  const current = others.filter((event) => !isOver(event.window));
  const over = others.filter((event) => isOver(event.window));
  const counts = new Map<CategoryId, number>();
  for (const event of current) counts.set(event.category, (counts.get(event.category) ?? 0) + 1);
  const active = category !== null && counts.has(category) ? category : null;
  const shown = active ? current.filter((event) => event.category === active) : current;
  return (
    <Section id="other-events" title="Other events">
      {counts.size > 1 ? (
        <div className={styles.pills} role="group" aria-label="Filter by category">
          <button type="button" className={styles.pill} aria-pressed={active === null} onClick={() => setCategory(null)}>
            All {current.length}
          </button>
          {[...counts].map(([id, count]) => (
            <button key={id} type="button" className={styles.pill} aria-pressed={active === id} onClick={() => setCategory(id)}>
              {getCategory(id).label} {count}
            </button>
          ))}
        </div>
      ) : null}
      {shown.length > 0 ? (
        <div className={styles.cards}>
          {shown.map((event) => (
            <EventSummary key={event.id} event={event} />
          ))}
        </div>
      ) : (
        <p className={styles.empty}>Nothing else is still on this week.</p>
      )}
      {over.length > 0 ? (
        <Disclosure summary={`Already over (${over.length})`} over>
          <div className={styles.cards}>
            {over.map((event) => (
              <EventSummary key={event.id} event={event} />
            ))}
          </div>
        </Disclosure>
      ) : null}
    </Section>
  );
}

function EntryRow({ rotation, entry }: { rotation: Rotation; entry: RotationEntry }) {
  const clock = useLiveClock();
  const together = simultaneousLabel(entry.simultaneous);
  const name = entryName(entry);
  return (
    <tr>
      <td className={styles.pool}>
        {entry.pokemon?.length ? (
          <>
            {entry.label ? <span className={blocks.entryName}>{entry.label}</span> : null}
            <PokemonList pokemon={entry.pokemon} />
          </>
        ) : (
          <>
            <span className={blocks.entryName}>{name ?? rotation.title}</span>
            {entry.label && entry.label !== name ? <span>{entry.label}</span> : null}
          </>
        )}
        {entry.pokemon?.length && entry.leagues?.length ? <span>{entry.leagues.join(", ")}</span> : null}
        {entry.note ? <span className={blocks.muted}>{entry.note}</span> : null}
        {together ? <span className={blocks.muted}>{together}</span> : null}
        {entry.verification && entry.verification !== rotation.verification ? (
          <span className={blocks.meta}>
            <VerificationLabel verification={entry.verification} />
          </span>
        ) : null}
        <Caveats caveats={entry.caveats} unknowns={entry.unknowns} />
      </td>
      <td className={styles.until}>
        <TimeRange window={entry.window} className={blocks.when} />{" "}
        <LiveLabel status={clock ? windowLiveStatus(entry.window, clock.zone, clock.now) : null} />
      </td>
    </tr>
  );
}

function EntryTable({ rotation, entries }: { rotation: Rotation; entries: RotationEntry[] }) {
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Pool</th>
            <th scope="col">When</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, index) => (
            <EntryRow key={index} rotation={rotation} entry={entry} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One rotation as a card with a table of its pools; ended pools fold under "Already over (n)". */
function RotationBlock({ rotation }: { rotation: Rotation }) {
  const isOver = useIsOver();
  const titleId = `${itemAnchor(rotation.id)}-title`;
  const current = rotation.entries.filter((entry) => !isOver(entry.window));
  const over = rotation.entries.filter((entry) => isOver(entry.window));
  return (
    <article id={itemAnchor(rotation.id)} className={styles.rotation} aria-labelledby={titleId}>
      <header className={styles.rotationHead}>
        <h3 id={titleId} className={styles.rotationTitle}>
          {rotation.title}
        </h3>
        <p className={blocks.meta}>
          <VerificationLabel verification={rotation.verification} />
        </p>
      </header>
      {current.length > 0 ? <EntryTable rotation={rotation} entries={current} /> : <p className={styles.empty}>Nothing left in this rotation this week.</p>}
      <Caveats caveats={rotation.caveats} unknowns={rotation.unknowns} />
      {over.length > 0 ? (
        <Disclosure summary={`Already over (${over.length})`} over>
          <EntryTable rotation={rotation} entries={over} />
        </Disclosure>
      ) : null}
      <div className={blocks.disclosures}>
        <SourceLinks ids={[...new Set([...rotation.sourceIds, ...rotation.entries.flatMap((entry) => entry.sourceIds ?? [])])]} />
      </div>
    </article>
  );
}

export function WeekRotations({ week }: { week: Week }) {
  if (week.rotations.length === 0) return null;
  return (
    <Section id="rotations" title="Raids and battles">
      <div className={styles.rotations}>
        {week.rotations.map((rotation) => (
          <RotationBlock key={rotation.id} rotation={rotation} />
        ))}
      </div>
    </Section>
  );
}

function PassBlock({ event }: { event: Event }) {
  const pass = event.pass;
  if (!pass) return null;
  const isPassEvent = event.category === "go-pass";
  const anchor = isPassEvent ? itemAnchor(event.id) : passAnchor(event.id);
  const titleId = `${anchor}-title`;
  const milestones = [...pass.milestones].sort((a, b) => a.rank - b.rank);
  return (
    <article id={anchor} className={styles.card} aria-labelledby={titleId}>
      {isPassEvent ? (
        <p className={blocks.meta}>
          <VerificationLabel verification={event.verification} />
        </p>
      ) : null}
      <h3 id={titleId} className={blocks.summaryTitle}>
        {isPassEvent ? event.title : `${event.title}: event pass`}
      </h3>
      {isPassEvent ? (
        <>
          <p className={blocks.when}>
            <TimeRange window={event.window} />
          </p>
          <p>{event.summary}</p>
        </>
      ) : (
        <p>
          <a href={`#${itemAnchor(event.id)}`}>Part of {event.title}</a>
        </p>
      )}
      {pass.freeRewards.length > 0 ? (
        <div>
          <p className={blocks.subhead}>Free rewards</p>
          <ul className={blocks.bullets}>
            {pass.freeRewards.map((reward) => (
              <li key={reward}>{reward}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {milestones.length > 0 ? (
        <div className={styles.tableScroll}>
          <table className={blocks.milestones}>
            <caption className="visually-hidden">Milestones for {event.title}</caption>
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">Reward</th>
                <th scope="col">Tier</th>
              </tr>
            </thead>
            <tbody>
              {milestones.map((milestone) => (
                <tr key={`${milestone.rank}-${milestone.reward}`}>
                  <td>{milestone.rank}</td>
                  <td>{milestone.reward}</td>
                  <td>{milestone.tier === "deluxe" ? "Deluxe (paid)" : "Free"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {pass.claimBy ? (
        <p>
          Claim unlocked rewards by <TimeText point={pass.claimBy} className={blocks.when} />
        </p>
      ) : null}
      {pass.expiresAt ? (
        <p>
          Rewards expire <TimeText point={pass.expiresAt} className={blocks.when} />
        </p>
      ) : null}
      <NoteList notes={pass.notes} />
      {isPassEvent && event.paid?.length ? <PaidList paid={event.paid} /> : null}
      {isPassEvent ? <Caveats caveats={event.caveats} unknowns={event.unknowns} /> : null}
      {isPassEvent ? (
        <div className={blocks.disclosures}>
          <SourceLinks ids={event.sourceIds} />
        </div>
      ) : null}
    </article>
  );
}

/** GO Passes and event passes: free rewards, milestones (Deluxe marked), claim and expiry dates. */
export function WeekPasses({ week }: { week: Week }) {
  const passes = week.events.filter((event) => event.pass);
  if (passes.length === 0) return null;
  return (
    <Section id="passes" title="Passes">
      <div className={styles.passes}>
        {passes.map((event) => (
          <PassBlock key={event.id} event={event} />
        ))}
      </div>
    </Section>
  );
}

/** Worth doing (W8: right after the highlights, on the sand band): priorities with reasons, recommendation, bottom line. */
export function WeekPriorities({ week }: { week: Week }) {
  const clock = useLiveClock();
  // On the latest week, after mount, priorities whose items have all ended move last (W9).
  const priorities: LivePriority[] = clock
    ? livePriorities(week, clock)
    : [...week.priorities].sort((a, b) => a.rank - b.rank).map((priority) => ({ ...priority, ended: false }));
  if (priorities.length === 0 && !week.recommendation && !week.bottomLine) return null;
  let position = 0;
  return (
    <Section id="worth-doing" title="Worth doing">
      {priorities.length > 0 ? (
        <ol className={styles.priorities}>
          {priorities.map((priority) => (
            <li key={priority.rank} className={styles.priority} {...(priority.ended ? { "data-ended": "" } : {})}>
              <span className={styles.priorityRank} aria-hidden="true">
                {priority.ended ? <CircleCheck size={18} strokeWidth={2} /> : ++position}
              </span>
              <span className={styles.priorityText}>
                {priority.ended ? <span className={styles.priorityEnded}>Ended</span> : null}
                <strong className={styles.priorityTitle}>{priority.title}</strong>
                <span className={styles.priorityReason}>{priority.reason}</span>
              </span>
            </li>
          ))}
        </ol>
      ) : null}
      {week.recommendation || week.bottomLine ? (
        <div className={styles.verdict}>
          {week.recommendation ? (
            <p>
              <strong>Recommendation:</strong> {week.recommendation}
            </p>
          ) : null}
          {week.bottomLine ? (
            <p>
              <strong>Bottom line:</strong> {week.bottomLine}
            </p>
          ) : null}
        </div>
      ) : null}
    </Section>
  );
}

const SOURCE_TYPES: Record<Week["sources"][number]["type"], string> = { official: "official", news: "tracker", reference: "reference", image: "image" };

/**
 * Briefing date, time basis, corrections and every source, in one compact card. Editor notes
 * (validationSummary) are never shown. checkedAt is plain text: no <time> inside a closed section.
 */
export function WeekSourcesNotes({ week }: { week: Week }) {
  const corrections = week.corrections ?? [];
  return (
    <section className={`${styles.card} ${styles.sources}`} aria-labelledby="sources-notes-heading">
      <h2 id="sources-notes-heading" className={styles.smallHeading}>
        Sources and notes
      </h2>
      <ul className={blocks.bullets}>
        <li>Briefing generated {formatDate(week.generatedAt.slice(0, 10), { weekday: "none", month: "long", year: true })}.</li>
        {week.timeContext.sourceZone ? <li>Times are as stated for {week.timeContext.sourceZone}.</li> : null}
        {!week.timeContext.semanticsVerified ? <li>Whether each time is local or fixed to one zone was not confirmed.</li> : null}
      </ul>
      {corrections.length > 0 ? (
        <div>
          <h3 className={blocks.subhead}>Corrections</h3>
          <ul className={blocks.bullets}>
            {corrections.map((correction) => (
              <li key={`${correction.on}-${correction.text}`}>
                <TimeText point={{ kind: "date", on: correction.on }} className={blocks.when} />: {correction.text}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {week.sources.length > 0 ? (
        <div className={blocks.disclosures}>
          <Disclosure summary={`All sources (${week.sources.length})`}>
            <ul className={blocks.sources}>
              {week.sources.map((source) => (
                <li key={source.id}>
                  <a href={source.url} rel="noopener noreferrer">
                    {source.name}
                  </a>
                  <span className={blocks.sourceType}>
                    {" "}
                    · {SOURCE_TYPES[source.type]} · checked {formatDate(source.checkedAt, { weekday: "none" })}
                  </span>
                </li>
              ))}
            </ul>
          </Disclosure>
        </div>
      ) : null}
    </section>
  );
}

/** What is announced after the week lives on the News page (W8: no Coming soon on This week). */
export function WeekNewsLink({ week }: { week: Week }) {
  if (week.news.length === 0) return null;
  return (
    <p className={styles.newsLink}>
      <Link to="/news">
        {week.news.length} announced {week.news.length === 1 ? "event" : "events"} after this week: see News
        <ArrowRight aria-hidden="true" size={16} strokeWidth={2} />
      </Link>
    </p>
  );
}
