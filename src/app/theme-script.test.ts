import { afterEach, describe, expect, it, vi } from "vitest";
import { readFixture } from "../../tests/support/fixtures.ts";
import { SeasonSchema, type Season } from "../content/schema/index.ts";
import { themeSeasons, type ThemeData } from "../content/seasons.ts";
import { civilToInstant, getViewerTimeZone } from "../lib/time/index.ts";
import { applySeasonTheme, themeScript } from "./theme-script.ts";

// A test season with a palette that differs from the neutral fallback, so the switch is visible.
const base = SeasonSchema.parse(await readFixture("seasons/example-season.json"));
const season: Season = { ...base, theme: { version: 1, light: { ...base.theme!.light, primary: "#7A2E8E" } } };
const data: ThemeData = { seasons: themeSeasons([season]), dev: false };
// Local times: the season starts Tue 1 Dec 2026 10:00 in the viewer's own zone.
const local = (day: number, hour: number, month = 12, year = 2026) => civilToInstant({ year, month, day, hour, minute: 0 }, getViewerTimeZone());
const styleText = () => document.getElementById("season-theme")?.textContent ?? null;

afterEach(() => {
  document.getElementById("season-theme")?.remove();
  vi.restoreAllMocks();
});

describe("applySeasonTheme (the head script)", () => {
  it("switches the theme on the season's start date", () => {
    expect(applySeasonTheme(data, local(1, 9))).toBeNull();
    expect(styleText()).toBe("");
    expect(applySeasonTheme(data, local(1, 10))).toBe("example-season");
    expect(styleText()).toContain("--season-primary:#7A2E8E");
  });

  it("goes back to neutral when the season ends", () => {
    expect(applySeasonTheme(data, local(1, 10, 3, 2027))).toBeNull();
    expect(styleText()).toBe("");
  });

  it("uses a page's pinned season regardless of the date, and neutral when pinned to none", () => {
    expect(applySeasonTheme({ ...data, fixed: "example-season" }, local(1, 9, 6, 2027))).toBe("example-season");
    expect(applySeasonTheme({ ...data, fixed: null }, local(11, 12))).toBeNull();
    expect(styleText()).toBe("");
  });

  it("warns in dev only when it falls back to neutral", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    applySeasonTheme({ seasons: [], dev: false }, local(11, 12));
    expect(warn).not.toHaveBeenCalled();
    applySeasonTheme({ seasons: [], dev: true }, local(11, 12));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("neutral palette"));
  });

  it("runs as the inline script text (self-contained, with its data)", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(local(11, 12));
    new Function(themeScript(data))();
    vi.useRealTimers();
    expect(styleText()).toContain("--season-primary:#7A2E8E");
  });

  it("escapes '<' so the data cannot close the script tag", () => {
    const tricky: ThemeData = { seasons: [{ id: "x", start: null, end: null, css: "</script><b>" }], dev: false };
    expect(themeScript(tricky)).not.toContain("</script>");
  });
});
