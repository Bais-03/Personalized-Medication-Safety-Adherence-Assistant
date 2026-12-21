import { z } from 'zod';
import { RELATIONSHIP_TYPES } from '../models/Caregiver.js';
import { normalizeRelationship } from './caregiverValidator.js';

const permissionsShape = z.object({
  viewMedicationList: z.boolean().optional(),
  viewMedicationSchedule: z.boolean().optional(),
  viewDoseStatus: z.boolean().optional(),
  viewSafetyAlerts: z.boolean().optional(),
  viewAdherenceReports: z.boolean().optional(),
  receiveUpcomingDoseNotifications: z.boolean().optional(),
  receiveMissedDoseNotifications: z.boolean().optional(),
});

export const inviteCaregiverSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email('Please enter a valid caregiver email address')
      .transform((v) => v.toLowerCase()),
    name: z.string().trim().min(1).max(100).optional(),
    relationship: z.string().trim().min(1, 'Relationship type is required').max(60),
    notifyAfterMinutes: z
      .number()
      .int()
      .refine((v) => [5, 15, 30, 60, 120].includes(v), 'Invalid notification delay')
      .optional()
      .default(30),
    permissions: permissionsShape.optional(),
  })
  .refine(
    (d) => RELATIONSHIP_TYPES.includes(normalizeRelationship(d.relationship)),
    {
      message: `Relationship must be one of: ${RELATIONSHIP_TYPES.join(', ')}`,
      path: ['relationship'],
    }
  );

export const updatePermissionsSchema = z
  .object({
    permissions: permissionsShape.optional(),
    viewMedicationList: z.boolean().optional(),
    viewMedicationSchedule: z.boolean().optional(),
    viewDoseStatus: z.boolean().optional(),
    viewSafetyAlerts: z.boolean().optional(),
    viewAdherenceReports: z.boolean().optional(),
    receiveUpcomingDoseNotifications: z.boolean().optional(),
    receiveMissedDoseNotifications: z.boolean().optional(),
    notifyAfterMinutes: z
      .number()
      .int()
      .refine((v) => [5, 15, 30, 60, 120].includes(v), 'Invalid notification delay')
      .optional(),
    active: z.boolean().optional(),
  })
  .refine(
    (d) => {
      const hasNested = d.permissions && Object.keys(d.permissions).length > 0;
      const hasFlat = Object.keys(d).some((k) => k !== 'permissions');
      return Boolean(hasNested || hasFlat);
    },
    { message: 'At least one permission or setting must be provided' }
  );
