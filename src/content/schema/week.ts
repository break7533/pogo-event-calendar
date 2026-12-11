/** Weekly briefing: `content/weeks/<id>.json` (spec §8). */
import { z } from "zod";
import {
  ArtworkSchema,
  attestation,
  CategorySchema,
  HttpsUrlSchema,
  IdSchema,
  IsoDateSchema,
  partialAttestation,
  PokemonRefSchema,
  ScopeSchema,
  SourceSchema,
  TextSchema,
  TimePointSchema,
  TimeZoneSchema,
  UtcDateTimeSchema,
  WindowSchema,
} from "./common.ts";
import { SeasonTokensSchema } from "./season.ts";

export const EncounterGroupSchema = z.strictObject({
  label: TextSchema,
  kind: z.enum(["featured", "wild", "raid", "egg", "research", "pokestop", "max-battle"]),
  raidTier: z.enum(["1", "3", "5", "mega", "shadow-5"]).optional(),
  windowId: IdSchema.optional(),
  simultaneous: z.boolean().optional(),
  pokemon: z.array(PokemonRefSchema),
});

export const BonusSchema = z.strictObject({
  text: TextSchema,
  windowId: IdSchema.optional(),
  condition: TextSchema.optional(),
  caveat: TextSchema.optional(),
});

export const MoveUnlockSchema = z.strictObject({
  from: TextSchema,
  to: TextSchema.optional(),
  move: TextSchema,
  method: z.enum(["evolve", "raid", "catch", "other"]),
  windowId: IdSchema.optional(),
});

export const RequirementSchema = z.strictObject({ text: TextSchema, until: TimePointSchema.optional() });

export const PassDetailsSchema = z.strictObject({
  freeRewards: z.array(TextSchema),
  milestones: z.array(
    z.strictObject({ rank: z.int().min(1), reward: TextSchema, tier: z.enum(["free", "deluxe"]) }),
  ),
  claimBy: TimePointSchema.optional(),
  expiresAt: TimePointSchema.optional(),
  notes: z.array(TextSchema).optional(),
});

export const PaidOptionSchema = z.strictObject({
  text: TextSchema,
  optional: z.boolean(),
  kind: z.enum(["ticket", "research", "other"]).optional(),
});

export const EventSchema = z
  .strictObject({
    ...attestation,
    id: IdSchema,
    title: TextSchema,
    category: CategorySchema,
    summary: TextSchema,
    description: TextSchema.optional(),
    status: z.enum(["scheduled", "announced", "cancelled", "postponed"]),
    scope: ScopeSchema,
    regions: z.array(TextSchema).optional(),
    window: WindowSchema,
    windows: z.array(WindowSchema).optional(),
    encounters: z.array(EncounterGroupSchema).optional(),
    bonuses: z.array(BonusSchema).optional(),
    moves: z.array(MoveUnlockSchema).optional(),
    requirements: z.array(RequirementSchema).optional(),
    pass: PassDetailsSchema.optional(),
    paid: z.array(PaidOptionSchema).optional(),
    artwork: ArtworkSchema.optional(),
    notes: z.array(TextSchema).optional(),
  })
  .meta({ id: "Event" });

export const RotationEntrySchema = z.strictObject({
  ...partialAttestation,
  label: TextSchema.optional(),
  pokemon: z.array(PokemonRefSchema).optional(),
  leagues: z.array(TextSchema).optional(),
  window: WindowSchema,
  simultaneous: z.boolean().optional(),
  note: TextSchema.optional(),
});

export const RotationSchema = z
  .strictObject({
    ...attestation,
    id: IdSchema,
    kind: z.enum(["raid", "max-battle", "battle-league"]),
    title: TextSchema,
    entries: z.array(RotationEntrySchema),
  })
  .meta({ id: "Rotation" });

export const NewsItemSchema = z
  .strictObject({
    ...attestation,
    id: IdSchema,
    title: TextSchema,
    summary: TextSchema.optional(),
    points: z.array(TextSchema),
    category: CategorySchema.optional(),
    announcedOn: IsoDateSchema.optional(),
    occurs: WindowSchema,
    parts: z.array(z.strictObject({ label: TextSchema, occurs: WindowSchema, scope: ScopeSchema })).optional(),
    confirmation: z.enum(["confirmed-dated", "confirmed-details-pending"]),
    eventId: IdSchema.optional(),
    pokemon: z.array(PokemonRefSchema).optional(),
    artwork: ArtworkSchema.optional(),
  })
  .meta({ id: "NewsItem" });

