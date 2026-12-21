import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';

import { env } from '../src/config/env.js';

env.jwtAccessSecret = env.jwtAccessSecret || 'test-access-secret-only';
env.jwtRefreshSecret = env.jwtRefreshSecret || 'test-refresh-secret-only';
env.nodeEnv = 'test';

import app from '../src/app.js';
import { User } from '../src/models/User.js';
import { PatientProfile } from '../src/models/PatientProfile.js';
import { Medication } from '../src/models/Medication.js';
import { PatientMedication } from '../src/models/PatientMedication.js';
import { DoseLog } from '../src/models/DoseLog.js';
import { Caregiver } from '../src/models/Caregiver.js';
import { SafetyAlert } from '../src/models/SafetyAlert.js';
import { Notification } from '../src/models/Notification.js';
import { RefreshSession } from '../src/models/RefreshSession.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { processCaregiverNotifications } from '../src/services/notifications/caregiverNotificationService.js';

const oid = () => new mongoose.Types.ObjectId();

describe('Caregiver Module Full E2E Integration (Workflows 1–6)', () => {
  // Reference time: 2026-12-22T03:00:00Z -> 08:30 in Asia/Kolkata (UTC+05:30)
  const refDate = new Date('2026-12-22T03:00:00.000Z');
  const todayStr = '2026-12-22';

  let users = [];
  let profiles = [];
  let catalogMeds = [];
  let patientMeds = [];
  let doseLogs = [];
  let relationships = [];
  let safetyAlerts = [];
  let notifications = [];
  let sessions = [];

  const wrap = (store, doc) => ({
    ...doc,
    toJSON() {
      const c = { ...this };
      delete c.save;
      delete c.toJSON;
      return c;
    },
    save: async function save() {
      const idx = store.findIndex((i) => String(i._id) === String(this._id));
      if (idx >= 0) store[idx] = this;
      return this;
    },
  });

  const populatePatientMed = (pm) => ({
    ...pm,
    medicationId:
      catalogMeds.find((c) => String(c._id) === String(pm.medicationId)) || pm.medicationId,
  });

  beforeEach(() => {
    users = [];
    profiles = [];
    catalogMeds = [];
    patientMeds = [];
    doseLogs = [];
    relationships = [];
    safetyAlerts = [];
    notifications = [];
    sessions = [];

    jest.spyOn(User, 'findOne').mockImplementation((q) => {
      const u = users.find(
        (x) =>
          (!q.email || x.email === q.email) &&
          (!q.role || x.role === q.role)
      ) || null;
      const w = u ? wrap(users, u) : null;
      return { select: async () => w, then: (r) => r(w) };
    });

    jest.spyOn(User, 'findById').mockImplementation((id) => {
      const u = users.find((x) => String(x._id) === String(id)) || null;
      const w = u ? wrap(users, u) : null;
      return { select: async () => w, then: (r) => r(w) };
    });

    jest.spyOn(User, 'create').mockImplementation(async (data) => {
      const doc = wrap(users, {
        _id: oid(),
        accountStatus: 'active',
        emailVerified: false,
        createdAt: new Date(),
        ...data,
      });
      users.push(doc);
      return doc;
    });

    jest.spyOn(PatientProfile, 'create').mockImplementation(async (data) => {
      const doc = wrap(profiles, {
        _id: oid(),
        allergies: [],
        medicalConditions: [],
        timezone: 'Asia/Kolkata',
        ...data,
      });
      profiles.push(doc);
      return doc;
    });

    jest.spyOn(PatientProfile, 'findOne').mockImplementation(async (q) => {
      const m = profiles.find((p) => String(p.userId) === String(q.userId));
      return m ? wrap(profiles, m) : null;
    });

    jest.spyOn(PatientProfile, 'findById').mockImplementation((id) => {
      const found = profiles.find((p) => String(p._id) === String(id));
      const u = found ? users.find((x) => String(x._id) === String(found.userId)) : null;
      const populated = found
        ? { ...found, userId: { _id: u?._id, name: u?.name } }
        : null;
      return {
        select: () => ({ populate: async () => populated }),
        then: (r) => r(found ? wrap(profiles, found) : null),
      };
    });

    jest.spyOn(Medication, 'findOne').mockImplementation(async (q) =>
      catalogMeds.find((m) => m.canonicalId === q.canonicalId) || null
    );
    jest.spyOn(Medication, 'create').mockImplementation(async (data) => {
      const doc = { _id: oid(), ...data };
      catalogMeds.push(doc);
      return doc;
    });

    jest.spyOn(PatientMedication, 'create').mockImplementation(async (data) => {
      const doc = wrap(patientMeds, {
        _id: oid(),
        active: true,
        startDate: new Date('2026-12-01'),
        endDate: null,
        createdAt: new Date(),
        ...data,
      });
      patientMeds.push(doc);
      return doc;
    });

    jest.spyOn(PatientMedication, 'find').mockImplementation((q) => {
      const list = patientMeds
        .filter((pm) => String(pm.patientId) === String(q.patientId))
        .map((pm) => wrap(patientMeds, populatePatientMed(pm)));
      return {
        populate: () => ({ sort: async () => list }),
        then: (r) => r(list),
      };
    });

    jest.spyOn(PatientMedication, 'findById').mockImplementation((id) => {
      const pm = patientMeds.find((x) => String(x._id) === String(id));
      const pop = pm ? wrap(patientMeds, populatePatientMed(pm)) : null;
      return { populate: async () => pop, then: (r) => r(pop) };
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

    jest.spyOn(DoseLog, 'findOneAndUpdate').mockImplementation(async (f, u) => {
      let existing = doseLogs.find(
        (d) =>
          String(d.patientId) === String(f.patientId) &&
          String(d.patientMedicationId) === String(f.patientMedicationId) &&
          d.scheduledDate === f.scheduledDate &&
          d.scheduledTime === f.scheduledTime
      );
      if (existing) {
        Object.assign(existing, u.$set);
      } else {
        existing = wrap(doseLogs, { _id: oid(), ...f, ...u.$set });
        doseLogs.push(existing);
      }
      return wrap(doseLogs, existing);
    });

    jest.spyOn(DoseLog, 'find').mockImplementation((q) => {
      const list = doseLogs
        .filter(
          (d) =>
            String(d.patientId) === String(q.patientId) &&
            (typeof q.scheduledDate !== 'string' || d.scheduledDate === q.scheduledDate)
        )
        .map((d) => wrap(doseLogs, d));
      return { sort: async () => list };
    });

    jest.spyOn(Caregiver, 'create').mockImplementation(async (data) => {
      const doc = wrap(relationships, {
        _id: oid(),
        createdAt: new Date(),
        updatedAt: new Date(),
        ...data,
      });
      relationships.push(doc);
      return doc;
    });

    jest.spyOn(Caregiver, 'findById').mockImplementation(async (id) => {
      const m = relationships.find((r) => String(r._id) === String(id));
      return m ? wrap(relationships, m) : null;
    });

    jest.spyOn(Caregiver, 'findOne').mockImplementation(async (q) => {
      const m = relationships.find((r) => {
        if (q.patientId && String(r.patientId) !== String(q.patientId)) return false;
        if (q.email && r.email !== q.email) return false;
        if (q.caregiverUserId && String(r.caregiverUserId) !== String(q.caregiverUserId)) return false;
        if (typeof q.invitationStatus === 'string' && r.invitationStatus !== q.invitationStatus) return false;
        if (q.invitationStatus?.$in && !q.invitationStatus.$in.includes(r.invitationStatus)) return false;
        return true;
      });
      return m ? wrap(relationships, m) : null;
    });

    jest.spyOn(Caregiver, 'find').mockImplementation((q) => {
      const rawList = relationships.filter((r) => {
        if (q.patientId && String(r.patientId) !== String(q.patientId)) return false;
        if (q.caregiverUserId && q.caregiverUserId.$ne === null && !r.caregiverUserId) return false;
        if (q.caregiverUserId && q.caregiverUserId instanceof mongoose.Types.ObjectId && String(r.caregiverUserId) !== String(q.caregiverUserId)) return false;
        if (q.invitationStatus && r.invitationStatus !== q.invitationStatus) return false;
        if (q.active !== undefined && r.active !== q.active) return false;
        if (q.$or) {
          const ok = q.$or.some(
            (c) =>
              (c.caregiverUserId && String(r.caregiverUserId) === String(c.caregiverUserId)) ||
              (c.email && r.email === c.email)
          );
          if (!ok) return false;
        }
        return true;
      });

      const unpopulated = rawList.map((r) => wrap(relationships, { ...r }));
      const populated = rawList.map((r) => {
        const pf = profiles.find((p) => String(p._id) === String(r.patientId));
        const u = users.find((x) => String(x._id) === String(pf?.userId));
        return wrap(relationships, {
          ...r,
          patientId: { _id: r.patientId, userId: { _id: u?._id, name: u?.name } },
        });
      });

      return {
        populate: () => ({ sort: async () => populated, then: (res) => res(populated) }),
        sort: async () => unpopulated,
        then: (res) => res(unpopulated),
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
    jest.spyOn(SafetyAlert, 'countDocuments').mockImplementation(async () => safetyAlerts.length);

    jest.spyOn(Notification, 'findOne').mockImplementation(async (q) =>
      notifications.find((n) => q.dedupeKey && n.dedupeKey === q.dedupeKey) || null
    );
    jest.spyOn(Notification, 'create').mockImplementation(async (data) => {
      if (data.dedupeKey && notifications.some((n) => n.dedupeKey === data.dedupeKey)) {
        const err = new Error('Duplicate key');
        err.code = 11000;
        throw err;
      }
      const doc = wrap(notifications, { _id: oid(), createdAt: new Date(), ...data });
      notifications.push(doc);
      return doc;
    });
    jest.spyOn(Notification, 'find').mockImplementation((q) => {
      const list = notifications.filter((n) => String(n.recipientId) === String(q.recipientId));
      return {
        sort: () => ({
          skip: () => ({
            limit: async () => list,
          }),
        }),
      };
    });
    jest.spyOn(Notification, 'countDocuments').mockImplementation(async (q) =>
      notifications.filter(
        (n) =>
          String(n.recipientId) === String(q.recipientId) &&
          (!q.deliveryStatus?.$ne || n.deliveryStatus !== q.deliveryStatus.$ne)
      ).length
    );

    jest.spyOn(RefreshSession, 'create').mockImplementation(async (data) => {
      const s = wrap(sessions, { _id: oid(), revokedAt: null, ...data });
      sessions.push(s);
      return s;
    });
    jest.spyOn(AuditLog, 'create').mockImplementation(async (d) => d);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('executes all 6 Caregiver workflows end-to-end with strict RBAC and zero PHI leakage', async () => {
    // Register separate Patient and Caregiver accounts
    const pReg = await request(app).post('/api/auth/register').send({
      name: 'Aarav Patient',
      email: 'aarav.patient@example.com',
      password: 'StrongPassword!123',
      confirmPassword: 'StrongPassword!123',
      role: 'patient',
    });
    expect(pReg.status).toBe(201);
    const patientToken = pReg.body.data.accessToken;
    const patientProfileId = String(profiles[0]._id);

    const cReg = await request(app).post('/api/auth/register').send({
      name: 'Neha Caregiver',
      email: 'neha.caregiver@example.com',
      password: 'StrongPassword!456',
      confirmPassword: 'StrongPassword!456',
      role: 'caregiver',
    });
    expect(cReg.status).toBe(201);
    const caregiverToken = cReg.body.data.accessToken;

    // ------------------------------------------------------------------
    // WORKFLOW 1: Invitation
    // ------------------------------------------------------------------
    const inviteRes = await request(app)
      .post('/api/caregivers/invite')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        email: 'neha.caregiver@example.com',
        relationship: 'child',
        permissions: {
          viewMedicationList: true,
          viewMedicationSchedule: true,
          viewDoseStatus: true,
          viewSafetyAlerts: false,
          viewAdherenceReports: true,
          receiveUpcomingDoseNotifications: true,
          receiveMissedDoseNotifications: true,
        },
      });
    expect(inviteRes.status).toBe(201);
    const relId = inviteRes.body.data.relationship.id;

    const cgInvites = await request(app)
      .get('/api/caregivers/invitations')
      .set('Authorization', `Bearer ${caregiverToken}`);
    expect(cgInvites.status).toBe(200);
    expect(cgInvites.body.data.invitations).toHaveLength(1);
    expect(cgInvites.body.data.invitations[0].invitationStatus).toBe('pending');

    await request(app)
      .patch(`/api/caregivers/invitations/${relId}/accept`)
      .set('Authorization', `Bearer ${caregiverToken}`)
      .expect(200);

    const pInvitesAfter = await request(app)
      .get('/api/caregivers/invitations')
      .set('Authorization', `Bearer ${patientToken}`);
    expect(pInvitesAfter.body.data.invitations[0].invitationStatus).toBe('accepted');

    // ------------------------------------------------------------------
    // WORKFLOW 2: Permission Management
    // ------------------------------------------------------------------
    await request(app)
      .get(`/api/caregiver-portal/patients/${patientProfileId}/schedule`)
      .set('Authorization', `Bearer ${caregiverToken}`)
      .expect(200);

    // Patient disables schedule permission
    await request(app)
      .patch(`/api/caregivers/relationships/${relId}/permissions`)
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ viewMedicationSchedule: false })
      .expect(200);

    // Caregiver immediately loses schedule access
    await request(app)
      .get(`/api/caregiver-portal/patients/${patientProfileId}/schedule`)
      .set('Authorization', `Bearer ${caregiverToken}`)
      .expect(403);

    // Re-enable for workflow 3
    await request(app)
      .patch(`/api/caregivers/relationships/${relId}/permissions`)
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ viewMedicationSchedule: true })
      .expect(200);

    // ------------------------------------------------------------------
    // WORKFLOW 3: Medication Monitoring (read-only)
    // ------------------------------------------------------------------
    const upcomingMed = await request(app)
      .post('/api/medications')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        medId: 'metformin',
        dose: '500 mg',
        time: '08:40', // 10m ahead at 08:30 IST
        days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      });
    expect(upcomingMed.status).toBe(201);

    const missedMed = await request(app)
      .post('/api/medications')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        medId: 'amlodipine',
        dose: '5 mg',
        time: '07:30', // 60m overdue at 08:30 IST
        days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      });
    expect(missedMed.status).toBe(201);

    const cgDash = await request(app)
      .get('/api/caregiver-portal/dashboard')
      .set('Authorization', `Bearer ${caregiverToken}`);
    expect(cgDash.status).toBe(200);
    expect(cgDash.body.data.connectedPatients).toBe(1);

    // Caregiver MUST NOT modify medications or confirm doses on behalf of patient
    await request(app)
      .post('/api/medications')
      .set('Authorization', `Bearer ${caregiverToken}`)
      .send({ medId: 'ibuprofen', dose: '400 mg', time: '12:00' })
      .expect(403);

    await request(app)
      .post('/api/doses')
      .set('Authorization', `Bearer ${caregiverToken}`)
      .send({
        medicineId: missedMed.body.data.medication.id,
        date: todayStr,
        scheduledTime: '07:30',
        status: 'taken',
      })
      .expect(403);

    // ------------------------------------------------------------------
    // WORKFLOW 4: Safety Alerts (permission gated)
    // ------------------------------------------------------------------
    safetyAlerts.push({
      _id: oid(),
      patientId: patientProfileId,
      patientMedicationIds: [{ medicationId: { genericName: 'Warfarin' } }],
      safetyRuleId: { ruleType: 'interaction', evidenceSources: [] },
      matchedRuleCode: 'R-101',
      severity: 'major',
      explanation: 'Warfarin + Ibuprofen increases bleeding risk.',
      status: 'active',
      createdAt: new Date(),
    });

    // Denied initially
    await request(app)
      .get(`/api/caregiver-portal/patients/${patientProfileId}/safety-alerts`)
      .set('Authorization', `Bearer ${caregiverToken}`)
      .expect(403);

    // Granted by patient
    await request(app)
      .patch(`/api/caregivers/relationships/${relId}/permissions`)
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ viewSafetyAlerts: true })
      .expect(200);

    const alertsRes = await request(app)
      .get(`/api/caregiver-portal/patients/${patientProfileId}/safety-alerts`)
      .set('Authorization', `Bearer ${caregiverToken}`);
    expect(alertsRes.status).toBe(200);
    expect(alertsRes.body.data.alerts).toHaveLength(1);
    expect(alertsRes.body.data.alerts[0].severity).toBe('major');
    expect(alertsRes.body.data.alerts[0].explanation).toContain('bleeding risk');

    // ------------------------------------------------------------------
    // WORKFLOW 6: Notifications (before revocation)
    // ------------------------------------------------------------------
    const silentLogger = { warn: () => {}, error: () => {}, info: () => {} };
    const emailSender = jest.fn(async () => ({ delivered: true, mode: 'smtp' }));

    const n1 = await processCaregiverNotifications({
      referenceDate: refDate,
      upcomingWindowMinutes: 15,
      emailSender,
      logger: silentLogger,
    });
    expect(n1.upcomingSent).toBe(1);
    expect(n1.missedSent).toBe(1);

    // Second run prevents duplicates
    const n2 = await processCaregiverNotifications({
      referenceDate: refDate,
      upcomingWindowMinutes: 15,
      emailSender,
      logger: silentLogger,
    });
    expect(n2.duplicatesSkipped).toBe(2);

    // ------------------------------------------------------------------
    // WORKFLOW 5: Revocation (immediately blocks all subsequent access)
    // ------------------------------------------------------------------
    const revokeRes = await request(app)
      .delete(`/api/caregivers/relationships/${relId}`)
      .set('Authorization', `Bearer ${patientToken}`);
    expect(revokeRes.status).toBe(200);

    await request(app)
      .get(`/api/caregiver-portal/patients/${patientProfileId}/overview`)
      .set('Authorization', `Bearer ${caregiverToken}`)
      .expect(403);
    await request(app)
      .get(`/api/caregiver-portal/patients/${patientProfileId}/schedule`)
      .set('Authorization', `Bearer ${caregiverToken}`)
      .expect(403);
    await request(app)
      .get(`/api/caregiver-portal/patients/${patientProfileId}/safety-alerts`)
      .set('Authorization', `Bearer ${caregiverToken}`)
      .expect(403);
  });
});
