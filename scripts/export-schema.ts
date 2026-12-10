// Writes schema/week.schema.json from the Zod week schema. Run: npm run schema
// A test (src/content/schema/schema.test.ts) fails when the committed file is out of date.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { renderWeekJsonSchema, WEEK_JSON_SCHEMA_PATH } from "../src/content/schema/json-schema.ts";

const target = path.resolve(import.meta.dirname, "..", WEEK_JSON_SCHEMA_PATH);
await mkdir(path.dirname(target), { recursive: true });
await writeFile(target, renderWeekJsonSchema());
console.log(`Wrote ${WEEK_JSON_SCHEMA_PATH}`);
