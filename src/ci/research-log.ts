/**
 * Research log check. The research task lists every page it opened in the PR body, one per line:
 * "<URL> — <id of the item it supports>", "<URL> — list" or "<URL> — excluded: <reason>". An id
 * named there that is not in the file usually means an item was researched and then dropped.
 * The research commit's own version of the file counts too: an id it had is not "dropped" when
 * the fix task later renamed or correctly removed it.
 * Only dated ids ("…-2026-12-08") are checked, so plain words after the dash are not mistaken for
 * ids. The PR body is data: it is parsed, never run.
 */
import type { Issue } from "../content/validate/index.ts";

export type LogEntry = { url: string; ids: string[] };

const LINE_RE = /^\s*(?:[-*]\s+)?<?(https?:\/\/[^\s>]+)>?\s+[—–-]{1,2}\s+(.+)$/;
const DATED_ID_RE = /(?<![\w-])[a-z0-9]+(?:-[a-z0-9]+)*-\d{4}-\d{2}(?:-\d{2})?(?![\w-])/g;

/** Log lines that name items (not "list" or "excluded" lines). */
export function parseResearchLog(body: string): LogEntry[] {
  return body.split(/\r?\n/).flatMap((line) => {
    const match = LINE_RE.exec(line);
    if (!match) return [];
    const [, url, rest] = match as unknown as [string, string, string];
    if (/^(?:list|excluded)\b/i.test(rest.trim())) return [];
    const ids = rest.match(DATED_ID_RE) ?? [];
    return ids.length > 0 ? [{ url, ids }] : [];
  });
}

type Loose = Record<string, unknown>;
const list = (value: unknown): Loose[] => (Array.isArray(value) ? (value as Loose[]) : []);

/** Ids of events, rotations, news and deadlines; works on files that fail the schema too. */
function itemIds(data: unknown): Set<string> {
  const week = (data && typeof data === "object" ? data : {}) as Loose;
  const items = [...list(week.events), ...list(week.rotations), ...list(week.news), ...list(week.deadlines)];
  return new Set(items.flatMap((item) => (typeof item.id === "string" ? [item.id] : [])));
}

/**
 * The research task's version of the file: the first of the PR's versions (oldest first) that
 * has any items. A tool that creates the file empty and fills it in later commits writes
 * placeholders first (`{}` in PR #41), which must not count as the research version.
 */
export function researchVersionOf(versions: Iterable<unknown>): unknown {
  for (const version of versions) if (itemIds(version).size > 0) return version;
  return undefined;
}

/**
 * Ids the log names that neither the file nor the research commit's version of it (`research`,
 * see researchVersionOf) has. Without `research`, only the file counts.
 */
export function researchLogIssues(body: string, data: unknown, file: string, research?: unknown): Issue[] {
  const known = new Set([...itemIds(data), ...(research === undefined ? [] : itemIds(research))]);
  const missing = new Map<string, string>();
  for (const entry of parseResearchLog(body)) {
    for (const id of entry.ids) if (!known.has(id) && !missing.has(id)) missing.set(id, entry.url);
  }
  return [...missing].map(([id, url]) => ({
    level: "warning",
    rule: "research-log",
    file,
    message: `The research log names "${id}" (${url}), but the file has no item with that id. Add the item from that page, or check the id.`,
  }));
}
