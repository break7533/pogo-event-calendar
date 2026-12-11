import { SCOPE_LABELS, STATUS_LABELS } from "../../content/labels.ts";
import type { Event } from "../../content/schema/index.ts";
import { CategoryLabel } from "../common/CategoryLabel.tsx";
import { windowLiveStatus } from "../../content/live.ts";
import { VerificationLabel } from "./Attestation.tsx";
import { useLiveClock } from "./context.ts";
import { LiveLabel, NewLabel } from "./Live.tsx";
import styles from "./blocks.module.css";

/**
 * Category · scope (with regions) · status (when not "scheduled") · verification exception ·
 * "New this week" · live status (latest week only, after mount).
 */
export function EventMeta({ event }: { event: Event }) {
  const clock = useLiveClock();
  const status = STATUS_LABELS[event.status];
  const scope = event.scope === "regional" && event.regions?.length ? `Regional: ${event.regions.join(", ")}` : SCOPE_LABELS[event.scope];
  return (
    <p className={styles.meta}>
      <CategoryLabel category={event.category} />
      <span>{scope}</span>
      {status ? <span className={event.status === "cancelled" || event.status === "postponed" ? styles.disputed : undefined}>{status}</span> : null}
      <VerificationLabel verification={event.verification} />
      <NewLabel id={event.id} />
      <LiveLabel status={clock ? windowLiveStatus(event.window, clock.zone, clock.now) : null} />
    </p>
  );
}
