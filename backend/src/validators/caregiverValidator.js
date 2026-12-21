import { z } from 'zod';
import { RELATIONSHIP_TYPES } from '../models/Caregiver.js';

const RELATIONSHIP_ALIASES = {
  mother: 'parent',
  father: 'parent',
  mom: 'parent',
  dad: 'parent',
  son: 'child',
  daughter: 'child',
  husband: 'spouse',
  wife: 'spouse',
  partner: 'spouse',
};

export const normalizeRelationship = (raw) => {
  const val = String(raw || '').trim().toLowerCase();
  if (RELATIONSHIP_TYPES.includes(val)) return val;
  if (RELATIONSHIP_ALIASES[val]) return RELATIONSHIP_ALIASES[val];
  return val;
};

export const upsertCaregiverSchema = z
  .object({
    name: z.string().trim().min(1, 'Caregiver name is required').max(100),
    email: z
      .string()
      .trim()
      .email('Please enter a valid email address')
      .transform((v) => v.toLowerCase()),
    relation: z.string().trim().max(60).optional(),
    relationship: z.string().trim().max(60).optional(),
    notifyAfterMinutes: z
      .number()
      .int()
      .refine((v) => [5, 15, 30, 60, 120].includes(v), 'Invalid notification delay')
      .optional()
      .default(30),
    // 7 configurable permissions
    viewMedicationList: z.boolean().optional(),
    viewMedicationSchedule: z.boolean().optional(),
    viewDoseStatus: z.boolean().optional(),
    viewSafetyAlerts: z.boolean().optional(),
    viewAdherenceReports: z.boolean().optional(),
    receiveUpcomingDoseNotifications: z.boolean().optional(),
    receiveMissedDoseNotifications: z.boolean().optional(),
    // Legacy aliases supported for existing UI
    shareMedications: z.boolean().optional(),
    shareAdherence: z.boolean().optional(),
    shareMissedDose: z.boolean().optional(),
    shareSafetyAlerts: z.boolean().optional(),
    enabled: z.boolean().optional().default(true),
  })
  .refine(
    (d) => {
      const normalized = normalizeRelationship(d.relationship || d.relation);
      return RELATIONSHIP_TYPES.includes(normalized);
    },
    {
      message: 'Relationship must be one of: parent, child, spouse, relative, other',
      path: ['relationship'],
    }
  );

export const simulateMissedSchema = z.object({
  medicineName: z.string().trim().min(1).max(120),
  graceMinutes: z.number().int().min(1).max(240).optional().default(30),
});
