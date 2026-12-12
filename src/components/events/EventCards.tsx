import type { CategoryId } from "../../content/categories.ts";
import type { Event } from "../../content/schema/index.ts";
import { Disclosure } from "../common/Disclosure.tsx";
import { TimeRange } from "../common/TimeText.tsx";
import { Caveats, SourceLinks } from "./Attestation.tsx";
import { EventFlags, EventKicker } from "./EventMeta.tsx";
import { BonusList, EncounterGroups, MoveList, NoteList, PaidList, RequirementList, WindowList } from "./EventParts.tsx";
import styles from "./blocks.module.css";

/** Anchor id for an item, used by highlight and pass links. */
export const itemAnchor = (id: string) => `item-${id}`;
export const passAnchor = (id: string) => `pass-${id}`;

function PassLink({ event }: { event: Event }) {
  if (!event.pass || event.category === "go-pass") return null;
  return (
    <p>
      <a href={`#${passAnchor(event.id)}`}>Event pass: free rewards and milestones</a>
    </p>
  );
}

/**
 * L1 feature card (spec §7): everything about the event, under a header band in the season
 * color (W8). Times (windows, requirement cutoffs) stay visible; bonuses and moves are open and
 * name windows instead of times; only the sources sit in a closed section.
 */
export function EventFeature({ event }: { event: Event }) {
  const titleId = `${itemAnchor(event.id)}-title`;
  return (
    <article id={itemAnchor(event.id)} className={styles.feature} aria-labelledby={titleId}>
      <header className={styles.featureHead}>
        <EventKicker event={event} />
        <h3 id={titleId} className={styles.featureTitle}>
          {event.title}
        </h3>
        <p className={styles.featureWhen}>
          <TimeRange window={event.window} />
        </p>
      </header>
      <div className={styles.featureBody}>
        <EventFlags event={event} />
        <p className={styles.lead}>{event.summary}</p>
        {event.description ? <p className={styles.muted}>{event.description}</p> : null}
        <WindowList event={event} />
        {event.encounters?.length ? <EncounterGroups event={event} groups={event.encounters} /> : null}
        {event.requirements?.length ? <RequirementList requirements={event.requirements} /> : null}
        <PassLink event={event} />
        {event.paid?.length ? <PaidList paid={event.paid} /> : null}
        <NoteList notes={event.notes} />
        {event.bonuses?.length ? (
          <div className={styles.part}>
            <h4 className={styles.partTitle}>Bonuses</h4>
            <BonusList event={event} bonuses={event.bonuses} />
          </div>
        ) : null}
        {event.moves?.length ? (
          <div className={styles.part}>
            <h4 className={styles.partTitle}>Moves</h4>
            <MoveList event={event} moves={event.moves} />
          </div>
        ) : null}
        <Caveats caveats={event.caveats} unknowns={event.unknowns} />
        <div className={styles.disclosures}>
          <SourceLinks ids={event.sourceIds} />
        </div>
      </div>
    </article>
  );
}

const TONES: Record<CategoryId, string> = {
  "community-day": "community",
  "community-day-classic": "community",
  "spotlight-hour": "community",
  "hatch-day": "community",
  "raid-day": "raid",
  "raid-hour": "raid",
  "max-battles": "raid",
  "go-battle-league": "battle",
  "go-pass": "pass",
  event: "event",
  "seasonal-event": "event",
  "go-tour": "event",
  "special-research": "research",
  other: "other",
};

/**
 * L2 card (W8): a band in the category's tone (category and scope, as text), then the
 * essentials; the rest under "Details" (no times inside).
 */
export function EventSummary({ event }: { event: Event }) {
  const titleId = `${itemAnchor(event.id)}-title`;
  const hasDetails = Boolean(
    event.description || event.encounters?.length || event.bonuses?.length || event.moves?.length || event.paid?.length || event.notes?.length,
  );
  return (
    <article id={itemAnchor(event.id)} className={styles.card} data-tone={TONES[event.category]} aria-labelledby={titleId}>
      <div className={styles.cardBand}>
        <EventKicker event={event} />
      </div>
      <div className={styles.cardBody}>
        <EventFlags event={event} />
        <h3 id={titleId} className={styles.summaryTitle}>
          {event.title}
        </h3>
        <p className={styles.when}>
          <TimeRange window={event.window} />
        </p>
        <p>{event.summary}</p>
        <WindowList event={event} />
        {event.requirements?.length ? <RequirementList requirements={event.requirements} /> : null}
        <PassLink event={event} />
        <Caveats caveats={event.caveats} unknowns={event.unknowns} />
        <div className={styles.disclosures}>
          {hasDetails ? (
            <Disclosure summary="Details">
              {event.description ? <p>{event.description}</p> : null}
              {event.encounters?.length ? <EncounterGroups event={event} groups={event.encounters} /> : null}
              {event.bonuses?.length ? <BonusList event={event} bonuses={event.bonuses} /> : null}
              {event.moves?.length ? <MoveList event={event} moves={event.moves} /> : null}
              {event.paid?.length ? <PaidList paid={event.paid} /> : null}
              <NoteList notes={event.notes} />
            </Disclosure>
          ) : null}
          <SourceLinks ids={event.sourceIds} />
        </div>
      </div>
    </article>
  );
}
