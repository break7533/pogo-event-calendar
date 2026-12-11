import { pokemonMarks, sharedShinyLabel } from "../../content/labels.ts";
import type { PokemonRef } from "../../content/schema/index.ts";
import styles from "./PokemonName.module.css";

/** A Pokémon's name with its marks as text (Shiny, Rarer, Special Background, hemisphere). */
export function PokemonName({ pokemon, shiny = true }: { pokemon: PokemonRef; shiny?: boolean }) {
  const marks = pokemonMarks(pokemon, { shiny });
  return (
    <span className={styles.pokemon}>
      <span className={styles.name}>{pokemon.name}</span>
      {marks.map((mark) => (
        <span key={mark} className={styles.mark}>
          {mark}
        </span>
      ))}
      {pokemon.note ? <span className={styles.note}>{pokemon.note}</span> : null}
    </span>
  );
}

/** A list of Pokémon, one per line. A Shiny mark they all share is said once, above the list. */
export function PokemonList({ pokemon }: { pokemon: PokemonRef[] }) {
  const shared = sharedShinyLabel(pokemon);
  return (
    <>
      {shared ? <p className={styles.shared}>All: {shared}</p> : null}
      <ul className={styles.list}>
        {pokemon.map((item, index) => (
          <li key={`${item.name}-${index}`}>
            <PokemonName pokemon={item} shiny={shared === null} />
          </li>
        ))}
      </ul>
    </>
  );
}
