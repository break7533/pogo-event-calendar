import type { ReactNode } from "react";
import styles from "./Disclosure.module.css";

/** Native details/summary. Never put event times inside: they must stay visible (W2/W3 rule). */
export function Disclosure({ summary, children }: { summary: string; children: ReactNode }) {
  return (
    <details className={styles.details}>
      <summary className={styles.summary}>{summary}</summary>
      <div className={styles.body}>{children}</div>
    </details>
  );
}
