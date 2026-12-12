// @vitest-environment node
// Contrast check of the design tokens (spec §7: "contrast-checked in W1"), read from tokens.css.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio, TEXT_CONTRAST } from "../lib/color/contrast.ts";

const css = await readFile(path.join(import.meta.dirname, "tokens.css"), "utf8");
const tokens = new Map([...css.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map((match) => [match[1] ?? "", match[2] ?? ""]));
const color = (name: string) => {
  const value = tokens.get(name);
  if (!value) throw new Error(`Token --${name} not found in tokens.css`);
  return value;
};

// [foreground, background, minimum ratio]
const TEXT_PAIRS: [string, string, number][] = [
  ["ink", "paper", TEXT_CONTRAST],
  ["ink", "surface", TEXT_CONTRAST],
  ["ink", "surface-sunken", TEXT_CONTRAST],
  ["ink-muted", "paper", TEXT_CONTRAST],
  ["ink-muted", "surface", TEXT_CONTRAST],
  ["ink-muted", "surface-sunken", TEXT_CONTRAST],
  ["season-primary", "paper", TEXT_CONTRAST],
  ["season-primary", "surface", TEXT_CONTRAST],
  ["season-text", "season-background", TEXT_CONTRAST],
  ["season-text", "season-surface", TEXT_CONTRAST],
  ["season-text", "season-accent", TEXT_CONTRAST],
  ["season-on-primary", "season-primary", TEXT_CONTRAST],
  // W8: text on the season's tinted bands.
  ["season-text", "season-secondary", TEXT_CONTRAST],
  ["ink", "season-secondary", TEXT_CONTRAST],
  ["ink", "season-accent", TEXT_CONTRAST],
  ["ink-muted", "season-secondary", TEXT_CONTRAST],
  ["ink-muted", "season-accent", TEXT_CONTRAST],
  // W8: category tones on event cards.
  ...["community", "raid", "battle", "pass", "event", "research", "other"].flatMap((tone): [string, string, number][] => [
    ["ink", `tone-${tone}`, TEXT_CONTRAST],
    ["ink-muted", `tone-${tone}`, TEXT_CONTRAST],
  ]),
  ["status-official", "paper", TEXT_CONTRAST],
  ["status-caution", "paper", TEXT_CONTRAST],
  ["status-disputed", "paper", TEXT_CONTRAST],
  ["status-info", "paper", TEXT_CONTRAST],
  ["status-official", "surface", TEXT_CONTRAST],
  ["status-caution", "surface", TEXT_CONTRAST],
  ["status-disputed", "surface", TEXT_CONTRAST],
  ["status-info", "surface", TEXT_CONTRAST],
  // Non-text: the focus ring must stand out from the page (WCAG 1.4.11).
  ["focus", "paper", 3],
  ["focus", "surface", 3],
];

describe("design tokens", () => {
  it.each(TEXT_PAIRS)("--%s on --%s reaches %s:1", (foreground, background, minimum) => {
    expect(contrastRatio(color(foreground), color(background))).toBeGreaterThanOrEqual(minimum);
  });
});
