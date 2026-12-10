/** Primary navigation (spec §5). Archive comes later. */
export const NAV_ITEMS = [
  { to: "/", label: "This week", end: true },
  { to: "/events", label: "Events", end: false },
  { to: "/news", label: "News", end: false },
  { to: "/season", label: "Season", end: false },
] as const;

export const SITE_NAME = "GO Field Guide";

export const DISCLAIMER =
  "GO Field Guide is an unofficial fan site, not affiliated with or endorsed by Niantic, Nintendo, The Pokémon Company or Game Freak. Pokémon and Pokémon GO are trademarks of their respective owners.";
