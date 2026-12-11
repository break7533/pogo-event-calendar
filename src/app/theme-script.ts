/**
 * Applies the season palette before the first paint (spec §4 "no flash"). `applySeasonTheme` is
 * inlined into <head> as source text, so it must stay self-contained (no imports or outer
 * variables). It injects one <style id="season-theme"> (never touching <html> attributes,
 * so hydration stays clean) and runs again on client-side navigation.
 */
import type { ThemeData } from "../content/seasons.ts";

export const THEME_STYLE_ID = "season-theme";

export function applySeasonTheme(data: ThemeData, now: number = Date.now()): string | null {
  try {
    const parts: Record<string, string> = {};
    const format = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    format.formatToParts(new Date(now)).forEach((part) => {
      parts[part.type] = part.value;
    });
    const local = `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
    const reached = (bound: ThemeData["seasons"][number]["start"]) => !bound || ("utc" in bound ? now >= bound.utc : local >= bound.local);
    const before = (bound: ThemeData["seasons"][number]["end"]) => !bound || ("utc" in bound ? now < bound.utc : local < bound.local);

    let pick: ThemeData["seasons"][number] | null = null;
    if (data.fixed !== undefined) {
      pick = data.seasons.find((season) => season.id === data.fixed) ?? null;
    } else {
      pick = data.seasons.find((season) => reached(season.start) && before(season.end)) ?? null;
    }

    let style = document.getElementById("season-theme");
    if (!style) {
      style = document.createElement("style");
      style.id = "season-theme";
      document.head.appendChild(style);
    }
    style.textContent = pick && pick.css ? pick.css : "";
    if (data.dev && !(pick && pick.css)) {
      console.warn(`GO Field Guide: ${pick ? `season "${pick.id}" has no theme` : "no season for this page"}; using the neutral palette.`);
    }
    return pick && pick.css ? pick.id : null;
  } catch {
    return null;
  }
}

/** The inline <script> body: the function source plus its data ("<" escaped for HTML). */
export const themeScript = (data: ThemeData) => `(${applySeasonTheme.toString()})(${JSON.stringify(data).replace(/</g, "\\u003c")});`;
