import styles from "./PageHeader.module.css";

type Props = { kicker?: string; title: string; lead?: string };

/** Top of a page: optional kicker (season color), the page's h1 and a short lead. */
export function PageHeader({ kicker, title, lead }: Props) {
  return (
    <header className={styles.header}>
      {kicker ? <p className={styles.kicker}>{kicker}</p> : null}
      <h1 className={styles.title}>{title}</h1>
      {lead ? <p className={styles.lead}>{lead}</p> : null}
    </header>
  );
}
