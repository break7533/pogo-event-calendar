/** Test helpers: read fixtures and apply JSON Patch (RFC 6902 add/remove/replace) to them. */
import { readFile } from "node:fs/promises";
import path from "node:path";

export const FIXTURES = path.resolve(import.meta.dirname, "../fixtures");

export async function readFixture(relative: string): Promise<unknown> {
  return JSON.parse(await readFile(path.join(FIXTURES, relative), "utf8"));
}

export type PatchOp =
  | { op: "add" | "replace"; path: string; value: unknown }
  | { op: "remove"; path: string };

const unescape = (token: string) => token.replace(/~1/g, "/").replace(/~0/g, "~");

/** Applies patch operations to a copy of `document`. Throws if a path does not exist. */
export function applyPatch(document: unknown, ops: readonly PatchOp[]): unknown {
  const root = { value: structuredClone(document) };
  for (const op of ops) {
    const tokens = op.path.split("/").slice(1).map(unescape);
    let parent: unknown = root;
    let key: string = "value";
    for (const token of tokens) {
      parent = (parent as Record<string, unknown>)[key];
      if (parent === null || typeof parent !== "object") throw new Error(`Patch path not found: ${op.path}`);
      key = token;
    }
    if (Array.isArray(parent)) {
      const index = key === "-" ? parent.length : Number(key);
      if (!Number.isInteger(index) || index < 0 || index > parent.length) throw new Error(`Bad array index in ${op.path}`);
      if (op.op === "add") parent.splice(index, 0, op.value);
      else if (op.op === "remove") parent.splice(index, 1);
      else parent[index] = op.value;
    } else {
      const object = parent as Record<string, unknown>;
      if (op.op !== "add" && !(key in object)) throw new Error(`Patch path not found: ${op.path}`);
      if (op.op === "remove") delete object[key];
      else object[key] = op.value;
    }
  }
  return root.value;
}
