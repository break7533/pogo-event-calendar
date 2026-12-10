/** Validator issue model, shared by all rules. */

export type Level = "error" | "warning";

export type Issue = {
  level: Level;
  /** Stable rule id, e.g. "ref-unresolved". */
  rule: string;
  /** Repo-relative path of the content file. */
  file: string;
  /** Location inside the file, e.g. "events[2].window". */
  path?: string;
  message: string;
};

/** A content file as read from disk: parsed JSON, not yet schema-checked. */
export type ContentFile = { file: string; data: unknown };

export type Report = (level: Level, rule: string, path: string | undefined, message: string) => void;

export function reporter(file: string, issues: Issue[]): Report {
  return (level, rule, path, message) => {
    issues.push(path === undefined ? { level, rule, file, message } : { level, rule, file, path, message });
  };
}

/** ["events", 2, "window"] → "events[2].window". */
export function formatPath(path: readonly PropertyKey[]): string {
  return path.reduce<string>((text, key) => {
    if (typeof key === "number") return `${text}[${key}]`;
    return text === "" ? String(key) : `${text}.${String(key)}`;
  }, "");
}

/** Last segment of a slash-separated path. */
export const baseName = (file: string) => file.split("/").pop() ?? file;

/** A trailing YYYY-MM-DD or YYYY-MM on an id. */
export const DATE_SUFFIX_RE = /-(\d{4}-\d{2}(?:-\d{2})?)$/;

export function sortIssues(issues: Issue[]): Issue[] {
  const levelRank = (level: Level) => (level === "error" ? 0 : 1);
  return [...issues].sort(
    (a, b) =>
      a.file.localeCompare(b.file) ||
      levelRank(a.level) - levelRank(b.level) ||
      (a.path ?? "").localeCompare(b.path ?? "", "en", { numeric: true }) ||
      a.rule.localeCompare(b.rule),
  );
}
