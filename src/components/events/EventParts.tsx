import { encounterKindLabel, simultaneousLabel, windowName } from "../../content/labels.ts";
import type { Bonus, EncounterGroup, Event, MoveUnlock, PaidOption, Requirement } from "../../content/schema/index.ts";
import { PokemonList } from "../common/PokemonName.tsx";
import { TimeRange, TimeText } from "../common/TimeText.tsx";
import styles from "./blocks.module.css";

/** Every window of an event, named and with its times (always visible). */
export function WindowList({ event }: { event: Event }) {
  if (!event.windows?.length) return null;
  return (
    <ul className={styles.windows}>
      {event.windows.map((window, index) => (
        <li key={window.id ?? index}>
          {windowName(window) ? <span className={styles.windowName}>{windowName(window)}: </span> : null}
          <TimeRange window={window} />
        </li>
      ))}
    </ul>
  );
}

const windowLabel = (event: Event, id: string | undefined) => {
  const window = id ? event.windows?.find((item) => item.id === id) : undefined;
  return window ? windowName(window) : undefined;
};

/** Encounter groups side by side (e.g. one column per Community Day day). No times inside. */
export function EncounterGroups({ event, groups }: { event: Event; groups: EncounterGroup[] }) {
  return (
    <div className={styles.groups}>
      {groups.map((group, index) => {
        const during = windowLabel(event, group.windowId);
        const together = simultaneousLabel(group.simultaneous);
        return (
          <div key={`${group.label}-${index}`} className={styles.group}>
            <h4 className={styles.groupTitle}>{group.label}</h4>
            <p className={styles.groupKind}>
              {encounterKindLabel(group)}
              {during ? ` · ${during}` : ""}
              {together ? ` · ${together}` : ""}
            </p>
            <PokemonList pokemon={group.pokemon} />
          </div>
        );
      })}
    </div>
  );
}

/** Bonuses grouped by the window they apply to, named by window ("During Featured hours"). */
export function BonusList({ event, bonuses }: { event: Event; bonuses: Bonus[] }) {
  const groups = new Map<string, Bonus[]>();
  for (const bonus of bonuses) {
    const name = windowLabel(event, bonus.windowId);
    const key = name ? `During ${name}` : "Throughout the event";
    groups.set(key, [...(groups.get(key) ?? []), bonus]);
  }
  return (
    <div className={styles.stack}>
      {[...groups].map(([heading, items]) => (
        <div key={heading}>
          {groups.size > 1 || heading !== "Throughout the event" ? <p className={styles.subhead}>{heading}</p> : null}
          <ul className={styles.bonuses}>
            {items.map((bonus, index) => (
              <li key={`${bonus.text}-${index}`}>
                {bonus.text}
                {bonus.condition ? <span className={styles.muted}> ({bonus.condition})</span> : null}
                {bonus.caveat ? <span className={styles.muted}> · {bonus.caveat}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

const METHOD_LABELS: Record<MoveUnlock["method"], string | null> = { evolve: null, raid: "in raids", catch: "when caught", other: null };

/** "Zweilous → Hydreigon: Brutal Swing", one chip each. */
export function MoveList({ event, moves }: { event: Event; moves: MoveUnlock[] }) {
  return (
    <ul className={styles.moves}>
      {moves.map((move, index) => {
        const method = METHOD_LABELS[move.method];
        const during = windowLabel(event, move.windowId);
        return (
          <li key={`${move.from}-${move.move}-${index}`}>
            {move.from}
            {move.to ? ` → ${move.to}` : ""}
            {method ? ` ${method}` : ""}: <strong>{move.move}</strong>
            {during ? <span className={styles.muted}> · {during}</span> : null}
          </li>
        );
      })}
    </ul>
  );
}

/** Requirements with their cutoff (visible, because "until" is a time). */
export function RequirementList({ requirements }: { requirements: Requirement[] }) {
  return (
    <ul className={styles.bullets}>
      {requirements.map((requirement, index) => (
        <li key={`${requirement.text}-${index}`}>
          {requirement.text}
          {requirement.until ? (
            <span className={styles.muted}>
              {" "}
              · until <TimeText point={requirement.until} />
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

const PAID_KINDS: Record<NonNullable<PaidOption["kind"]>, string> = { ticket: "Ticket", research: "Paid research", other: "Paid" };

/** Paid extras, always marked optional or not (free-to-play first, spec §7). */
export function PaidList({ paid }: { paid: PaidOption[] }) {
  return (
    <ul className={styles.paid}>
      {paid.map((item, index) => (
        <li key={`${item.text}-${index}`}>
          <span className={styles.paidKind}>
            {item.kind ? PAID_KINDS[item.kind] : "Paid"}
            {item.optional ? " · optional" : ""}
          </span>{" "}
          {item.text}
        </li>
      ))}
    </ul>
  );
}

export function NoteList({ notes }: { notes: readonly string[] | undefined }) {
  if (!notes?.length) return null;
  return (
    <ul className={styles.bullets}>
      {notes.map((note) => (
        <li key={note}>{note}</li>
      ))}
    </ul>
  );
}
