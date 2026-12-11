import { SCOPE_LABELS, STATUS_LABELS } from "../../content/labels.ts";
import type { Event } from "../../content/schema/index.ts";
import { CategoryLabel } from "../common/CategoryLabel.tsx";
import { windowLiveStatus } from "../../content/live.ts";
import { VerificationLabel } from "./Attestation.tsx";
import { useLiveClock } from "./context.ts";
import { LiveLabel, NewLabel } from "./Live.tsx";
import styles from "./blocks.module.css";

const scopeText = (event: Event) =>
  event.scope === "regional" && event.regions?.length ? `Regional: ${event.regions.join(", ")}` : SCOPE_LABELS[event.scope];

/** Category · scope (with regions). */
function KickerParts({ event }: { event: Event }) {
  return (
    <>
      <CategoryLabel category={event.category} />
      <span>{scopeText(event)}</span>
    </>
  );
}

/** Status (when not "scheduled") · verification exception · "New this week" · live status (latest week, after mount). */
function FlagParts({ event }: { event: Event }) {
  const clock = useLiveClock();
  const status = STATUS_LABELS[event.status];
  return (
    <>
      {status ? <span className={event.status === "cancelled" || event.status === "postponed" ? styles.disputed : undefined}>{status}</span> : null}
      <VerificationLabel verification={event.verification} />
      <NewLabel id={event.id} />
      <LiveLabel status={clock ? windowLiveStatus(event.window, clock.zone, clock.now) : null} />
    </>
  );
}

/** Kicker and flags on one line (compact blocks). */
export function EventMeta({ event }: { event: Event }) {
  return (
    <p className={styles.meta}>
      <KickerParts event={event} />
      <FlagParts event={event} />
    </p>
  );
}

/** Category and scope only: the feature card's header band, in the band's text color. */
export function EventKicker({ event }: { event: Event }) {
  return (
    <p className={styles.kicker}>
      <KickerParts event={event} />
    </p>
  );
}

/** The flags only, under the feature card's header; hidden by CSS when there are none. */
export function EventFlags({ event }: { event: Event }) {
  return (
    <p className={styles.meta}>
      <FlagParts event={event} />
    </p>
  );
}
