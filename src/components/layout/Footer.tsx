import styles from "./Footer.module.css";
import { DISCLAIMER } from "./nav.ts";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <p className={styles.disclaimer}>{DISCLAIMER}</p>
        <p className={styles.attribution}>
          Event details come from official Pokémon GO announcements and established community trackers. Each item
          lists its sources.
        </p>
      </div>
    </footer>
  );
}
