import { z } from 'zod';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const recordDoseSchema = z.object({
  medicineId: z.string().trim().min(1, 'medicineId is required'),
  date: z.string().regex(DATE_PATTERN, 'date must be YYYY-MM-DD'),
  scheduledTime: z.string().regex(TIME_PATTERN, 'scheduledTime must be HH:mm'),
  status: z.enum(['pending', 'taken', 'missed', 'skipped']),
});

export const checkMissedSchema = z.object({
  date: z.string().regex(DATE_PATTERN, 'date must be YYYY-MM-DD').optional(),
  currentTime: z.string().regex(TIME_PATTERN, 'currentTime must be HH:mm').optional(),
});
