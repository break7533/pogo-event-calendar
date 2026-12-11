import type { Event } from "../../content/schema/index.ts";
import { Disclosure } from "../common/Disclosure.tsx";
import { TimeRange } from "../common/TimeText.tsx";
import { Caveats, SourceLinks } from "./Attestation.tsx";
import { EventMeta } from "./EventMeta.tsx";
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
 * L1 feature card (spec §7): everything about the event. Times (windows, requirement cutoffs)
 * stay visible; bonuses and moves sit in closed sections and name windows instead of times.
 */
export function EventFeature({ event }: { event: Event }) {
  const titleId = `${itemAnchor(event.id)}-title`;
  return (
    <article id={itemAnchor(event.id)} className={styles.feature} aria-labelledby={titleId}>
      <EventMeta event={event} />
      <h3 id={titleId} className={styles.featureTitle}>
        {event.title}
      </h3>
      <p className={styles.when}>
        <TimeRange window={event.window} />
      </p>
      <p>{event.summary}</p>
      {event.description ? <p className={styles.muted}>{event.description}</p> : null}
      <WindowList event={event} />
      {event.encounters?.length ? <EncounterGroups event={event} groups={event.encounters} /> : null}
      {event.requirements?.length ? <RequirementList requirements={event.requirements} /> : null}
      <PassLink event={event} />
      {event.paid?.length ? <PaidList paid={event.paid} /> : null}
      <NoteList notes={event.notes} />
      <Caveats caveats={event.caveats} unknowns={event.unknowns} />
      <div className={styles.disclosures}>
        {event.bonuses?.length ? (
          <Disclosure summary={`Bonuses (${event.bonuses.length})`}>
            <BonusList event={event} bonuses={event.bonuses} />
          </Disclosure>
        ) : null}
        {event.moves?.length ? (
          <Disclosure summary={`Moves (${event.moves.length})`}>
            <MoveList event={event} moves={event.moves} />
          </Disclosure>
        ) : null}
        <SourceLinks ids={event.sourceIds} />
      </div>
    </article>
  );
}

/** L2 compact block: the essentials visible, the rest under "Details" (no times inside). */
export function EventSummary({ event }: { event: Event }) {
  const titleId = `${itemAnchor(event.id)}-title`;
  const hasDetails = Boolean(
    event.description || event.encounters?.length || event.bonuses?.length || event.moves?.length || event.paid?.length || event.notes?.length,
  );
  return (
    <article id={itemAnchor(event.id)} className={styles.summaryBlock} aria-labelledby={titleId}>
      <EventMeta event={event} />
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
    </article>
  );
}
