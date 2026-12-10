/** Season registry entry: `content/seasons/<id>.json` (spec §8, §9). */
import { z } from "zod";
import {
  ArtworkSchema,
  attestation,
  HexColorSchema,
  IdSchema,
  SourceSchema,
  TextSchema,
  TimePointSchema,
} from "./common.ts";

export const SEASON_TOKEN_ROLES = ["primary", "secondary", "accent", "background", "surface", "text", "border"] as const;

export const SeasonTokensSchema = z
  .strictObject({
    primary: HexColorSchema,
    secondary: HexColorSchema,
    accent: HexColorSchema,
    background: HexColorSchema,
    surface: HexColorSchema,
    text: HexColorSchema,
    border: HexColorSchema,
  })
  .meta({ id: "SeasonTokens", description: "Season palette, #RRGGBB per role." });

export const SeasonSchema = z
  .strictObject({
    ...attestation,
    schemaVersion: z.literal(1),
    id: IdSchema.meta({ description: "Kebab-case season name, no date suffix." }),
    name: TextSchema,
    startsAt: TimePointSchema,
    endsAt: TimePointSchema,
    bonuses: z.array(TextSchema).optional(),
    features: z.array(TextSchema).optional(),
    hemisphereNotes: z.strictObject({ northern: TextSchema.optional(), southern: TextSchema.optional() }).optional(),
    artwork: ArtworkSchema.optional(),
    /** Sources cited by `sourceIds` (spec §9: the season file carries its own sources). */
    sources: z.array(SourceSchema),
    theme: z
      .strictObject({
        version: z.int().min(1),
        light: SeasonTokensSchema,
        dark: SeasonTokensSchema.optional(),
        contrastNotes: TextSchema.optional(),
      })
      .optional(),
  })
  .meta({ title: "GO Field Guide season", description: "One season: content/seasons/<id>.json." });

export type Season = z.infer<typeof SeasonSchema>;
export type SeasonTokens = z.infer<typeof SeasonTokensSchema>;
