import type { ReactNode } from "react";
import styles from "./Disclosure.module.css";

/**
 * Native details/summary. Never put event times inside: they must stay visible (W2/W3 rule).
 * The one exception is `over`: what is already over this week may fold with its times (W8).
 * It is marked `data-over`, so tests can tell the two apart.
 */
export function Disclosure({ summary, over = false, children }: { summary: string; over?: boolean; children: ReactNode }) {
  return (
    <details className={styles.details} {...(over ? { "data-over": "" } : {})}>
      <summary className={styles.summary}>{summary}</summary>
      <div className={styles.body}>{children}</div>
    </details>
  );
}
