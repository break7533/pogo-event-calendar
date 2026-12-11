/**
 * docs/fixture-coverage.md as data: one row per preview line (line, excerpt, kind, paths), the
 * path resolver, and the texts a rendered page must show for a value at a path (W3 "done when").
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pokemonMarks, shinyLabel, simultaneousLabel } from "../../src/content/labels.ts";
import { formatTimePoint, formatWindow, type TimePoint, type TimeWindow } from "../../src/lib/time/index.ts";

export type CoverageRow = { line: number; excerpt: string; kind: string; paths: string[] };

const root = path.resolve(import.meta.dirname, "../..");

export async function readCoverageRows(): Promise<CoverageRow[]> {
  const doc = await readFile(path.join(root, "docs/fixture-coverage.md"), "utf8");
  return doc
    .split("\n")
    .filter((text) => /^\| \d+ \|/.test(text))
    .map((text) => {
      const cells = text.split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, "|"));
      const [, line = "", excerpt = "", kind = "", paths = ""] = cells;
      return {
        line: Number(line),
        excerpt: excerpt.replace(/^`|`$/g, ""),
        kind,
        paths: [...paths.matchAll(/`([^`]+)`/g)].map((match) => match[1] ?? ""),
      };
    });
}

/** Resolves "events[some-id].windows[0].start": [n] = index, [id] = array item with that `id`. */
export function resolvePath(document: unknown, pointer: string): unknown {
  let node: unknown = document;
  for (const [, name, selector] of pointer.matchAll(/([^.[\]]+)|\[([^\]]+)\]/g)) {
    if (name !== undefined) {
      node = node && typeof node === "object" ? (node as Record<string, unknown>)[name] : undefined;
    } else if (Array.isArray(node) && selector !== undefined) {
      node = /^\d+$/.test(selector)
        ? node[Number(selector)]
        : node.find((item) => (item as { id?: unknown } | null)?.id === selector);
    } else {
      return undefined;
    }
    if (node === undefined) return undefined;
  }
  return node;
}

const TIME_KINDS = new Set(["local", "zoned", "date", "month", "unknown"]);
const isTimePoint = (value: unknown): value is TimePoint =>
  Boolean(value && typeof value === "object" && TIME_KINDS.has((value as { kind?: unknown }).kind as string));
const isWindow = (value: unknown): value is TimeWindow =>
  Boolean(value && typeof value === "object" && isTimePoint((value as TimeWindow).start) && isTimePoint((value as TimeWindow).end));

/** Keys whose values are machine data (ids, enums, references), never shown as such. */
const MACHINE_KEYS = new Set([
  "id",
  "refId",
  "refIds",
  "eventId",
  "windowId",
  "sourceIds",
  "featuredEventIds",
  "species",
  "form",
  "variant",
  "kind",
  "raidTier",
  "category",
  "status",
  "scope",
  "method",
  "tier",
  "verification",
  "rank",
  "optional",
  "hemisphere",
  "confirmation",
]);

/**
 * The texts the page must contain for a value: strings as written, windows and points as
 * formatted, and the labels derived from flags (Shiny, Rarer, Special Background, …).
 */
export function expectedTexts(value: unknown, key?: string): string[] {
  if (value === null || value === undefined || typeof value === "number") return [];
  if (typeof value === "string") return key && MACHINE_KEYS.has(key) ? [] : [value];
  if (typeof value === "boolean") {
    if (key === "simultaneous") return [simultaneousLabel(value) ?? ""];
    if (key === "rarer" && value) return ["Rarer"];
    if (key === "specialBackground" && value) return ["Special Background"];
    return [];
  }
  if (Array.isArray(value)) return value.flatMap((item) => expectedTexts(item, key));
  if (isWindow(value)) return [formatWindow(value).text];
  if (isTimePoint(value)) return value.kind === "unknown" ? [] : [formatTimePoint(value).text];
  const object = value as Record<string, unknown>;
  if ("availability" in object) return [shinyLabel(object as never) ?? ""].filter(Boolean);
  if ("name" in object && "species" in object) {
    return [object.name as string, ...pokemonMarks(object as never), ...expectedTexts(object.note, "note")];
  }
  return Object.entries(object).flatMap(([childKey, child]) => (MACHINE_KEYS.has(childKey) ? [] : expectedTexts(child, childKey)));
}

/** Collapses whitespace so texts compare across element boundaries. */
export const normalize = (text: string) => text.replace(/\s+/g, " ").trim();
