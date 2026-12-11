/**
 * Building blocks shared by the week and season schemas (spec §8). Objects are strict: unknown
 * keys are errors. Cross-field and cross-file rules (references, ordering, Sunday ids…) belong to
 * the validator (F5), not here.
 */
import { z } from "zod";
import { CATEGORY_IDS } from "../categories.ts";
import {
  isIsoDate,
  isLocalDateTime,
  isTimeOfDay,
  isValidDailyHours,
  isValidTimeZone,
  isYearMonth,
} from "../../lib/time/index.ts";

/** Non-empty text (not only whitespace). */
export const TextSchema = z.string().regex(/\S/, "must not be empty").meta({ id: "Text" });

export const IdSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "must be kebab-case (a-z, 0-9, single hyphens)")
  .meta({ id: "Id", description: "Stable kebab-case id, reused across weeks for the same item." });

export const IsoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "must be YYYY-MM-DD")
  .refine(isIsoDate, "must be a real calendar date")
  .meta({ id: "IsoDate", description: "Calendar date, YYYY-MM-DD." });

export const LocalDateTimeSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "must be YYYY-MM-DDTHH:MM")
  .refine(isLocalDateTime, "must be a real date and time")
  .meta({ id: "LocalDateTime", description: "Wall-clock date-time without offset or seconds, YYYY-MM-DDTHH:MM." });

export const YearMonthSchema = z
  .string()
  .regex(/^\d{4}-\d{2}$/, "must be YYYY-MM")
  .refine(isYearMonth, "must be a real month")
  .meta({ description: "Calendar month, YYYY-MM." });

export const TimeOfDaySchema = z
  .string()
  .regex(/^\d{2}:\d{2}$/, "must be HH:MM")
  .refine(isTimeOfDay, "must be 00:00–23:59")
  .meta({ description: "Time of day, HH:MM (00:00–23:59)." });

export const TimeZoneSchema = z
  .string()
  .refine(isValidTimeZone, "must be an IANA time zone name, e.g. America/Los_Angeles")
  .meta({ id: "TimeZone", description: "IANA time zone name, never a raw offset." });

/** UTC timestamp with Z: "2026-12-13T10:00:00Z". */
export const UtcDateTimeSchema = z.iso.datetime().meta({ id: "UtcDateTime", description: "UTC timestamp, e.g. 2026-12-13T10:00:00Z." });

export const HttpsUrlSchema = z
  .string()
  .regex(/^https:\/\/\S+$/, "must be an https URL")
  .refine((value) => URL.canParse(value), "must be a valid URL")
  .meta({ id: "HttpsUrl" });

export const HexColorSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "must be a #RRGGBB color").meta({ id: "HexColor" });

export const TimePointSchema = z
  .discriminatedUnion("kind", [
    z
      .strictObject({ kind: z.literal("local"), at: LocalDateTimeSchema })
      .meta({ description: "Same wall-clock time for every player, in their own zone. The default." }),
    z
      .strictObject({ kind: z.literal("zoned"), at: LocalDateTimeSchema, zone: TimeZoneSchema })
      .meta({ description: "One global instant. Only when the source names a zone (13:00 PT)." }),
    z.strictObject({ kind: z.literal("date"), on: IsoDateSchema }).meta({ description: "Only the day is known." }),
    z
      .strictObject({ kind: z.literal("month"), month: YearMonthSchema })
      .meta({ description: "Only the month is known." }),
    z.strictObject({ kind: z.literal("unknown") }).meta({ description: "Not announced." }),
  ])
  .meta({ id: "TimePoint", description: "A moment exactly as the source states it. Never converted." });

export const DailyHoursSchema = z
  .strictObject({ from: TimeOfDaySchema, to: TimeOfDaySchema })
  .refine(isValidDailyHours, "from and to must differ")
  .meta({ description: "Hours repeated every day of the window. to earlier than from runs past midnight." });

export const WindowSchema = z
  .strictObject({
    id: IdSchema.optional(),
    label: TextSchema.optional(),
    start: TimePointSchema,
    end: TimePointSchema,
    daily: DailyHoursSchema.optional(),
  })
  .meta({ id: "Window", description: "Full original span of an item, even outside the period." });

export const CategorySchema = z.enum(CATEGORY_IDS).meta({ id: "Category" });

export const VerificationSchema = z
  .enum(["official", "corroborated", "single-source", "unverified", "disputed"])
  .meta({ id: "Verification" });

/** Spread into item schemas: `{ ...attestation, … }`. */
export const attestation = {
  verification: VerificationSchema,
  sourceIds: z.array(IdSchema),
  lastVerifiedAt: IsoDateSchema.optional(),
  caveats: z.array(TextSchema).optional(),
  unknowns: z.array(TextSchema).optional(),
};

/** Rotation entries may override the rotation's attestation field by field. */
export const partialAttestation = {
  verification: VerificationSchema.optional(),
  sourceIds: z.array(IdSchema).optional(),
  lastVerifiedAt: IsoDateSchema.optional(),
  caveats: z.array(TextSchema).optional(),
  unknowns: z.array(TextSchema).optional(),
};

export const SourceSchema = z
  .strictObject({
    id: IdSchema,
    name: TextSchema,
    url: HttpsUrlSchema,
    type: z.enum(["official", "news", "reference", "image"]),
    checkedAt: IsoDateSchema,
    supports: TextSchema.optional(),
  })
  .meta({ id: "Source" });

export const ArtworkSchema = z.strictObject({
  kind: z.enum(["official", "illustrative"]),
  src: HttpsUrlSchema,
  alt: TextSchema,
  sourceUrl: HttpsUrlSchema,
  attribution: TextSchema,
});

export const ShinySchema = z.strictObject({
  availability: z.enum(["available", "unavailable", "not-announced", "unknown"]),
  odds: z.enum(["boosted", "standard", "not-announced", "unknown"]).optional(),
});

export const PokemonRefSchema = z
  .strictObject({
    name: TextSchema,
    species: IdSchema,
    form: IdSchema.optional(),
    variant: z.enum(["shadow", "mega", "dynamax", "gigantamax", "super-max"]).optional(),
    rarer: z.boolean().optional(),
    shiny: ShinySchema.optional(),
    specialBackground: z.boolean().optional(),
    hemisphere: z.enum(["northern", "southern"]).optional(),
    note: TextSchema.optional(),
  })
  .meta({ id: "PokemonRef" });

export const ScopeSchema = z.enum(["global", "in-person", "regional"]);

export type Verification = z.infer<typeof VerificationSchema>;
export type Source = z.infer<typeof SourceSchema>;
export type Shiny = z.infer<typeof ShinySchema>;
export type PokemonRef = z.infer<typeof PokemonRefSchema>;
export type Scope = z.infer<typeof ScopeSchema>;
