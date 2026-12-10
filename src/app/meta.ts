import { SITE_NAME } from "../components/layout/nav.ts";

const DESCRIPTION = "Unofficial Pokémon GO weekly briefing and event calendar for players worldwide.";

/** `<title>` and description for a route: "Events · GO Field Guide". */
export function pageMeta(title?: string, description = DESCRIPTION) {
  return [{ title: title ? `${title} · ${SITE_NAME}` : SITE_NAME }, { name: "description", content: description }];
}
