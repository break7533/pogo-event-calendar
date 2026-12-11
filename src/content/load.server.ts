/**
 * Reads the content files at build time (route loaders run during prerender). Node only: the
 * `.server` suffix keeps it out of the browser bundle. CI validates every file first; a file
 * that fails the schema here stops the build instead of rendering a broken page.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { WeekSchema, type Week } from "./schema/index.ts";

export const WEEKS_DIR = path.resolve("content/weeks");

export async function readWeeks(dir: string = WEEKS_DIR): Promise<Week[]> {
  const names = await readdir(dir).then(
    (entries) => entries.filter((name) => name.endsWith(".json")).sort(),
    (error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return [];
      throw error;
    },
  );
  return Promise.all(
    names.map(async (name) => {
      const file = path.join(dir, name);
      const result = WeekSchema.safeParse(JSON.parse(await readFile(file, "utf8")));
      if (!result.success) throw new Error(`${file} does not match the week schema. Run npm run validate.`);
      return result.data;
    }),
  );
}
