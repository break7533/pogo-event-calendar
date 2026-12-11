// @vitest-environment node
// W7: the build prerenders every route known from content: the static pages, every published
// week and every season file. (Paths with params come from react-router.config.ts.)
import { describe, expect, it } from "vitest";
import config from "../react-router.config.ts";
import { readSeasons, readWeeks } from "../src/content/load.server.ts";
import { publishedWeeks } from "../src/content/weeks.ts";

describe("prerender list", () => {
  it("adds one page per published week and per season to the static paths", async () => {
    const prerender = config.prerender;
    if (typeof prerender !== "function") throw new Error("prerender must be a function");
    const statics = ["/", "/events", "/news", "/season"];
    const paths = await prerender({ getStaticPaths: () => statics });
    const weeks = publishedWeeks(await readWeeks()).map((week) => `/weeks/${week.id}`);
    const seasons = (await readSeasons()).map((season) => `/seasons/${season.id}`);
    expect(paths).toEqual([...statics, ...weeks, ...seasons]);
    expect(weeks.length).toBeGreaterThan(0);
  });
});
