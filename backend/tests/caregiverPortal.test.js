import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';

import { env } from '../src/config/env.js';

env.jwtAccessSecret = env.jwtAccessSecret || 'test-access-secret-only';
env.jwtRefreshSecret = env.jwtRefreshSecret || 'test-refresh-secret-only';
env.nodeEnv = 'test';

import app from '../src/app.js';
import { signAccessToken } from '../src/utils/tokenUtils.js';
import { User } from '../src/models/User.js';
import { PatientProfile } from '../src/models/PatientProfile.js';
import { Caregiver } from '../src/models/Caregiver.js';
import { PatientMedication } from '../src/models/PatientMedication.js';
import { DoseLog } from '../src/models/DoseLog.js';
import { SafetyAlert } from '../src/models/SafetyAlert.js';
import { Notification } from '../src/models/Notification.js';

const oid = () => new mongoose.Types.ObjectId();

describe('Caregiver Dashboard & Patient Monitoring API (/api/caregiver-portal)', () => {
  const patient1UserId = oid();
  const patient2UserId = oid();
  const caregiverUserId = oid();
  const patient1ProfileId = oid();
  const patient2ProfileId = oid();

  const med1Id = oid();
  const med2Id = oid();
  const catalogMed1Id = oid();

  const todayStr = (() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  })();

  let users = [];
  let caregivers = [];
  let medications = [];
  let doseLogs = [];
  let safetyAlerts = [];
  let notifications = [];

  beforeEach(() => {
    users = [
      { _id: patient1UserId, name: 'Aarav', role: 'patient', accountStatus: 'active' },
      { _id: patient2UserId, name: 'Priya', role: 'patient', accountStatus: 'active' },
      { _id: caregiverUserId, name: 'Neha', role: 'caregiver', accountStatus: 'active' },
    ];

    caregivers = [
      {
        _id: oid(),
        patientId: patient1ProfileId,
        caregiverUserId,
        relationship: 'child',
        invitationStatus: 'accepted',
        active: true,
        permissions: {
          viewMedicationList: true,
          viewMedicationSchedule: true,
          viewDoseStatus: true,
          viewSafetyAlerts: false, // explicitly denied!
          viewAdherenceReports: true,
          receiveUpcomingDoseNotifications: true,
          receiveMissedDoseNotifications: true,
        },
      },
    ];

    medications = [
      {
        _id: med1Id,
        patientId: patient1ProfileId,
        medicationId: { _id: catalogMed1Id, canonicalId: 'metformin', genericName: 'Metformin' },
        prescribedDosage: '500 mg',
        frequency: 'Once daily',
        timings: ['23:59'],
        days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        active: true,
        startDate: new Date('2026-12-01'),
        endDate: null,
      },
      {
        _id: med2Id,
        patientId: patient1ProfileId,
        medicationId: { _id: oid(), canonicalId: 'amlodipine', genericName: 'Amlodipine' },
        prescribedDosage: '5 mg',
        frequency: 'Once daily',
        timings: ['08:00'],
        days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        active: true,
        startDate: new Date('2026-12-01'),
        endDate: null,
      },
    ];

    doseLogs = [
      {
        _id: oid(),
        patientId: patient1ProfileId,
        patientMedicationId: med2Id,
        scheduledDate: todayStr,
        scheduledTime: '08:00',
        status: 'taken',
        actualTakenTime: new Date(),
        recordedAt: new Date(),
      },
    ];

    safetyAlerts = [];
    notifications = [
      {
        _id: oid(),
        recipientId: caregiverUserId,
        patientId: patient1ProfileId,
        type: 'missed_dose',
        message: 'Amlodipine check-in',
        deliveryStatus: 'pending',
        createdAt: new Date(),
      },
    ];

    jest.spyOn(User, 'findById').mockImplementation((id) => {
      const u = users.find((x) => String(x._id) === String(id)) || null;
      return { select: async () => u, then: (r) => r(u) };
    });

    jest.spyOn(PatientProfile, 'findById').mockImplementation((id) => {
      const doc =
        String(id) === String(patient1ProfileId)
          ? { _id: patient1ProfileId, userId: { _id: patient1UserId, name: 'Aarav' }, timezone: 'Asia/Kolkata' }
          : null;
      return {
        select: () => ({
          populate: async () => doc,
        }),
        then: (r) => r(doc),
      };
    });

    jest.spyOn(Caregiver, 'find').mockImplementation((q) => {
      const list = caregivers
        .filter(
          (c) =>
            String(c.caregiverUserId) === String(q.caregiverUserId) &&
            c.invitationStatus === q.invitationStatus &&
            c.active === q.active
        )
        .map((c) => ({
          ...c,
          patientId: {
            _id: c.patientId,
            userId: { _id: patient1UserId, name: 'Aarav' },
          },
        }));
      return {
        populate: async () => list,
        then: (r) => r(list),
      };
    });

    jest.spyOn(Caregiver, 'findOne').mockImplementation(async (q) =>
      caregivers.find(
        (c) =>
          String(c.patientId) === String(q.patientId) &&
          String(c.caregiverUserId) === String(q.caregiverUserId) &&
          c.invitationStatus === q.invitationStatus
      ) || null
    );

    jest.spyOn(PatientMedication, 'find').mockImplementation((q) => {
      const list = medications.filter((m) => String(m.patientId) === String(q.patientId));
      return {
        populate: () => ({
          sort: async () => list,
        }),
      };
    });

    jest.spyOn(DoseLog, 'find').mockImplementation((q) => {
      const list = doseLogs.filter((d) => {
        if (String(d.patientId) !== String(q.patientId)) return false;
        if (typeof q.scheduledDate === 'string' && d.scheduledDate !== q.scheduledDate) return false;
        return true;
      });
      return {
        sort: async () => list,
      };
    });

    jest.spyOn(SafetyAlert, 'find').mockImplementation(() => ({
      populate: () => ({
        populate: () => ({
          sort: () => ({
            skip: () => ({
              limit: async () => safetyAlerts,
            }),
          }),
        }),
      }),
    }));
    jest.spyOn(SafetyAlert, 'countDocuments').mockResolvedValue(0);

    jest.spyOn(Notification, 'countDocuments').mockImplementation(async () =>
      notifications.filter((n) => n.deliveryStatus !== 'read').length
    );

    jest.spyOn(Notification, 'find').mockImplementation(() => ({
      sort: () => ({
        skip: () => ({
          limit: async () => notifications,
        }),
      }),
    }));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('blocks non-caregiver roles from accessing caregiver portal', async () => {
    const patientToken = signAccessToken(users[0]);
    const res = await request(app)
      .get('/api/caregiver-portal/dashboard')
      .set('Authorization', `Bearer ${patientToken}`);
    expect(res.status).toBe(403);
  });

  it('returns dashboard summary with connected patients, dose counts, and unread notifications', async () => {
    const cgToken = signAccessToken(users[2]);
    const res = await request(app)
      .get('/api/caregiver-portal/dashboard')
      .set('Authorization', `Bearer ${cgToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.connectedPatients).toBe(1);
    expect(res.body.data.takenDoses).toBe(1);
    expect(res.body.data.unreadNotifications).toBe(1);
    expect(res.body.data.patients[0].patientName).toBe('Aarav');
  });

  it('returns connected patient overview without exposing allergies or medical conditions', async () => {
    const cgToken = signAccessToken(users[2]);
    const res = await request(app)
      .get(`/api/caregiver-portal/patients/${patient1ProfileId}/overview`)
      .set('Authorization', `Bearer ${cgToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.patientName).toBe('Aarav');
    expect(res.body.data.medicationCount).toBe(2);
    expect(res.body.data.adherenceSummary.adherence).toBe(100);
    expect(res.body.data.allergies).toBeUndefined();
    expect(res.body.data.medicalConditions).toBeUndefined();
  });

  it('returns paginated medication schedule, dose monitoring, and adherence reports when permitted', async () => {
    const cgToken = signAccessToken(users[2]);

    const medsRes = await request(app)
      .get(`/api/caregiver-portal/patients/${patient1ProfileId}/medications?page=1&limit=1`)
      .set('Authorization', `Bearer ${cgToken}`);
    expect(medsRes.status).toBe(200);
    expect(medsRes.body.data.medications).toHaveLength(1);
    expect(medsRes.body.data.pagination.total).toBe(2);
    expect(medsRes.body.data.pagination.totalPages).toBe(2);

    const dosesRes = await request(app)
      .get(`/api/caregiver-portal/patients/${patient1ProfileId}/doses?date=${todayStr}`)
      .set('Authorization', `Bearer ${cgToken}`);
    expect(dosesRes.status).toBe(200);
    expect(dosesRes.body.data.taken).toHaveLength(1);
    expect(dosesRes.body.data.history).toHaveLength(1);

    const adhRes = await request(app)
      .get(`/api/caregiver-portal/patients/${patient1ProfileId}/adherence`)
      .set('Authorization', `Bearer ${cgToken}`);
    expect(adhRes.status).toBe(200);
    expect(adhRes.body.data.daily.adherence).toBe(100);
    expect(adhRes.body.data.weekly.adherence).toBe(100);
    expect(adhRes.body.data.monthly.adherence).toBe(100);
  });

  it('denies safety-alerts when viewSafetyAlerts is false, and allows when granted', async () => {
    const cgToken = signAccessToken(users[2]);

    const denied = await request(app)
      .get(`/api/caregiver-portal/patients/${patient1ProfileId}/safety-alerts`)
      .set('Authorization', `Bearer ${cgToken}`);
    expect(denied.status).toBe(403);

    // Grant permission
    caregivers[0].permissions.viewSafetyAlerts = true;
    const allowed = await request(app)
      .get(`/api/caregiver-portal/patients/${patient1ProfileId}/safety-alerts`)
      .set('Authorization', `Bearer ${cgToken}`);
    expect(allowed.status).toBe(200);
    expect(allowed.body.data.alerts).toEqual([]);
    expect(allowed.body.data.unavailable).toBe(true);
  });

  it('blocks access to unrelated patient IDs (IDOR protection)', async () => {
    const cgToken = signAccessToken(users[2]);
    const res = await request(app)
      .get(`/api/caregiver-portal/patients/${patient2ProfileId}/medications`)
      .set('Authorization', `Bearer ${cgToken}`);
    expect(res.status).toBe(403);
  });
});
