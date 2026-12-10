/**
 * Published weeks are immutable (spec §4, D14): compared with a base revision (e.g. `main`),
 * a published week may only gain new `corrections[]` entries.
 */
import { baseName, type ContentFile, type Issue } from "./issues.ts";

/** JSON text with object keys sorted, so key order never counts as a change. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

type Loose = Record<string, unknown>;
const asObject = (value: unknown): Loose => (value && typeof value === "object" ? (value as Loose) : {});

export function compareWithBase(base: ContentFile[], current: ContentFile[]): Issue[] {
  const issues: Issue[] = [];
  const currentByName = new Map(current.map((file) => [baseName(file.file), file]));

  for (const before of base) {
    const old = asObject(before.data);
    if (old.contentStatus !== "published") continue;
    const now = currentByName.get(baseName(before.file));
    if (!now) {
      issues.push({ level: "error", rule: "published-deleted", file: before.file, message: "A published week was deleted. Published weeks are never removed." });
      continue;
    }
    const next = asObject(now.data);
    const { corrections: oldCorrections = [], ...oldRest } = old;
    const { corrections: newCorrections = [], ...newRest } = next;
    if (canonical(oldRest) !== canonical(newRest)) {
      issues.push({ level: "error", rule: "published-changed", file: now.file, message: "A published week was edited. Only new corrections[] entries may be added." });
    }
    const kept = Array.isArray(oldCorrections) && Array.isArray(newCorrections)
      && oldCorrections.every((entry, i) => canonical(entry) === canonical(newCorrections[i]));
    if (!kept) {
      issues.push({ level: "error", rule: "published-changed", file: now.file, path: "corrections", message: "Existing corrections[] entries were changed or removed. Only append new ones." });
    }
  }
  return issues;
}
