import { z } from 'zod';

export const createSessionSchema = z.object({
  name: z.string().min(1).max(50),
  settings: z.object({
    environment: z.enum(['virtual', 'outdoors']).optional(),
    teamMode: z.enum(['solo', 'paired']).optional()
  }).optional()
});

export const joinSessionSchema = z.object({
  name: z.string().min(1).max(50)
});

export const updateSeatingSchema = z.object({
  playerIds: z.array(z.string())
});

export const kickPlayerSchema = z.object({
  playerId: z.string()
});

export const updateEmojiSchema = z.object({
  emoji: z.string().min(1).max(10)
});

export const updateSettingsSchema = z.object({
  environment: z.enum(['virtual', 'outdoors']).optional(),
  teamMode: z.enum(['solo', 'paired']).optional()
});

export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type JoinSessionInput = z.infer<typeof joinSessionSchema>;
export type UpdateSeatingInput = z.infer<typeof updateSeatingSchema>;
export type KickPlayerInput = z.infer<typeof kickPlayerSchema>;
export type UpdateEmojiInput = z.infer<typeof updateEmojiSchema>;
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
