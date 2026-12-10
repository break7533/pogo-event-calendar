/** JSON Schema export of the week schema (`npm run schema` → schema/week.schema.json). */
import { z } from "zod";
import { WeekSchema } from "./week.ts";

/** Repo-relative path of the generated file. */
export const WEEK_JSON_SCHEMA_PATH = "schema/week.schema.json";

/**
 * Draft 2020-12 JSON Schema for a week, as formatted file text. Shapes, enums and string
 * patterns carry over; value checks done in code (real dates, IANA zones) do not.
 */
export function renderWeekJsonSchema(): string {
  const schema = z.toJSONSchema(WeekSchema, { target: "draft-2020-12", reused: "inline" });
  return `${JSON.stringify(schema, null, 2)}\n`;
}
