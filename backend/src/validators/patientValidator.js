import { z } from 'zod';

const isValidTimezone = (tz) => {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

const emergencyContactSchema = z.object({
  name: z.string().trim().min(1, 'Emergency contact name is required').max(100),
  relationship: z.string().trim().min(1, 'Relationship is required').max(60),
  phone: z.string().trim().min(5, 'Valid phone number is required').max(30),
  email: z
    .string()
    .trim()
    .email('Invalid emergency contact email')
    .transform((v) => v.toLowerCase())
    .optional(),
});

export const updateProfileSchema = z.object({
  dateOfBirth: z
    .union([z.string().datetime(), z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.null()])
    .optional()
    .refine(
      (val) => !val || new Date(val) <= new Date(),
      'Date of birth cannot be in the future'
    ),
  gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional(),
  bloodGroup: z
    .enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown'])
    .optional(),
  emergencyContact: emergencyContactSchema.optional(),
  timezone: z
    .string()
    .trim()
    .refine(isValidTimezone, 'Invalid IANA timezone identifier')
    .optional(),
});

export const addConditionSchema = z.object({
  conditionId: z
    .string()
    .trim()
    .toLowerCase()
    .max(80)
    .optional()
    .nullable(),
  name: z
    .string()
    .trim()
    .min(2, 'Condition name must be at least 2 characters')
    .max(150),
  diagnosedDate: z
    .union([z.string().datetime(), z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.null()])
    .optional()
    .refine(
      (val) => !val || new Date(val) <= new Date(),
      'Diagnosed date cannot be in the future'
    ),
  status: z
    .enum(['active', 'resolved', 'managed', 'in_remission'])
    .optional()
    .default('active'),
  notes: z.string().trim().max(500).optional().default(''),
});

export const addAllergySchema = z.object({
  substanceId: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Substance or medication identifier is required')
    .max(100),
  substanceName: z.string().trim().max(150).optional().default(''),
  category: z
    .enum(['medication', 'drug_class', 'food', 'environmental', 'other'])
    .optional()
    .default('medication'),
  reactionDescription: z.string().trim().max(500).optional().default(''),
  severity: z
    .enum(['mild', 'moderate', 'severe', 'life_threatening', 'unknown'])
    .optional()
    .default('unknown'),
  recordedAt: z
    .union([z.string().datetime(), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)])
    .optional(),
  verificationStatus: z
    .enum(['unverified', 'patient_reported', 'clinician_verified', 'refuted'])
    .optional()
    .default('patient_reported'),
  source: z
    .enum(['patient', 'caregiver', 'clinician', 'ehr', 'other'])
    .optional()
    .default('patient'),
});

export const updateAllergySchema = addAllergySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update allergy details',
  });
