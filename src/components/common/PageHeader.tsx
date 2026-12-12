import type { ReactNode } from "react";
import { Container } from "../layout/Container.tsx";
import styles from "./PageHeader.module.css";

type Props = { kicker?: string; title: string; lead?: string; children?: ReactNode };

/** Top of a page as a full-width band in the season primary (W8): kicker, the page's h1, a lead and extras. */
export function PageHeader({ kicker, title, lead, children }: Props) {
  return (
    <header className={styles.band}>
      <Container className={styles.header}>
        {kicker ? <p className={styles.kicker}>{kicker}</p> : null}
        <h1 className={styles.title}>{title}</h1>
        {lead ? <p className={styles.lead}>{lead}</p> : null}
        {children}
      </Container>
    </header>
  );
}
