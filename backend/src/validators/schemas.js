import { z } from 'zod';

export const registerSchema = z.object({
  username: z.string().trim().min(3).max(28).regex(/^[a-zA-Z0-9_-]+$/, 'Username may contain letters, numbers, _ and -'),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(6).max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(2).max(32).optional(),
  avatar: z.string().trim().min(2).max(40).optional(),
});

export const saveProgressSchema = z.object({
  levelId: z.number().int().min(1).max(5),
  unlocked: z.boolean().optional(),
  completed: z.boolean().optional(),
  bestScore: z.number().int().min(0).max(50000).optional(),
  bestCompletionTime: z.number().min(0).max(7200).optional(),
  alignmentAccuracy: z.number().min(0).max(100).optional(),
});

export const startSessionSchema = z.object({
  levelId: z.number().int().min(1).max(5),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
});

export const completeSessionSchema = z.object({
  levelId: z.number().int().min(1).max(5),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  completionTime: z.number().min(2).max(3600),
  remainingSeconds: z.number().min(0).max(600),
  accuracy: z.number().min(0).max(100),
  falls: z.number().int().min(0).max(20).default(0),
  sessionId: z.string().optional().nullable(),
});
