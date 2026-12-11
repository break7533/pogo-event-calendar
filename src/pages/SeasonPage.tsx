import { Link } from "react-router";
import type { DetectedSeason, Season } from "../content/schema/index.ts";
import { getActiveSeason, nextSeason } from "../content/seasons.ts";
import { PageHeader } from "../components/common/PageHeader.tsx";
import { Container } from "../components/layout/Container.tsx";
import { TimeRange } from "../components/common/TimeText.tsx";
import { useHydrated } from "../components/common/useHydrated.ts";
import { useNow } from "../components/common/useNow.ts";
import { useViewerTimeZone } from "../components/common/useViewerTimeZone.ts";
import styles from "./SeasonPage.module.css";

type Props = {
  /** Every registered season, for /season (date-active); just one for /seasons/:id. */
  seasons: Season[];
  /** /seasons/:id: always this season. /season: the one active at build time until mount. */
  seasonId: string | null;
  /** /season only: pick the active season by the viewer's date after mount. */
  byDate?: boolean;
  /** The latest briefing's detected season, shown while no season file exists. */
  detected?: DetectedSeason | null;
};

const officialLink = (season: Season) => season.artwork?.sourceUrl ?? season.sources.find((source) => source.type === "official")?.url;

function NotRecorded({ detected }: { detected: DetectedSeason | null | undefined }) {
  return (
    <Container spaced>
    <div className={styles.page}>
      <PageHeader kicker="Season" title="Season not yet recorded" lead="The season's dates, bonuses and colors appear here once its file has been reviewed and added." />
      {detected ? (
        <section className={styles.detected} aria-labelledby="detected-heading">
          <h2 id="detected-heading" className={styles.heading}>
            From the latest briefing
          </h2>
          <p className={styles.muted}>Not yet reviewed: details may change when the season is recorded.</p>
          <p className={styles.name}>{detected.name}</p>
          {detected.startsAt && detected.endsAt ? <TimeRange window={{ start: detected.startsAt, end: detected.endsAt }} /> : null}
          {detected.bonuses?.length ? (
            <ul className={styles.list}>
              {detected.bonuses.map((bonus) => (
                <li key={bonus}>{bonus}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}
    </div>
    </Container>
  );
}

function List({ id, title, items }: { id: string; title: string; items: string[] | undefined }) {
  if (!items?.length) return null;
  return (
    <section className={styles.section} aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`} className={styles.heading}>
        {title}
      </h2>
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

/** "/season" (date-active) and "/seasons/:id" (spec §5, §6 Season, §9). */
export function SeasonPage({ seasons, seasonId, byDate = false, detected = null }: Props) {
  const hydrated = useHydrated();
  const zone = useViewerTimeZone();
  const now = useNow();
  const clock = byDate && hydrated && zone !== undefined && now !== undefined ? { zone, now } : null;
  const season = clock ? getActiveSeason(seasons, clock.zone, clock.now) : (seasons.find((item) => item.id === seasonId) ?? null);
  if (!season) return <NotRecorded detected={detected} />;

  const upcoming = clock ? nextSeason(seasons, clock.zone, clock.now) : null;
  const link = officialLink(season);
  const notes = season.hemisphereNotes;
  return (
    <Container spaced>
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="season-title">
        <p className={styles.kicker}>Season</p>
        <h1 id="season-title" className={styles.title}>
          {season.name}
        </h1>
        <p className={styles.dates}>
          <TimeRange window={{ start: season.startsAt, end: season.endsAt }} />
        </p>
        {link ? (
          <p>
            <a href={link} rel="noopener noreferrer">
              Official season page
            </a>
          </p>
        ) : null}
      </section>
      <List id="bonuses" title="Bonuses" items={season.bonuses} />
      <List id="features" title="Features" items={season.features} />
      {notes && (notes.northern || notes.southern) ? (
        <section className={styles.section} aria-labelledby="hemispheres-heading">
          <h2 id="hemispheres-heading" className={styles.heading}>
            Hemispheres
          </h2>
          <div className={styles.hemispheres}>
            {notes.northern ? (
              <div>
                <h3 className={styles.subheading}>Northern Hemisphere</h3>
                <p>{notes.northern}</p>
              </div>
            ) : null}
            {notes.southern ? (
              <div>
                <h3 className={styles.subheading}>Southern Hemisphere</h3>
                <p>{notes.southern}</p>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
      {upcoming ? (
        <section className={styles.section} aria-labelledby="next-heading">
          <h2 id="next-heading" className={styles.heading}>
            Next season
          </h2>
          <p>
            <Link to={`/seasons/${upcoming.id}`}>{upcoming.name}</Link> · <TimeRange window={{ start: upcoming.startsAt, end: upcoming.endsAt }} />
          </p>
        </section>
      ) : null}
      {season.sources.length > 0 ? (
        <section className={styles.section} aria-labelledby="season-sources-heading">
          <h2 id="season-sources-heading" className={styles.heading}>
            Sources
          </h2>
          <ul className={styles.list}>
            {season.sources.map((source) => (
              <li key={source.id}>
                <a href={source.url} rel="noopener noreferrer">
                  {source.name}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
    </Container>
  );
}
