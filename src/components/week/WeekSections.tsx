import { Info } from "lucide-react";
import type { ReactNode } from "react";
import { entryName, simultaneousLabel, VERIFICATION_NOTICES } from "../../content/labels.ts";
import { windowLiveStatus } from "../../content/live.ts";
import type { Event, Rotation, Verification, Week } from "../../content/schema/index.ts";
import { formatDate, startEdge } from "../../lib/time/index.ts";
import { PokemonList, ShinyLegend } from "../common/PokemonName.tsx";
import { TimeRange, TimeText } from "../common/TimeText.tsx";
import { Caveats, SourceLinks, VerificationLabel } from "../events/Attestation.tsx";
import { useLiveClock } from "../events/context.ts";
import { EventFeature, EventSummary, itemAnchor, passAnchor } from "../events/EventCards.tsx";
import { LiveLabel } from "../events/Live.tsx";
import { NoteList, PaidList } from "../events/EventParts.tsx";
import blocks from "../events/blocks.module.css";
import { NewsItemBlock } from "../news/NewsItemBlock.tsx";
import { Disclosure } from "../common/Disclosure.tsx";
import styles from "./WeekSections.module.css";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className={styles.section} aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`} className={styles.heading}>
        {title}
      </h2>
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

/** The featured events (featuredEventIds, in order). */
export function featuredEvents(week: Week): Event[] {
  const byId = new Map(week.events.map((event) => [event.id, event]));
  return week.featuredEventIds.flatMap((id) => byId.get(id) ?? []);
}

/** Feature cards, in featured order, with the chip legend. */
export function WeekFeatured({ week }: { week: Week }) {
  const featured = featuredEvents(week);
  if (featured.length === 0) return null;
  const hasShiny = featured.some((event) => event.encounters?.some((group) => group.pokemon.some((pokemon) => pokemon.shiny?.availability === "available")));
  return (
    <section className={styles.section} aria-labelledby="featured-heading">
      <div className={styles.headingRow}>
        <h2 id="featured-heading" className={styles.heading}>
          Featured
        </h2>
        {hasShiny ? <ShinyLegend /> : null}
      </div>
      <div className={styles.features}>
        {featured.map((event) => (
          <EventFeature key={event.id} event={event} />
        ))}
      </div>
    </section>
  );
}

/** The events that are not featured, by start. GO Passes go to Passes. */
export function WeekOtherEvents({ week }: { week: Week }) {
  const featuredIds = new Set(week.featuredEventIds);
  const others = week.events
    .filter((event) => !featuredIds.has(event.id) && !(event.category === "go-pass" && event.pass))
    .sort((a, b) => startKey(a) - startKey(b));
  if (others.length === 0) return null;
  return (
    <Section id="other-events" title="Other events">
      <div>
        {others.map((event) => (
          <EventSummary key={event.id} event={event} />
        ))}
      </div>
    </Section>
  );
}

function RotationBlock({ rotation }: { rotation: Rotation }) {
  const titleId = `${itemAnchor(rotation.id)}-title`;
  const clock = useLiveClock();
  return (
    <article id={itemAnchor(rotation.id)} className={blocks.summaryBlock} aria-labelledby={titleId}>
      <p className={blocks.meta}>
        <VerificationLabel verification={rotation.verification} />
      </p>
      <h3 id={titleId} className={blocks.summaryTitle}>
        {rotation.title}
      </h3>
      <ul className={blocks.entries}>
        {rotation.entries.map((entry, index) => {
          const together = simultaneousLabel(entry.simultaneous);
          const name = entryName(entry);
          return (
            <li key={index} className={blocks.entry}>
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
              <span>
                <TimeRange window={entry.window} className={blocks.when} />{" "}
                <LiveLabel status={clock ? windowLiveStatus(entry.window, clock.zone, clock.now) : null} />
              </span>
              {entry.note ? <span>{entry.note}</span> : null}
              {together ? <span className={blocks.muted}>{together}</span> : null}
              {entry.verification && entry.verification !== rotation.verification ? (
                <span className={blocks.meta}>
                  <VerificationLabel verification={entry.verification} />
                </span>
              ) : null}
              <Caveats caveats={entry.caveats} unknowns={entry.unknowns} />
            </li>
          );
        })}
      </ul>
      <Caveats caveats={rotation.caveats} unknowns={rotation.unknowns} />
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
      <div>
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
    <article id={anchor} className={blocks.summaryBlock} aria-labelledby={titleId}>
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

/** Full priorities (with reasons), then the recommendation and the bottom line. */
export function WeekPriorities({ week }: { week: Week }) {
  const priorities = [...week.priorities].sort((a, b) => a.rank - b.rank);
  if (priorities.length === 0 && !week.recommendation && !week.bottomLine) return null;
  return (
    <Section id="priorities" title="What is worth doing">
      {priorities.length > 0 ? (
        <ol className={styles.priorities}>
          {priorities.map((priority) => (
            <li key={priority.rank}>
              <strong>{priority.title}</strong>
              <span className={blocks.muted}> {priority.reason}</span>
            </li>
          ))}
        </ol>
      ) : null}
      {week.recommendation ? (
        <p>
          <strong>Recommendation:</strong> {week.recommendation}
        </p>
      ) : null}
      {week.bottomLine ? (
        <p className={styles.bottomLine}>
          <strong>Bottom line:</strong> {week.bottomLine}
        </p>
      ) : null}
    </Section>
  );
}

const newsKey = (item: Week["news"][number]) => startEdge(item.occurs.start, "Etc/UTC") ?? Number.POSITIVE_INFINITY;

/** News that starts after the period, soonest first; undated items last. */
export function WeekComingSoon({ week }: { week: Week }) {
  if (week.news.length === 0) return null;
  const news = [...week.news].sort((a, b) => newsKey(a) - newsKey(b));
  return (
    <Section id="coming-soon" title="Coming soon">
      <div>
        {news.map((item) => (
          <NewsItemBlock key={item.id} item={item} />
        ))}
      </div>
    </Section>
  );
}

const SOURCE_TYPES: Record<Week["sources"][number]["type"], string> = { official: "official", news: "tracker", reference: "reference", image: "image" };

/**
 * Briefing date, time basis, corrections and every source. Editor notes (validationSummary)
 * are never shown. checkedAt is plain text: no <time> inside a closed section.
 */
export function WeekSourcesNotes({ week }: { week: Week }) {
  const corrections = week.corrections ?? [];
  return (
    <Section id="sources-notes" title="Sources and notes">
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
    </Section>
  );
}

/** GO Passes and event passes: free rewards, milestones (Deluxe marked), claim and expiry dates. */
export function WeekPasses({ week }: { week: Week }) {
  const passes = week.events.filter((event) => event.pass);
  if (passes.length === 0) return null;
  return (
    <Section id="passes" title="Passes">
      <div>
        {passes.map((event) => (
          <PassBlock key={event.id} event={event} />
        ))}
      </div>
    </Section>
  );
}
