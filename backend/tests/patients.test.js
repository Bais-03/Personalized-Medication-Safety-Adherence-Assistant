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
import { AuditLog } from '../src/models/AuditLog.js';

const oid = () => new mongoose.Types.ObjectId();

describe('Patient Profiles & Medical History API (/api/patients)', () => {
  let users = [];
  let profiles = [];

  const patient1Id = oid();
  const patient2Id = oid();
  const caregiverId = oid();
  const clinicianId = oid();

  const attachProfileMethods = (doc) => {
    const profileObj = {
      ...doc,
      toJSON() {
        const copy = { ...this };
        delete copy.save;
        delete copy.toJSON;
        return copy;
      },
      save: async function save() {
        this.allergies = (this.allergies || []).map((a) => ({
          _id: a._id || oid(),
          ...a,
        }));
        this.medicalConditions = (this.medicalConditions || []).map((c) => ({
          _id: c._id || oid(),
          ...c,
        }));
        const idx = profiles.findIndex((p) => String(p._id) === String(this._id));
        if (idx >= 0) profiles[idx] = this;
        return this;
      },
    };
    return profileObj;
  };

  beforeEach(() => {
    users = [
      { _id: patient1Id, role: 'patient', accountStatus: 'active' },
      { _id: patient2Id, role: 'patient', accountStatus: 'active' },
      { _id: caregiverId, role: 'caregiver', accountStatus: 'active' },
      {
        _id: clinicianId,
        role: 'clinician',
        accountStatus: 'active',
        clinicianVerification: { status: 'verified' },
      },
    ];

    const p1 = attachProfileMethods({
      _id: oid(),
      userId: patient1Id,
      bloodGroup: 'B+',
      timezone: 'UTC',
      allergies: [],
      medicalConditions: [],
      authorizedClinicians: [{ clinicianUserId: clinicianId, status: 'active' }],
    });

    const p2 = attachProfileMethods({
      _id: oid(),
      userId: patient2Id,
      bloodGroup: 'O+',
      timezone: 'UTC',
      allergies: [],
      medicalConditions: [],
      authorizedClinicians: [],
    });

    profiles = [p1, p2];

    jest.spyOn(User, 'findById').mockImplementation((id) => {
      const user = users.find((u) => String(u._id) === String(id)) || null;
      return {
        select: async () => user,
        then: (resolve) => resolve(user),
      };
    });

    jest.spyOn(PatientProfile, 'findOne').mockImplementation(async (query) => {
      const match = profiles.find((p) => String(p.userId) === String(query.userId));
      return match || null;
    });

    jest.spyOn(PatientProfile, 'findById').mockImplementation(async (id) => {
      const match = profiles.find((p) => String(p._id) === String(id));
      return match || null;
    });

    jest.spyOn(PatientProfile, 'create').mockImplementation(async (data) => {
      const created = attachProfileMethods({
        _id: oid(),
        allergies: [],
        medicalConditions: [],
        ...data,
      });
      profiles.push(created);
      return created;
    });

    jest.spyOn(AuditLog, 'create').mockImplementation(async (entry) => entry);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('allows patient to view and update their profile, emergency contact, and timezone via /me', async () => {
    const token = signAccessToken(users[0]);

    const getRes = await request(app)
      .get('/api/patients/me')
      .set('Authorization', `Bearer ${token}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.profile.bloodGroup).toBe('B+');

    const putRes = await request(app)
      .put('/api/patients/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        timezone: 'Asia/Kolkata',
        gender: 'male',
        emergencyContact: {
          name: 'Neha Sharma',
          relationship: 'Daughter',
          phone: '9000000001',
          email: 'neha@example.com',
        },
      });

    expect(putRes.status).toBe(200);
    expect(putRes.body.data.profile.timezone).toBe('Asia/Kolkata');
    expect(putRes.body.data.profile.emergencyContact.name).toBe('Neha Sharma');
  });

  it('rejects invalid timezone and future dateOfBirth', async () => {
    const token = signAccessToken(users[0]);

    const badTz = await request(app)
      .put('/api/patients/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ timezone: 'Mars/Olympus_Mons' });
    expect(badTz.status).toBe(400);

    const futureDob = await request(app)
      .put('/api/patients/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ dateOfBirth: '2099-01-01' });
    expect(futureDob.status).toBe(400);
  });

  it('adds and removes medical conditions and populates safetyContext', async () => {
    const token = signAccessToken(users[0]);
    const patientId = String(profiles[0]._id);

    const addRes = await request(app)
      .post(`/api/patients/${patientId}/conditions`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        conditionId: 'hypertension',
        name: 'Hypertension',
        diagnosedDate: '2022-04-15',
        status: 'active',
        notes: 'Monitored regularly',
      });

    expect(addRes.status).toBe(201);
    expect(addRes.body.data.profile.medicalConditions).toHaveLength(1);
    expect(addRes.body.data.profile.safetyContext.conditionIds).toContain('hypertension');

    const conditionId = addRes.body.data.profile.medicalConditions[0]._id;
    const delRes = await request(app)
      .delete(`/api/patients/${patientId}/conditions/${conditionId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(delRes.status).toBe(200);
    expect(delRes.body.data.profile.medicalConditions).toHaveLength(0);
    expect(delRes.body.data.profile.safetyContext.conditionIds).toEqual([]);
  });

  it('adds, updates, and removes allergies while excluding refuted allergies from safetyContext', async () => {
    const token = signAccessToken(users[0]);
    const patientId = String(profiles[0]._id);

    const addRes = await request(app)
      .post(`/api/patients/${patientId}/allergies`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        substanceId: 'penicillin',
        substanceName: 'Penicillin',
        category: 'drug_class',
        reactionDescription: 'Hives and rash',
        severity: 'moderate',
        verificationStatus: 'patient_reported',
        source: 'patient',
      });

    expect(addRes.status).toBe(201);
    expect(addRes.body.data.profile.allergies).toHaveLength(1);
    expect(addRes.body.data.profile.safetyContext.allergyIds).toContain('penicillin');

    const allergyId = addRes.body.data.profile.allergies[0]._id;

    const updateRes = await request(app)
      .put(`/api/patients/${patientId}/allergies/${allergyId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        severity: 'severe',
        verificationStatus: 'refuted',
        reactionDescription: 'Clinician confirmed intolerance, not true allergy',
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.profile.allergies[0].severity).toBe('severe');
    expect(updateRes.body.data.profile.safetyContext.allergyIds).toEqual([]);

    const delRes = await request(app)
      .delete(`/api/patients/${patientId}/allergies/${allergyId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(delRes.status).toBe(200);
    expect(delRes.body.data.profile.allergies).toHaveLength(0);
  });

  it('enforces ownership (blocks IDOR) and role permissions', async () => {
    const token1 = signAccessToken(users[0]);
    const caregiverToken = signAccessToken(users[2]);
    const clinicianToken = signAccessToken(users[3]);
    const profile1Id = String(profiles[0]._id);
    const profile2Id = String(profiles[1]._id);

    // Patient 1 cannot read or mutate Patient 2's profile
    const idorGet = await request(app)
      .get(`/api/patients/${profile2Id}`)
      .set('Authorization', `Bearer ${token1}`);
    expect(idorGet.status).toBe(403);

    const idorCondition = await request(app)
      .post(`/api/patients/${profile2Id}/conditions`)
      .set('Authorization', `Bearer ${token1}`)
      .send({ name: 'Asthma' });
    expect(idorCondition.status).toBe(403);

    // Caregiver cannot access /api/patients/me
    const cgMe = await request(app)
      .get('/api/patients/me')
      .set('Authorization', `Bearer ${caregiverToken}`);
    expect(cgMe.status).toBe(403);

    // Authorized clinician can GET patient 1 profile, but cannot mutate conditions
    const clinGet = await request(app)
      .get(`/api/patients/${profile1Id}`)
      .set('Authorization', `Bearer ${clinicianToken}`);
    expect(clinGet.status).toBe(200);

    const clinMutate = await request(app)
      .post(`/api/patients/${profile1Id}/conditions`)
      .set('Authorization', `Bearer ${clinicianToken}`)
      .send({ name: 'Diabetes' });
    expect(clinMutate.status).toBe(403);
  });
});
