import { Link } from "react-router";
import { isDated, type NewsEntry } from "../content/aggregate.ts";
import { itemHref } from "../content/links.ts";
import { formatDate } from "../lib/time/index.ts";
import { PageHeader } from "../components/common/PageHeader.tsx";
import { Container } from "../components/layout/Container.tsx";
import { ItemContext } from "../components/events/context.ts";
import { NewsItemBlock } from "../components/news/NewsItemBlock.tsx";
import styles from "./NewsPage.module.css";

type Props = { items: NewsEntry[]; latestId: string | null };

const NO_NEW = new Set<string>();

function Group({ id, title, items, latestId }: { id: string; title: string; items: NewsEntry[]; latestId: string | null }) {
  if (items.length === 0) return null;
  return (
    <section className={styles.group} aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`} className={styles.heading}>
        {title}
      </h2>
      <div>
        {items.map((item) => (
          // Each item cites the sources of the week it came from; live labels ("Ended") apply.
          <ItemContext key={item.id} value={{ sources: new Map(item.sources.map((source) => [source.id, source])), showVerification: true, live: true, newIds: NO_NEW }}>
            <NewsItemBlock item={item}>
              <p className={styles.from}>
                <Link to={itemHref(item.weekId, item.id, latestId)}>In the briefing for the week of {formatDate(item.weekId, { weekday: "none", month: "long", year: true })}</Link>
              </p>
            </NewsItemBlock>
          </ItemContext>
        ))}
      </div>
    </section>
  );
}

/** "/news": announcements from every briefing, merged; dated first, then pending (spec §5, §6). */
export function NewsPage({ items, latestId }: Props) {
  const dated = items.filter(isDated);
  const pending = items.filter((item) => !isDated(item));
  return (
    <>
      <PageHeader kicker="News" title="Coming soon" lead="Announced events from the weekly briefings: dated ones first, then those with dates or details still pending." />
    <Container spaced>
    <div className={styles.page}>
      <Group id="dated" title="Dated" items={dated} latestId={latestId} />
      <Group id="pending" title="Dates or details pending" items={pending} latestId={latestId} />
      {items.length === 0 ? <p className={styles.empty}>No announcements yet.</p> : null}
    </div>
    </Container>
    </>
  );
}
