import type { ReactNode } from "react";
import styles from "./Container.module.css";

/**
 * The page's content width and side gutter. `main` itself is full width (W8), so season bands
 * can run edge to edge; everything inside them sits in a Container. `spaced` adds the top gap a
 * page without a band starts with.
 */
export function Container({ children, spaced = false, className }: { children: ReactNode; spaced?: boolean; className?: string }) {
  return <div className={[styles.container, spaced ? styles.spaced : "", className ?? ""].join(" ").trim()}>{children}</div>;
}
