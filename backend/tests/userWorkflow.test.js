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
import { Notification } from '../src/models/Notification.js';
import { RefreshSession } from '../src/models/RefreshSession.js';
import { AuditLog } from '../src/models/AuditLog.js';

const oid = () => new mongoose.Types.ObjectId();

const extractCookies = (setCookieHeader = []) => {
  const map = {};
  for (const raw of setCookieHeader) {
    const [pair] = raw.split(';');
    const eqIdx = pair.indexOf('=');
    if (eqIdx > 0) {
      map[pair.slice(0, eqIdx).trim()] = decodeURIComponent(pair.slice(eqIdx + 1).trim());
    }
  }
  return map;
};

describe('End-to-End User Data Persistence Across Logout & Login', () => {
  let users = [];
  let profiles = [];
  let catalogMeds = [];
  let patientMeds = [];
  let doseLogs = [];
  let caregivers = [];
  let notifications = [];
  let sessions = [];

  const wrapDoc = (store, doc) => ({
    ...doc,
    toJSON() {
      const copy = { ...this };
      delete copy.save;
      delete copy.toJSON;
      return copy;
    },
    save: async function save() {
      if (Array.isArray(this.allergies)) {
        this.allergies = this.allergies.map((a) => ({ _id: a._id || oid(), ...a }));
      }
      if (Array.isArray(this.medicalConditions)) {
        this.medicalConditions = this.medicalConditions.map((c) => ({ _id: c._id || oid(), ...c }));
      }
      const idx = store.findIndex((item) => String(item._id) === String(this._id));
      if (idx >= 0) store[idx] = this;
      return this;
    },
  });

  beforeEach(() => {
    users = [];
    profiles = [];
    catalogMeds = [];
    patientMeds = [];
    doseLogs = [];
    caregivers = [];
    notifications = [];
    sessions = [];

    jest.spyOn(User, 'findOne').mockImplementation((query) => {
      const match = users.find((u) => !query.email || u.email === query.email) || null;
      const wrapped = match ? wrapDoc(users, match) : null;
      return { select: async () => wrapped, then: (r) => r(wrapped) };
    });

    jest.spyOn(User, 'findById').mockImplementation((id) => {
      const match = users.find((u) => String(u._id) === String(id)) || null;
      const wrapped = match ? wrapDoc(users, match) : null;
      return { select: async () => wrapped, then: (r) => r(wrapped) };
    });

    jest.spyOn(User, 'create').mockImplementation(async (data) => {
      const doc = wrapDoc(users, {
        _id: oid(),
        accountStatus: 'active',
        emailVerified: false,
        role: 'patient',
        createdAt: new Date(),
        ...data,
      });
      users.push(doc);
      return doc;
    });

    jest.spyOn(PatientProfile, 'create').mockImplementation(async (data) => {
      const doc = wrapDoc(profiles, {
        _id: oid(),
        allergies: [],
        medicalConditions: [],
        timezone: 'UTC',
        ...data,
      });
      profiles.push(doc);
      return doc;
    });

    jest.spyOn(PatientProfile, 'findOne').mockImplementation(async (q) => {
      const m = profiles.find((p) => String(p.userId) === String(q.userId));
      return m ? wrapDoc(profiles, m) : null;
    });

    jest.spyOn(PatientProfile, 'findById').mockImplementation(async (id) => {
      const m = profiles.find((p) => String(p._id) === String(id));
      return m ? wrapDoc(profiles, m) : null;
    });

    jest.spyOn(Medication, 'findOne').mockImplementation(async (q) =>
      catalogMeds.find((m) => m.canonicalId === q.canonicalId) || null
    );

    jest.spyOn(Medication, 'create').mockImplementation(async (data) => {
      const doc = { _id: oid(), ...data };
      catalogMeds.push(doc);
      return doc;
    });

    const populateMed = (pm) => ({
      ...pm,
      medicationId: catalogMeds.find((c) => String(c._id) === String(pm.medicationId)) || pm.medicationId,
    });

    jest.spyOn(PatientMedication, 'create').mockImplementation(async (data) => {
      const doc = wrapDoc(patientMeds, {
        _id: oid(),
        active: true,
        stockDaysLeft: 30,
        refillReminded: false,
        createdAt: new Date(),
        ...data,
      });
      patientMeds.push(doc);
      return doc;
    });

    jest.spyOn(PatientMedication, 'find').mockImplementation((q) => {
      const list = patientMeds
        .filter((pm) => String(pm.patientId) === String(q.patientId))
        .map((pm) => wrapDoc(patientMeds, populateMed(pm)));
      return {
        populate: () => ({
          sort: async () => list,
        }),
        then: (r) => r(list),
      };
    });

    jest.spyOn(PatientMedication, 'findById').mockImplementation((id) => {
      const found = patientMeds.find((pm) => String(pm._id) === String(id));
      const populated = found ? wrapDoc(patientMeds, populateMed(found)) : null;
      return {
        populate: async () => populated,
        then: (r) => r(populated),
      };
    });

    jest.spyOn(PatientMedication, 'findOne').mockImplementation((q) => {
      const found = patientMeds.find(
        (pm) => String(pm._id) === String(q._id) && String(pm.patientId) === String(q.patientId)
      );
      const wrapped = found ? wrapDoc(patientMeds, found) : null;
      return {
        populate: async () => (found ? wrapDoc(patientMeds, populateMed(found)) : null),
        then: (r) => r(wrapped),
      };
    });

    jest.spyOn(PatientMedication, 'findOneAndDelete').mockImplementation(async (q) => {
      const idx = patientMeds.findIndex(
        (pm) => String(pm._id) === String(q._id) && String(pm.patientId) === String(q.patientId)
      );
      if (idx === -1) return null;
      const [removed] = patientMeds.splice(idx, 1);
      return removed;
    });

    jest.spyOn(DoseLog, 'find').mockImplementation((q) => {
      const list = doseLogs
        .filter((d) => {
          if (String(d.patientId) !== String(q.patientId)) return false;
          if (typeof q.scheduledDate === 'string' && d.scheduledDate !== q.scheduledDate) return false;
          if (q.scheduledDate && typeof q.scheduledDate === 'object') {
            if (q.scheduledDate.$gte && d.scheduledDate < q.scheduledDate.$gte) return false;
            if (q.scheduledDate.$lte && d.scheduledDate > q.scheduledDate.$lte) return false;
          }
          return true;
        })
        .map((d) => wrapDoc(doseLogs, d));
      return {
        sort: async () => list,
      };
    });

    jest.spyOn(DoseLog, 'findOneAndUpdate').mockImplementation(async (filter, update) => {
      let existing = doseLogs.find(
        (d) =>
          String(d.patientId) === String(filter.patientId) &&
          String(d.patientMedicationId) === String(filter.patientMedicationId) &&
          d.scheduledDate === filter.scheduledDate &&
          d.scheduledTime === filter.scheduledTime
      );
      if (existing) {
        Object.assign(existing, update.$set);
      } else {
        existing = wrapDoc(doseLogs, {
          _id: oid(),
          ...filter,
          ...update.$set,
        });
        doseLogs.push(existing);
      }
      return wrapDoc(doseLogs, existing);
    });

    jest.spyOn(Caregiver, 'findOne').mockImplementation(async (q) => {
      const m = caregivers.find((c) => String(c.patientId) === String(q.patientId));
      return m ? wrapDoc(caregivers, m) : null;
    });

    jest.spyOn(Caregiver, 'create').mockImplementation(async (data) => {
      const doc = wrapDoc(caregivers, { _id: oid(), ...data });
      caregivers.push(doc);
      return doc;
    });

    jest.spyOn(Notification, 'create').mockImplementation(async (data) => {
      const doc = wrapDoc(notifications, { _id: oid(), createdAt: new Date(), ...data });
      notifications.push(doc);
      return doc;
    });

    jest.spyOn(Notification, 'find').mockImplementation((q) => {
      const list = notifications
        .filter((n) => String(n.patientId) === String(q.patientId))
        .map((n) => wrapDoc(notifications, n));
      return {
        sort: () => ({
          limit: async () => list,
        }),
      };
    });

    jest.spyOn(RefreshSession, 'create').mockImplementation(async (data) => {
      const s = wrapDoc(sessions, { _id: oid(), revokedAt: null, ...data });
      sessions.push(s);
      return s;
    });

    jest.spyOn(RefreshSession, 'findOne').mockImplementation(async (q) => {
      const m = sessions.find((s) => s.tokenHash === q.tokenHash);
      return m ? wrapDoc(sessions, m) : null;
    });

    jest.spyOn(AuditLog, 'create').mockImplementation(async (d) => d);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('starts a newly registered user completely empty, persists updates, and restores them after logout/login without leaking to other users', async () => {
    // 1. Register User A
    const regA = await request(app).post('/api/auth/register').send({
      name: 'User A',
      email: 'usera@example.com',
      password: 'StrongPassword!123',
      confirmPassword: 'StrongPassword!123',
      role: 'patient',
    });
    expect(regA.status).toBe(201);
    const tokenA = regA.body.data.accessToken;
    const cookiesA = extractCookies(regA.headers['set-cookie']);

    // 2. Verify initial empty state for User A
    const [initProfile, initMeds, initDoses, initCaregiver] = await Promise.all([
      request(app).get('/api/patients/me').set('Authorization', `Bearer ${tokenA}`),
      request(app).get('/api/medications').set('Authorization', `Bearer ${tokenA}`),
      request(app).get('/api/doses').set('Authorization', `Bearer ${tokenA}`),
      request(app).get('/api/caregiver').set('Authorization', `Bearer ${tokenA}`),
    ]);

    expect(initProfile.body.data.profile.allergies).toEqual([]);
    expect(initProfile.body.data.profile.medicalConditions).toEqual([]);
    expect(initMeds.body.data.medications).toEqual([]);
    expect(initDoses.body.data.doses).toEqual([]);
    expect(initCaregiver.body.data.caregiver).toBeNull();

    const patientAId = initProfile.body.data.profile._id;

    // 3. User A adds allergy, condition, medication, dose log, and caregiver
    await request(app)
      .post(`/api/patients/${patientAId}/allergies`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ substanceId: 'penicillin', substanceName: 'Penicillin' })
      .expect(201);

    await request(app)
      .post(`/api/patients/${patientAId}/conditions`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ conditionId: 'hypertension', name: 'Hypertension' })
      .expect(201);

    const medRes = await request(app)
      .post('/api/medications')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        medId: 'metformin',
        dose: '500 mg',
        time: '08:00',
        days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        foodNote: 'With breakfast',
      });
    expect(medRes.status).toBe(201);
    const addedMedId = medRes.body.data.medication.id;

    await request(app)
      .post('/api/doses')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        medicineId: addedMedId,
        date: '2026-12-21',
        scheduledTime: '08:00',
        status: 'taken',
      })
      .expect(200);

    await request(app)
      .put('/api/caregiver')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: 'Neha Sharma',
        email: 'neha@example.com',
        relation: 'Daughter',
      })
      .expect(200);

    // 4. Logout User A
    await request(app)
      .post('/api/auth/logout')
      .set('Cookie', [`refreshToken=${cookiesA.refreshToken}`, `csrfToken=${cookiesA.csrfToken}`])
      .set('x-csrf-token', cookiesA.csrfToken)
      .expect(200);

    // 5. Log User A back in and verify all saved data is returned
    const loginA = await request(app).post('/api/auth/login').send({
      email: 'usera@example.com',
      password: 'StrongPassword!123',
    });
    expect(loginA.status).toBe(200);
    const newTokenA = loginA.body.data.accessToken;

    const [reloadedProfile, reloadedMeds, reloadedDoses, reloadedCaregiver] = await Promise.all([
      request(app).get('/api/patients/me').set('Authorization', `Bearer ${newTokenA}`),
      request(app).get('/api/medications').set('Authorization', `Bearer ${newTokenA}`),
      request(app).get('/api/doses?date=2026-12-21').set('Authorization', `Bearer ${newTokenA}`),
      request(app).get('/api/caregiver').set('Authorization', `Bearer ${newTokenA}`),
    ]);

    expect(reloadedProfile.body.data.profile.allergies).toHaveLength(1);
    expect(reloadedProfile.body.data.profile.allergies[0].substanceId).toBe('penicillin');
    expect(reloadedProfile.body.data.profile.medicalConditions).toHaveLength(1);
    expect(reloadedProfile.body.data.profile.medicalConditions[0].conditionId).toBe('hypertension');
    expect(reloadedMeds.body.data.medications).toHaveLength(1);
    expect(reloadedMeds.body.data.medications[0].medId).toBe('metformin');
    expect(reloadedDoses.body.data.doses).toHaveLength(1);
    expect(reloadedDoses.body.data.doses[0].status).toBe('taken');
    expect(reloadedCaregiver.body.data.caregiver.name).toBe('Neha Sharma');

    // 6. Register User B and verify User B starts completely empty (zero data leakage)
    const regB = await request(app).post('/api/auth/register').send({
      name: 'User B',
      email: 'userb@example.com',
      password: 'StrongPassword!456',
      confirmPassword: 'StrongPassword!456',
      role: 'patient',
    });
    expect(regB.status).toBe(201);
    const tokenB = regB.body.data.accessToken;

    const [profileB, medsB, caregiverB] = await Promise.all([
      request(app).get('/api/patients/me').set('Authorization', `Bearer ${tokenB}`),
      request(app).get('/api/medications').set('Authorization', `Bearer ${tokenB}`),
      request(app).get('/api/caregiver').set('Authorization', `Bearer ${tokenB}`),
    ]);

    expect(profileB.body.data.profile.allergies).toEqual([]);
    expect(profileB.body.data.profile.medicalConditions).toEqual([]);
    expect(medsB.body.data.medications).toEqual([]);
    expect(caregiverB.body.data.caregiver).toBeNull();
  });
});
