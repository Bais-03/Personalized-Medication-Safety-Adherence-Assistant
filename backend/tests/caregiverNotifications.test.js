import { jest } from '@jest/globals';
import mongoose from 'mongoose';

import { Caregiver } from '../src/models/Caregiver.js';
import { PatientProfile } from '../src/models/PatientProfile.js';
import { PatientMedication } from '../src/models/PatientMedication.js';
import { DoseLog } from '../src/models/DoseLog.js';
import { Notification } from '../src/models/Notification.js';
import { User } from '../src/models/User.js';
import {
  getNowInTimezone,
  buildNotificationMessage,
  deliverWithRetry,
  processCaregiverNotifications,
} from '../src/services/notifications/caregiverNotificationService.js';

const oid = () => new mongoose.Types.ObjectId();

describe('Caregiver Notifications & Missed-Dose Monitoring', () => {
  const patientUserId = oid();
  const patientProfileId = oid();
  const caregiverUserId = oid();
  const medUpcomingId = oid();
  const medMissedId = oid();

  // Reference time: 2026-12-22T03:00:00Z -> 08:30 in Asia/Kolkata (UTC+05:30)
  const refDate = new Date('2026-12-22T03:00:00.000Z');

  let relationships = [];
  let medications = [];
  let doseLogs = [];
  let notifications = [];
  const silentLogger = { warn: jest.fn(), error: jest.fn(), info: jest.fn() };

  const wrapNotification = (doc) => ({
    ...doc,
    save: async function save() {
      const idx = notifications.findIndex((n) => String(n._id) === String(this._id));
      if (idx >= 0) notifications[idx] = { ...this };
      return this;
    },
  });

  beforeEach(() => {
    silentLogger.warn.mockClear();
    silentLogger.error.mockClear();

    relationships = [
      {
        _id: oid(),
        patientId: patientProfileId,
        caregiverUserId,
        name: 'Neha',
        email: 'neha@example.com',
        relationship: 'child',
        invitationStatus: 'accepted',
        active: true,
        permissions: {
          viewMedicationList: true,
          viewMedicationSchedule: true,
          viewDoseStatus: true,
          viewSafetyAlerts: false,
          viewAdherenceReports: true,
          receiveUpcomingDoseNotifications: true,
          receiveMissedDoseNotifications: true,
        },
        notificationPreferences: {
          enabled: true,
          notifyAfterMinutes: 30,
          channels: ['email', 'in_app'],
        },
      },
    ];

    medications = [
      {
        _id: medUpcomingId,
        patientId: patientProfileId,
        medicationId: { _id: oid(), canonicalId: 'metformin', genericName: 'Metformin' },
        prescribedDosage: '500 mg',
        timings: ['08:40'], // 10 min ahead in Asia/Kolkata (08:30)
        days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        active: true,
      },
      {
        _id: medMissedId,
        patientId: patientProfileId,
        medicationId: { _id: oid(), canonicalId: 'amlodipine', genericName: 'Amlodipine' },
        prescribedDosage: '5 mg',
        timings: ['07:30'], // 60 min overdue in Asia/Kolkata (past 30 min grace)
        days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        active: true,
      },
    ];

    doseLogs = [];
    notifications = [];

    jest.spyOn(Caregiver, 'find').mockImplementation(async () => [...relationships]);
    jest.spyOn(Caregiver, 'findById').mockImplementation(async (id) =>
      relationships.find((r) => String(r._id) === String(id)) || null
    );

    jest.spyOn(PatientProfile, 'findById').mockImplementation((id) => {
      const profile =
        String(id) === String(patientProfileId)
          ? {
              _id: patientProfileId,
              userId: { _id: patientUserId, name: 'Aarav' },
              timezone: 'Asia/Kolkata',
            }
          : null;
      return {
        select: () => ({
          populate: async () => profile,
        }),
      };
    });

    jest.spyOn(PatientMedication, 'find').mockImplementation((q) => {
      const list = medications.filter((m) => String(m.patientId) === String(q.patientId));
      return {
        populate: () => ({
          sort: async () => list,
        }),
        then: (r) => r(list),
      };
    });

    jest.spyOn(DoseLog, 'findOne').mockImplementation(async (q) =>
      doseLogs.find(
        (d) =>
          String(d.patientId) === String(q.patientId) &&
          String(d.patientMedicationId) === String(q.patientMedicationId) &&
          d.scheduledDate === q.scheduledDate &&
          d.scheduledTime === q.scheduledTime
      ) || null
    );

    jest.spyOn(DoseLog, 'findOneAndUpdate').mockImplementation(async (filter, update) => {
      const doc = { _id: oid(), ...filter, ...update.$set };
      doseLogs.push(doc);
      return doc;
    });

    jest.spyOn(DoseLog, 'find').mockImplementation((q) => {
      const list = doseLogs.filter(
        (d) =>
          String(d.patientId) === String(q.patientId) &&
          (!q.scheduledDate || d.scheduledDate === q.scheduledDate)
      );
      return { sort: async () => list };
    });

    jest.spyOn(Notification, 'findOne').mockImplementation(async (q) =>
      notifications.find((n) => n.dedupeKey === q.dedupeKey) || null
    );

    jest.spyOn(Notification, 'create').mockImplementation(async (data) => {
      if (data.dedupeKey && notifications.some((n) => n.dedupeKey === data.dedupeKey)) {
        const err = new Error('Duplicate key');
        err.code = 11000;
        throw err;
      }
      const wrapped = wrapNotification({ _id: oid(), createdAt: new Date(), ...data });
      notifications.push(wrapped);
      return wrapped;
    });

    jest.spyOn(User, 'findById').mockImplementation(() => ({
      select: async () => ({ _id: caregiverUserId, email: 'neha@example.com', name: 'Neha' }),
    }));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('converts timestamps accurately in patient timezone and falls back to UTC on invalid tz', () => {
    const ist = getNowInTimezone('Asia/Kolkata', refDate);
    expect(ist.dateStr).toBe('2026-12-22');
    expect(ist.timeStr).toBe('08:30');
    expect(ist.minutesSinceMidnight).toBe(510);

    const fallback = getNowInTimezone('Invalid/Zone', refDate);
    expect(fallback.timezone).toBe('UTC');
    expect(fallback.timeStr).toBe('03:00');
  });

  it('scopes notification message content based on patient permissions (no unpermitted PHI)', () => {
    const full = buildNotificationMessage({
      type: 'missed_dose',
      patientName: 'Aarav',
      medicationName: 'Amlodipine',
      scheduledTime: '07:30',
      permissions: { viewMedicationList: true, viewMedicationSchedule: true, viewDoseStatus: true },
    });
    expect(full).toContain('Aarav');
    expect(full).toContain('Amlodipine');
    expect(full).toContain('07:30');

    const minimal = buildNotificationMessage({
      type: 'missed_dose',
      patientName: 'Aarav',
      medicationName: 'Amlodipine',
      scheduledTime: '07:30',
      permissions: { viewMedicationList: false, viewMedicationSchedule: false, viewDoseStatus: false },
    });
    expect(minimal).toContain('Aarav');
    expect(minimal).not.toContain('Amlodipine');
    expect(minimal).not.toContain('07:30');
  });

  it('sends upcoming & missed dose notifications and prevents duplicates on subsequent runs', async () => {
    const emailSender = jest.fn(async () => ({ delivered: true, mode: 'smtp' }));

    const first = await processCaregiverNotifications({
      referenceDate: refDate,
      upcomingWindowMinutes: 15,
      emailSender,
      logger: silentLogger,
    });

    expect(first.upcomingSent).toBe(1);
    expect(first.missedSent).toBe(1);
    expect(first.duplicatesSkipped).toBe(0);
    expect(notifications).toHaveLength(2);
    expect(notifications.every((n) => n.deliveryStatus === 'sent')).toBe(true);
    expect(emailSender).toHaveBeenCalledTimes(2);

    // Second run simulating restart / next cron tick must create zero duplicates
    const second = await processCaregiverNotifications({
      referenceDate: refDate,
      upcomingWindowMinutes: 15,
      emailSender,
      logger: silentLogger,
    });

    expect(second.upcomingSent).toBe(0);
    expect(second.missedSent).toBe(0);
    expect(second.duplicatesSkipped).toBe(2);
    expect(notifications).toHaveLength(2);
    expect(emailSender).toHaveBeenCalledTimes(2);
  });

  it('skips notifications when patient disables notification permissions', async () => {
    relationships[0].permissions.receiveUpcomingDoseNotifications = false;
    relationships[0].permissions.receiveMissedDoseNotifications = false;
    const emailSender = jest.fn(async () => ({ delivered: true }));

    const stats = await processCaregiverNotifications({
      referenceDate: refDate,
      emailSender,
      logger: silentLogger,
    });

    expect(stats.upcomingSent).toBe(0);
    expect(stats.missedSent).toBe(0);
    expect(notifications).toHaveLength(0);
    expect(emailSender).not.toHaveBeenCalled();
  });

  it('stops sending immediately if relationship is revoked before dispatch', async () => {
    const emailSender = jest.fn(async () => ({ delivered: true }));
    // Simulate relationship being revoked between initial query and live re-check
    jest.spyOn(Caregiver, 'findById').mockResolvedValue({
      ...relationships[0],
      invitationStatus: 'revoked',
      active: false,
    });

    const stats = await processCaregiverNotifications({
      referenceDate: refDate,
      emailSender,
      logger: silentLogger,
    });

    expect(stats.upcomingSent).toBe(0);
    expect(stats.missedSent).toBe(0);
    expect(stats.ineligibleSkipped).toBe(2);
    expect(notifications).toHaveLength(0);
    expect(emailSender).not.toHaveBeenCalled();
  });

  it('retries failed deliveries, logs errors, and never marks unconfirmed delivery as sent', async () => {
    const failingSender = jest.fn(async () => {
      throw new Error('SMTP connection timeout');
    });

    const stats = await processCaregiverNotifications({
      referenceDate: refDate,
      emailSender: failingSender,
      maxRetries: 2,
      logger: silentLogger,
    });

    expect(stats.failures).toBe(2);
    expect(failingSender).toHaveBeenCalledTimes(4); // 2 notifications * 2 attempts
    expect(notifications.every((n) => n.deliveryStatus === 'failed')).toBe(true);
    expect(notifications.every((n) => n.deliveryAttempts === 2)).toBe(true);
    expect(notifications.every((n) => n.lastError === 'SMTP connection timeout')).toBe(true);
    expect(silentLogger.error).toHaveBeenCalled();

    // Also test noop provider (delivered: false) stays 'pending'
    const noopResult = await deliverWithRetry(async () => ({ delivered: false, mode: 'noop' }), {
      logger: silentLogger,
    });
    expect(noopResult.delivered).toBe(false);
    expect(noopResult.lastError).toBeNull();
  });
});