export const DeadlineSchema = z.strictObject({
  id: IdSchema,
  label: TextSchema,
  at: TimePointSchema,
  eventId: IdSchema.optional(),
  kind: z.enum(["ends", "claim-by", "evolve-by", "expires", "last-chance"]),
});

export const DetectedSeasonSchema = z.strictObject({
  ...attestation,
  id: IdSchema,
  name: TextSchema,
  startsAt: TimePointSchema.optional(),
  endsAt: TimePointSchema.optional(),
  bonuses: z.array(TextSchema).optional(),
  themeProposal: z
    .strictObject({
      light: SeasonTokensSchema,
      rationale: TextSchema,
      artworkUrl: HttpsUrlSchema.optional(),
    })
    .optional(),
});

export const COVERAGE_AREAS = [
  "community-day",
  "spotlight-hour",
  "raid-hour",
  "raid-day",
  "hatch-day",
  "max-monday",
  "five-star-raids",
  "mega-raids",
  "shadow-raids",
  "max-battles",
  "go-battle-league",
  "go-pass",
  "research",
  "limited-events",
  "deadlines",
  "news",
  "season",
] as const;

export const CoverageAreaSchema = z.enum(COVERAGE_AREAS);
export const CoverageSchema = z.enum(["included", "none-announced", "not-verified"]);

export const WeekSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    id: IsoDateSchema.meta({ description: "Equals startsOn (a Sunday)." }),
    startsOn: IsoDateSchema,
    endsOn: IsoDateSchema.meta({ description: "startsOn + 7 days (the following Sunday)." }),
    contentStatus: z.enum(["fixture", "published"]),
    generatedAt: UtcDateTimeSchema,
    publishedAt: UtcDateTimeSchema.optional(),
    promptVersion: TextSchema.meta({ description: "Version of the prompt that produced this file." }),
    timeContext: z.strictObject({ sourceZone: TimeZoneSchema.optional(), semanticsVerified: z.boolean() }),
    season: z.strictObject({
      currentSeasonId: IdSchema.nullable(),
      upcomingSeasonId: IdSchema.nullable().optional(),
      status: z.enum(["known", "missing", "proposal-required"]),
      detected: z.array(DetectedSeasonSchema).optional(),
    }),
    title: TextSchema,
    intro: TextSchema,
    bottomLine: TextSchema.optional(),
    highlights: z
      .array(
        z.strictObject({
          rank: z.union([z.literal(1), z.literal(2), z.literal(3)]),
          title: TextSchema,
          text: TextSchema,
          refId: IdSchema,
        }),
      )
      .max(3),
    priorities: z.array(
      z.strictObject({ rank: z.int().min(1), title: TextSchema, reason: TextSchema, refIds: z.array(IdSchema) }),
    ),
    recommendation: TextSchema.optional(),
    deadlines: z.array(DeadlineSchema),
    featuredEventIds: z.array(IdSchema).max(3),
    events: z.array(EventSchema),
    rotations: z.array(RotationSchema),
    news: z.array(NewsItemSchema),
    sources: z.array(SourceSchema),
    validationSummary: z.strictObject({
      checkedAt: UtcDateTimeSchema,
      checkedBy: z.enum(["human", "model", "script"]),
      warnings: z.array(TextSchema),
      unresolved: z.array(TextSchema),
      coverage: z.record(CoverageAreaSchema, CoverageSchema),
    }),
    corrections: z.array(z.strictObject({ on: IsoDateSchema, text: TextSchema })).optional(),
  })
  .meta({
    title: "GO Field Guide week",
    description: "One weekly briefing: content/weeks/<startsOn>.json, Sunday to the following Sunday.",
  });

export type Week = z.infer<typeof WeekSchema>;
export type Event = z.infer<typeof EventSchema>;
export type Rotation = z.infer<typeof RotationSchema>;
export type RotationEntry = z.infer<typeof RotationEntrySchema>;
export type NewsItem = z.infer<typeof NewsItemSchema>;
export type Deadline = z.infer<typeof DeadlineSchema>;
export type DetectedSeason = z.infer<typeof DetectedSeasonSchema>;
export type EncounterGroup = z.infer<typeof EncounterGroupSchema>;
export type CoverageArea = z.infer<typeof CoverageAreaSchema>;
export type Bonus = z.infer<typeof BonusSchema>;
export type MoveUnlock = z.infer<typeof MoveUnlockSchema>;
export type Requirement = z.infer<typeof RequirementSchema>;
export type PassDetails = z.infer<typeof PassDetailsSchema>;
export type PaidOption = z.infer<typeof PaidOptionSchema>;
