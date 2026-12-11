/**
 * A week file that fails the schema would otherwise get no content rules at all, so one CI pass
 * shows only the schema errors and the rest (period, ids, references…) surface after those are
 * fixed. Salvage drops the list items that fail their own schema, so the rules can run on the
 * rest. Paths in the issues are mapped back to the indexes in the file.
 */
import { z } from "zod";
import { WeekSchema, type Week } from "../schema/index.ts";

export type Salvage = {
  week: Week;
  /** Top-level lists that lost items, e.g. "news". */
  sections: ReadonlySet<string>;
  /** Ids of the dropped items. */
  ids: ReadonlySet<string>;
  /** Where the dropped items are in the file, e.g. "news[3]". */
  paths: string[];
  /** Rewrites "news[2]" in a path or message from the salvaged week to the file's index. */
  remap: (text: string) => string;
};

/** Null when nothing can be salvaged: no list item fails, or the rest still fails the schema. */
export function salvageWeek(data: unknown): Salvage | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const raw = data as Record<string, unknown>;
  const copy: Record<string, unknown> = { ...raw };
  const kept = new Map<string, number[]>();
  const sections = new Set<string>();
  const ids = new Set<string>();
  const paths: string[] = [];

  for (const [key, schema] of Object.entries(WeekSchema.shape)) {
    const value = raw[key];
    if (!(schema instanceof z.ZodArray) || !Array.isArray(value)) continue;
    const indexes: number[] = [];
    value.forEach((item: unknown, index) => {
      if (schema.element.safeParse(item).success) {
        indexes.push(index);
        return;
      }
      sections.add(key);
      paths.push(`${key}[${index}]`);
      const id = item && typeof item === "object" ? (item as { id?: unknown }).id : undefined;
      if (typeof id === "string") ids.add(id);
    });
    copy[key] = indexes.map((index) => value[index]);
    kept.set(key, indexes);
  }
  if (sections.size === 0) return null;

  const result = WeekSchema.safeParse(copy);
  if (!result.success) return null;

  const pattern = new RegExp(`(?<![\\w.])(${[...kept.keys()].join("|")})\\[(\\d+)\\]`, "g");
  const remap = (text: string) =>
    text.replace(pattern, (match, key: string, index: string) => {
      const original = kept.get(key)?.[Number(index)];
      return original === undefined ? match : `${key}[${original}]`;
    });
  return { week: result.data, sections, ids, paths, remap };
}
