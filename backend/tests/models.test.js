import mongoose from 'mongoose';
import {
  User,
  PatientProfile,
  Medication,
  PatientMedication,
  DoseLog,
  Caregiver,
  SafetyRule,
  SafetyAlert,
  Notification,
  AuditLog,
} from '../src/models/index.js';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';

const oid = () => new mongoose.Types.ObjectId();

describe('Mongoose Models Validation & Security', () => {
  describe('User', () => {
    it('validates a valid user and strips passwordHash from JSON', () => {
      const user = new User({
        name: 'Aarav Sharma',
        email: 'AARAV@Example.com',
        passwordHash: '$2a$10$hashedvalue',
        role: 'patient',
      });

      expect(user.validateSync()).toBeUndefined();
      expect(user.email).toBe('aarav@example.com');
      expect(user.accountStatus).toBe('active');
      expect(user.emailVerified).toBe(false);
      expect(User.schema.path('passwordHash').options.select).toBe(false);
      expect(user.toJSON().passwordHash).toBeUndefined();
    });

    it('rejects invalid email and role', () => {
      const user = new User({
        name: 'A',
        email: 'not-an-email',
        passwordHash: 'hash',
        role: 'superadmin',
      });
      const err = user.validateSync();
      expect(err.errors.name).toBeDefined();
      expect(err.errors.email).toBeDefined();
      expect(err.errors.role).toBeDefined();
    });
  });

  describe('PatientProfile', () => {
    it('validates structured allergies/conditions and rejects future DOB', () => {
      const profile = new PatientProfile({
        userId: oid(),
        dateOfBirth: new Date('1970-05-10'),
        gender: 'Male',
        bloodGroup: 'B+',
        allergies: [
          {
            substanceId: 'Penicillin',
            category: 'medication',
            severity: 'severe',
            verificationStatus: 'patient_reported',
          },
        ],
        medicalConditions: [
          {
            conditionId: 'Hypertension',
            name: 'Hypertension',
            status: 'active',
          },
        ],
        emergencyContact: {
          name: 'Neha Sharma',
          relationship: 'Daughter',
          email: 'neha@example.com',
        },
      });
      expect(profile.validateSync()).toBeUndefined();
      expect(profile.allergies[0].substanceId).toBe('penicillin');
      expect(profile.medicalConditions[0].conditionId).toBe('hypertension');

      const futureProfile = new PatientProfile({
        userId: oid(),
        dateOfBirth: new Date(Date.now() + 86400000),
      });
      expect(futureProfile.validateSync().errors.dateOfBirth).toBeDefined();
    });
  });

  describe('Medication', () => {
    it('requires canonicalId, genericName, and non-empty activeIngredients', () => {
      const med = new Medication({
        canonicalId: 'Metformin',
        brandName: 'Glycomet',
        genericName: 'Metformin',
        activeIngredients: ['Metformin'],
        strength: '500 mg',
        availableStrengths: ['500 mg', '850 mg'],
        therapeuticClasses: ['Antidiabetic'],
      });
      expect(med.validateSync()).toBeUndefined();
      expect(med.canonicalId).toBe('metformin');
      expect(med.reviewStatus).toBe('pending');

      const invalidMed = new Medication({ genericName: 'Test', activeIngredients: [] });
      const err = invalidMed.validateSync();
      expect(err.errors.canonicalId).toBeDefined();
      expect(err.errors.activeIngredients).toBeDefined();
    });
  });

  describe('PatientMedication', () => {
    it('validates timings HH:mm, days, and endDate >= startDate', () => {
      const pm = new PatientMedication({
        patientId: oid(),
        medicationId: oid(),
        prescribedDosage: '500 mg',
        timings: ['08:00', '20:00'],
        days: ['Mon', 'Wed', 'Fri'],
        startDate: new Date('2026-12-01'),
        endDate: new Date('2026-12-31'),
      });
      expect(pm.validateSync()).toBeUndefined();

      const invalidPm = new PatientMedication({
        patientId: oid(),
        medicationId: oid(),
        prescribedDosage: '500 mg',
        timings: ['25:99'],
        startDate: new Date('2026-12-10'),
        endDate: new Date('2026-12-01'),
      });
      const err = invalidPm.validateSync();
      expect(err.errors.timings).toBeDefined();
      expect(err.errors.endDate).toBeDefined();
    });
  });

  describe('DoseLog', () => {
    it('validates date/time format and status enum', () => {
      const log = new DoseLog({
        patientId: oid(),
        patientMedicationId: oid(),
        scheduledDate: '2026-12-21',
        scheduledTime: '08:00',
        status: 'taken',
      });
      expect(log.validateSync()).toBeUndefined();

      const invalidLog = new DoseLog({
        patientId: oid(),
        patientMedicationId: oid(),
        scheduledDate: '21-12-2026',
        scheduledTime: '8am',
        status: 'unknown',
      });
      const err = invalidLog.validateSync();
      expect(err.errors.scheduledDate).toBeDefined();
      expect(err.errors.scheduledTime).toBeDefined();
      expect(err.errors.status).toBeDefined();
    });
  });

  describe('Caregiver', () => {
    it('validates caregiver fields and defaults', () => {
      const cg = new Caregiver({
        patientId: oid(),
        name: 'Neha Sharma',
        email: 'neha@example.com',
        relationship: 'child',
      });
      expect(cg.validateSync()).toBeUndefined();
      expect(cg.invitationStatus).toBe('pending');
      expect(cg.active).toBe(true);
      expect(cg.notificationPreferences.notifyAfterMinutes).toBe(30);
      expect(cg.permissions.receiveMissedDoseNotifications).toBe(true);
      expect(cg.permissions.viewSafetyAlerts).toBe(false);
    });
  });

  describe('SafetyRule & SafetyAlert', () => {
    it('validates SafetyRule defaults (unverified/pending) and SafetyAlert', () => {
      const rule = new SafetyRule({
        ruleId: 'r-101',
        ruleType: 'interaction',
        involvedIngredients: ['Warfarin', 'Ibuprofen'],
        severity: 'major',
        explanation: 'Increased bleeding risk.',
        recommendedNextStep: 'Clinician review required.',
      });
      expect(rule.validateSync()).toBeUndefined();
      expect(rule.ruleId).toBe('R-101');
      expect(rule.evidenceStatus).toBe('unverified');
      expect(rule.reviewStatus).toBe('pending');

      const alert = new SafetyAlert({
        patientId: oid(),
        patientMedicationIds: [oid()],
        safetyRuleId: rule._id,
        matchedRuleCode: 'R-101',
        severity: 'major',
        explanation: 'Warfarin + Ibuprofen',
      });
      expect(alert.validateSync()).toBeUndefined();
      expect(alert.status).toBe('active');
    });
  });

  describe('Notification & AuditLog', () => {
    it('validates Notification and AuditLog schemas', () => {
      const notif = new Notification({
        recipientId: oid(),
        patientId: oid(),
        type: 'missed_dose',
        message: 'Metformin dose was not confirmed.',
      });
      expect(notif.validateSync()).toBeUndefined();
      expect(notif.deliveryStatus).toBe('pending');

      const audit = new AuditLog({
        actorId: oid(),
        action: 'CREATE_MEDICATION',
        resourceType: 'PatientMedication',
        resourceId: oid(),
      });
      expect(audit.validateSync()).toBeUndefined();
      expect(audit.timestamp).toBeInstanceOf(Date);
    });
  });

  describe('MongoDB Connectivity Helper', () => {
    it('handles missing MONGODB_URI gracefully without throwing', async () => {
      const original = env.mongoUri;
      env.mongoUri = '';
      const connected = await connectDB();
      expect(connected).toBe(false);
      env.mongoUri = original;
    });
  });
});
