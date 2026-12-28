import { z } from "zod";
import { MAX_HOLES } from "../lib/holes.js";

export const gameTypes = ["fotbalgolf", "minigolf", "adventure"] as const;
export const gameFormats = ["individual", "pairs", "foursome", "fourball"] as const;
export const statPeriods = ["day", "week", "month", "year"] as const;

const holeScoreSchema = z.object({
  hole: z.number().int().min(1).max(MAX_HOLES),
  scores: z.record(z.string().min(1).max(80), z.number().int().min(1).max(20).nullable()),
  skipped: z.boolean().optional(),
  closed: z.boolean().optional(),
});

const playerSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(80),
});

const resultSchema = z.object({
  playerId: z.string().min(1).max(80),
  playerName: z.string().min(1).max(80),
  total: z.number().int().min(1).max(MAX_HOLES * 20),
  rank: z.number().int().min(1).max(20),
  bestHole: z.object({
    hole: z.number().int().min(1).max(MAX_HOLES),
    score: z.number().int().min(1).max(20),
  }),
  worstHole: z.object({
    hole: z.number().int().min(1).max(MAX_HOLES),
    score: z.number().int().min(1).max(20),
  }),
});

export const submitRoundSchema = z.object({
  id: z.string().min(1).max(80),
  gameType: z.enum(gameTypes),
  format: z.enum(gameFormats),
  players: z.array(playerSchema).min(1).max(10),
  holes: z.array(holeScoreSchema).min(1).max(MAX_HOLES),
  startedAt: z.string().min(10).refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date"),
  completedAt: z.string().min(10).refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date"),
  results: z.array(resultSchema).min(1).max(10),
  finishedEarly: z.boolean().optional(),
  holesPlayed: z.number().int().min(1).max(MAX_HOLES).optional(),
  submittedBy: z
    .object({
      email: z.string().email().max(255).optional(),
      name: z.string().min(1).max(80).optional(),
      platform: z.enum(["ios", "android", "other"]).optional(),
      locale: z
        .string()
        .trim()
        .regex(/^[a-z]{2}(?:-[A-Z]{2})?$/)
        .max(8)
        .optional(),
    })
    .optional(),
});

export const upsertProfileSchema = z.object({
  email: z.string().email().max(255),
  name: z.string().trim().min(2).max(80),
  nickname: z.string().trim().min(2).max(32),
  birthYear: z.number().int().min(1920).max(2018).optional(),
  noticesOptIn: z.boolean().optional(),
  photo: z.string().min(32).max(3_500_000).optional(),
  platform: z.enum(["ios", "android", "other"]).optional(),
  locale: z
    .string()
    .trim()
    .regex(/^[a-z]{2}(?:-[A-Z]{2})?$/)
    .max(8)
    .optional(),
});

export const lookupProfileQuerySchema = z.object({
  email: z.string().email().max(255),
});

export const statsQuerySchema = z.object({
  period: z.enum(statPeriods).default("week"),
  gameType: z.enum(gameTypes).optional(),
});

export const uploadShareCardSchema = z.object({
  image: z.string().min(32).max(3_500_000),
  /** false = karta bez fotky ze hry. Chybějící pole bere starší aplikace jako kartu s fotkou. */
  hasGamePhoto: z.boolean().optional(),
});

export const clientRoundIdParamSchema = z.object({
  clientRoundId: z.string().min(1).max(80),
});

export const roundIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const playerCodeParamSchema = z.object({
  code: z.string().regex(/^[a-f0-9]{16}$/),
});

export const nicknameCheckQuerySchema = z.object({
  nickname: z.string().trim().min(2).max(32),
});

export type SubmitRoundInput = z.infer<typeof submitRoundSchema>;
export type StatsPeriod = (typeof statPeriods)[number];
export type GameType = (typeof gameTypes)[number];
