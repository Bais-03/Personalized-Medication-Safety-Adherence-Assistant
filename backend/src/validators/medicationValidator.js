import { z } from 'zod';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const VALID_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const createMedicationSchema = z.object({
  medId: z.string().trim().toLowerCase().min(1, 'Medicine identifier is required'),
  dose: z.string().trim().min(1, 'Dosage is required').max(80),
  time: z.string().regex(TIME_PATTERN, 'Scheduled time must be HH:mm').optional(),
  timings: z.array(z.string().regex(TIME_PATTERN, 'Timings must be HH:mm')).min(1).optional(),
  days: z.array(z.enum(VALID_DAYS)).min(1, 'Select at least one day').optional().default(VALID_DAYS),
  foodNote: z.string().trim().max(200).optional().default(''),
  frequency: z.string().trim().max(80).optional().default('Once daily'),
  stockDaysLeft: z.number().int().min(0).max(365).optional().default(30),
  paused: z.boolean().optional().default(false),
}).refine((d) => Boolean(d.time || (d.timings && d.timings.length > 0)), {
  message: 'At least one scheduled time is required',
  path: ['time'],
});

export const updateMedicationSchema = z.object({
  medId: z.string().trim().toLowerCase().min(1).optional(),
  dose: z.string().trim().min(1).max(80).optional(),
  time: z.string().regex(TIME_PATTERN, 'Scheduled time must be HH:mm').optional(),
  timings: z.array(z.string().regex(TIME_PATTERN, 'Timings must be HH:mm')).min(1).optional(),
  days: z.array(z.enum(VALID_DAYS)).min(1).optional(),
  foodNote: z.string().trim().max(200).optional(),
  frequency: z.string().trim().max(80).optional(),
  stockDaysLeft: z.number().int().min(0).max(365).optional(),
  refillReminded: z.boolean().optional(),
  paused: z.boolean().optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: 'At least one field is required to update medication',
});
