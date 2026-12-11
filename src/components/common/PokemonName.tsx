import { Star } from "lucide-react";
import { pokemonMarks, sharedShinyLabel, shinyLabel } from "../../content/labels.ts";
import type { PokemonRef } from "../../content/schema/index.ts";
import styles from "./PokemonName.module.css";

const PLAIN_SHINY = "Shiny";

/**
 * A Pokémon as a chip (W8): a star when it can be Shiny, a dashed outline and "Rarer" when it is
 * rarer, the other marks as text. A plain "Shiny" is the star plus hidden text; other Shiny
 * labels ("boosted odds", "No Shiny") show in words. `shiny={false}` leaves the label to the list.
 */
export function PokemonName({ pokemon, shiny = true }: { pokemon: PokemonRef; shiny?: boolean }) {
  const label = shinyLabel(pokemon.shiny);
  const marks = pokemonMarks(pokemon, { shiny: false });
  return (
    <span className={[styles.chip, pokemon.rarer ? styles.rarer : "", pokemon.note ? styles.withNote : ""].join(" ").trim()}>
      {pokemon.shiny?.availability === "available" ? (
        <Star className={styles.star} aria-hidden="true" size={12} strokeWidth={2} fill="currentColor" />
      ) : null}
      <span className={styles.name}>{pokemon.name}</span>
      {shiny && label ? label === PLAIN_SHINY ? <span className="visually-hidden">{label}</span> : <span className={styles.mark}>{label}</span> : null}
      {marks.map((mark) => (
        <span key={mark} className={styles.mark}>
          {mark}
        </span>
      ))}
      {pokemon.note ? <span className={styles.note}>{pokemon.note}</span> : null}
    </span>
  );
}

/** Pokémon as a row of chips. A Shiny label they all share, other than plain "Shiny", is said once. */
export function PokemonList({ pokemon }: { pokemon: PokemonRef[] }) {
  const shared = sharedShinyLabel(pokemon);
  const sayOnce = shared !== null && shared !== PLAIN_SHINY;
  return (
    <>
      {sayOnce ? <p className={styles.shared}>All: {shared}</p> : null}
      <ul className={styles.list}>
        {pokemon.map((item, index) => (
          <li key={`${item.name}-${index}`}>
            <PokemonName pokemon={item} shiny={!sayOnce} />
          </li>
        ))}
      </ul>
    </>
  );
}

/** Says what the star on a chip means; shown once above a block of chips. */
export function ShinyLegend() {
  return (
    <p className={styles.legend}>
      <Star className={styles.star} aria-hidden="true" size={12} strokeWidth={2} fill="currentColor" />
      Shiny available
    </p>
  );
}
