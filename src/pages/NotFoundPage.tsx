import { Link } from "react-router";
import { PageHeader } from "../components/common/PageHeader.tsx";
import styles from "./NotFoundPage.module.css";

export function NotFoundPage({ title = "Page not found", details = "This page does not exist." }) {
  return (
    <>
      <PageHeader title={title} lead={details} />
      <p className={styles.back}>
        <Link to="/">Go to this week's briefing</Link>
      </p>
    </>
  );
}
