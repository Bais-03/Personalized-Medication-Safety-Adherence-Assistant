import { z } from 'zod';

export const upsertCaregiverSchema = z.object({
  name: z.string().trim().min(1, 'Caregiver name is required').max(100),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address')
    .transform((v) => v.toLowerCase()),
  relation: z.string().trim().min(1, 'Relationship is required').max(60).optional(),
  relationship: z.string().trim().min(1, 'Relationship is required').max(60).optional(),
  notifyAfterMinutes: z
    .number()
    .int()
    .refine((v) => [5, 15, 30, 60, 120].includes(v), 'Invalid notification delay')
    .optional()
    .default(30),
  shareMedications: z.boolean().optional().default(true),
  shareAdherence: z.boolean().optional().default(true),
  shareMissedDose: z.boolean().optional().default(true),
  shareSafetyAlerts: z.boolean().optional().default(false),
  enabled: z.boolean().optional().default(true),
}).refine((d) => Boolean((d.relation || d.relationship || '').trim()), {
  message: 'Relationship is required',
  path: ['relation'],
});

export const simulateMissedSchema = z.object({
  medicineName: z.string().trim().min(1).max(120),
  graceMinutes: z.number().int().min(1).max(240).optional().default(30),
});
