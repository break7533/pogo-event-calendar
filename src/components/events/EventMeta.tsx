import { SCOPE_LABELS, STATUS_LABELS } from "../../content/labels.ts";
import type { Event } from "../../content/schema/index.ts";
import { CategoryLabel } from "../common/CategoryLabel.tsx";
import { VerificationLabel } from "./Attestation.tsx";
import styles from "./blocks.module.css";

/** Category · scope (with regions) · status (when not "scheduled") · verification exception. */
export function EventMeta({ event }: { event: Event }) {
  const status = STATUS_LABELS[event.status];
  const scope = event.scope === "regional" && event.regions?.length ? `Regional: ${event.regions.join(", ")}` : SCOPE_LABELS[event.scope];
  return (
    <p className={styles.meta}>
      <CategoryLabel category={event.category} />
      <span>{scope}</span>
      {status ? <span className={event.status === "cancelled" || event.status === "postponed" ? styles.disputed : undefined}>{status}</span> : null}
      <VerificationLabel verification={event.verification} />
    </p>
  );
}
