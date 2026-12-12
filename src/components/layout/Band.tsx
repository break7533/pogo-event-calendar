import type { ReactNode } from "react";
import { Container } from "./Container.tsx";
import styles from "./Band.module.css";

type Tone = "plain" | "tint" | "sand";

/**
 * A full-width section band (W8). `tint` uses the season's secondary color, `sand` its accent;
 * text on a band uses the season text color, which the validator checks against both.
 */
export function Band({ tone = "plain", className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <div className={[styles.band, tone === "plain" ? "" : (styles[tone] ?? ""), className ?? ""].join(" ").trim()}>
      <Container>{children}</Container>
    </div>
  );
}
