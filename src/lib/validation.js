// ============================================================
// Input validation schemas (Zod)
// Used by API routes AND by the client forms, so the browser
// and the server agree on the exact same rules.
// ============================================================
import { z } from "zod";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .max(254, "Email is too long")
  .regex(EMAIL_RE, "Enter a valid email address")
  .transform((v) => v.toLowerCase());

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password is too long");

export const nameSchema = z
  .string()
  .trim()
  .min(2, "Name must be at least 2 characters")
  .max(80, "Name is too long");

export const idSchema = z.string().trim().min(1).max(64);

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required").max(128),
});

export const difficultySchema = z.enum(["Easy", "Medium", "Hard"]);

export const profileUpdateSchema = z.object({
  name: nameSchema.optional(),
  college: z.string().trim().max(120).optional().nullable(),
  courseId: idSchema.optional().nullable(),
  year: z.string().trim().max(40).optional().nullable(),
  bio: z.string().trim().max(600).optional().nullable(),
  github: z.string().trim().max(200).optional().nullable(),
  linkedin: z.string().trim().max(200).optional().nullable(),
  domainIds: z.array(idSchema).max(30).optional(),
  course: z.string().trim().min(2).max(160).optional(),
  domains: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  preferredDifficulty: difficultySchema.optional(),
  preferences: z
    .record(
      z.string().trim().min(1).max(40),
      z.string().trim().max(120)
    )
    .optional(),
});

export const generateIdeasSchema = z.object({
  course: z.string().trim().max(160).optional().nullable(),
  domainId: idSchema,
  difficulty: difficultySchema.optional(),
  count: z.coerce.number().int().min(3).max(10).optional(),
  language: z.string().trim().max(40).optional().nullable(),
  keywords: z.string().trim().max(300).optional().nullable(),
});

export const expandDetailsSchema = z.object({
  projectId: idSchema,
});

export const compareSchema = z.object({
  projectIds: z.array(idSchema).min(2, "Select at least 2 projects").max(3, "Compare up to 3 projects"),
});

export const saveRecommendationSchema = z.object({
  title: z.string().trim().min(3).max(120),
  type: z.enum(["idea-set", "domain-report", "custom"]).optional(),
  prompt: z.record(z.string(), z.unknown()).optional().nullable(),
  content: z.record(z.string(), z.unknown()).optional().nullable(),
  projectIds: z.array(idSchema).max(20).optional(),
});

export const shortlistSchema = z.object({
  projectId: idSchema,
  note: z.string().trim().max(300).optional().nullable(),
});

// Assistant: free text up to 800 chars
export const assistantMessageSchema = z.object({
  message: z.string().min(1).max(800),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(800),
      })
    )
    .max(6)
    .optional(),
});

// Admin: add a domain to a course collection
export const createDomainSchema = z.object({
  name: z.string().trim().min(2).max(80),
  courseSlug: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(200).optional().nullable(),
});
