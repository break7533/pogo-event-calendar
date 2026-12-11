import { CONFIRMATION_LABELS, SCOPE_LABELS } from "../../content/labels.ts";
import type { NewsItem } from "../../content/schema/index.ts";
import { CategoryLabel } from "../common/CategoryLabel.tsx";
import { PokemonList } from "../common/PokemonName.tsx";
import { TimeRange, TimeText } from "../common/TimeText.tsx";
import { Caveats, SourceLinks, VerificationLabel } from "../events/Attestation.tsx";
import { itemAnchor } from "../events/EventCards.tsx";
import { NewLabel } from "../events/Live.tsx";
import blocks from "../events/blocks.module.css";

/** One announced item that starts after the period (spec §6 News): when, what, parts, Pokémon. */
export function NewsItemBlock({ item }: { item: NewsItem }) {
  const titleId = `${itemAnchor(item.id)}-title`;
  return (
    <article id={itemAnchor(item.id)} className={blocks.summaryBlock} aria-labelledby={titleId}>
      <p className={blocks.meta}>
        {item.category ? <CategoryLabel category={item.category} /> : null}
        <span>{CONFIRMATION_LABELS[item.confirmation]}</span>
        <VerificationLabel verification={item.verification} />
        <NewLabel id={item.id} />
      </p>
      <h3 id={titleId} className={blocks.summaryTitle}>
        {item.title}
      </h3>
      <p className={blocks.when}>
        <TimeRange window={item.occurs} />
      </p>
      {item.summary ? <p>{item.summary}</p> : null}
      {item.parts?.length ? (
        <ul className={blocks.windows}>
          {item.parts.map((part) => (
            <li key={part.label}>
              <span className={blocks.windowName}>{part.label}: </span>
              <TimeRange window={part.occurs} />
              <span className={blocks.muted}> · {SCOPE_LABELS[part.scope]}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {item.points.length > 0 ? (
        <ul className={blocks.bullets}>
          {item.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      ) : null}
      {item.pokemon?.length ? <PokemonList pokemon={item.pokemon} /> : null}
      {item.announcedOn ? (
        <p className={blocks.muted}>
          Announced <TimeText point={{ kind: "date", on: item.announcedOn }} />
        </p>
      ) : null}
      <Caveats caveats={item.caveats} unknowns={item.unknowns} />
      <div className={blocks.disclosures}>
        <SourceLinks ids={item.sourceIds} />
      </div>
    </article>
  );
}
