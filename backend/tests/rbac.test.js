import { jest } from '@jest/globals';
import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';

import { env } from '../src/config/env.js';

env.jwtAccessSecret = env.jwtAccessSecret || 'test-access-secret-only';
env.jwtRefreshSecret = env.jwtRefreshSecret || 'test-refresh-secret-only';
env.nodeEnv = 'test';

import { signAccessToken } from '../src/utils/tokenUtils.js';
import {
  ROLES,
  authenticateUser,
  authorizeRoles,
  requirePatientOwnership,
  requireCaregiverPermission,
  requireClinicianAccess,
  requireAdmin,
} from '../src/middleware/rbacMiddleware.js';
import { User } from '../src/models/User.js';
import { PatientProfile } from '../src/models/PatientProfile.js';
import { Caregiver } from '../src/models/Caregiver.js';
import { AuditLog } from '../src/models/AuditLog.js';
import app from '../src/app.js';

const oid = () => new mongoose.Types.ObjectId();

const buildTestRouterApp = () => {
  const testApp = express();
  testApp.use(express.json());

  testApp.get(
    '/test/patients/:patientId/medications',
    authenticateUser,
    requirePatientOwnership,
    (req, res) => res.status(200).json({ success: true, patientId: String(req.patientProfile._id) })
  );

  testApp.post(
    '/test/patients/:patientId/medications',
    authenticateUser,
    authorizeRoles(ROLES.PATIENT),
    requirePatientOwnership,
    (_req, res) => res.status(201).json({ success: true })
  );

  testApp.get(
    '/test/caregiver/patients/:patientId/adherence',
    authenticateUser,
    requireCaregiverPermission('shareAdherence'),
    (_req, res) => res.status(200).json({ success: true })
  );

  testApp.get(
    '/test/caregiver/patients/:patientId/alerts',
    authenticateUser,
    requireCaregiverPermission('shareSafetyAlerts'),
    (_req, res) => res.status(200).json({ success: true })
  );

  testApp.get(
    '/test/clinician/patients/:patientId/alerts',
    authenticateUser,
    requireClinicianAccess,
    (_req, res) => res.status(200).json({ success: true })
  );

  testApp.post(
    '/test/admin/rules/:id/publish',
    authenticateUser,
    requireAdmin,
    (_req, res) => res.status(200).json({ success: true })
  );

  return testApp;
};

describe('RBAC Authorization Middleware', () => {
  let users = [];
  let profiles = [];
  let caregivers = [];
  let auditLogs = [];

  const patient1Id = oid();
  const patient2Id = oid();
  const caregiverUserId = oid();
  const verifiedClinicianId = oid();
  const unverifiedClinicianId = oid();
  const adminUserId = oid();

  const profile1Id = oid();
  const profile2Id = oid();

  beforeEach(() => {
    users = [
      { _id: patient1Id, role: 'patient', accountStatus: 'active', clinicianVerification: { status: 'none' } },
      { _id: patient2Id, role: 'patient', accountStatus: 'active', clinicianVerification: { status: 'none' } },
      { _id: caregiverUserId, role: 'caregiver', accountStatus: 'active', clinicianVerification: { status: 'none' } },
      { _id: verifiedClinicianId, role: 'clinician', accountStatus: 'active', clinicianVerification: { status: 'verified' } },
      { _id: unverifiedClinicianId, role: 'clinician', accountStatus: 'active', clinicianVerification: { status: 'pending' } },
      { _id: adminUserId, role: 'admin', accountStatus: 'active', clinicianVerification: { status: 'none' } },
    ];

    profiles = [
      {
        _id: profile1Id,
        userId: patient1Id,
        authorizedClinicians: [{ clinicianUserId: verifiedClinicianId, status: 'active' }],
      },
      {
        _id: profile2Id,
        userId: patient2Id,
        authorizedClinicians: [],
      },
    ];

    caregivers = [
      {
        _id: oid(),
        patientId: profile1Id,
        caregiverUserId,
        invitationStatus: 'accepted',
        permissions: {
          shareMedications: true,
          shareAdherence: true,
          shareMissedDose: true,
          shareSafetyAlerts: false,
        },
      },
    ];

    auditLogs = [];

    jest.spyOn(User, 'findById').mockImplementation((id) => {
      const user = users.find((u) => String(u._id) === String(id)) || null;
      return {
        select: async () => user,
        then: (resolve) => resolve(user),
      };
    });

    jest.spyOn(PatientProfile, 'findById').mockImplementation(async (id) =>
      profiles.find((p) => String(p._id) === String(id)) || null
    );

    jest.spyOn(PatientProfile, 'findOne').mockImplementation(async (query) =>
      profiles.find((p) => String(p.userId) === String(query.userId)) || null
    );

    jest.spyOn(Caregiver, 'findOne').mockImplementation(async (query) =>
      caregivers.find(
        (c) =>
          String(c.patientId) === String(query.patientId) &&
          String(c.caregiverUserId) === String(query.caregiverUserId) &&
          c.invitationStatus === query.invitationStatus
      ) || null
    );

    jest.spyOn(AuditLog, 'create').mockImplementation(async (entry) => {
      auditLogs.push(entry);
      return entry;
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('prevents self-assigning clinician or admin role during public registration', async () => {
    const clinicianRes = await request(app).post('/api/auth/register').send({
      name: 'Dr. Fake',
      email: 'drfake@example.com',
      password: 'StrongPassword!123',
      confirmPassword: 'StrongPassword!123',
      role: 'clinician',
    });
    expect(clinicianRes.status).toBe(400);

    const adminRes = await request(app).post('/api/auth/register').send({
      name: 'Fake Admin',
      email: 'adminfake@example.com',
      password: 'StrongPassword!123',
      confirmPassword: 'StrongPassword!123',
      role: 'admin',
    });
    expect(adminRes.status).toBe(400);
  });

  it('PATIENT: allows own record access and blocks IDOR / userId spoofing', async () => {
    const testApp = buildTestRouterApp();
    const token1 = signAccessToken(users[0]);

    const ownRes = await request(testApp)
      .get(`/test/patients/${profile1Id}/medications`)
      .set('Authorization', `Bearer ${token1}`);
    expect(ownRes.status).toBe(200);

    const idorRes = await request(testApp)
      .get(`/test/patients/${profile2Id}/medications`)
      .set('Authorization', `Bearer ${token1}`);
    expect(idorRes.status).toBe(403);

    const spoofRes = await request(testApp)
      .post(`/test/patients/${profile1Id}/medications`)
      .set('Authorization', `Bearer ${token1}`)
      .send({ userId: String(patient2Id) });
    expect(spoofRes.status).toBe(403);
  });

  it('CAREGIVER: enforces explicit consent, scoped permissions, and blocks prescribing/unrelated patients', async () => {
    const testApp = buildTestRouterApp();
    const cgToken = signAccessToken(users[2]);

    const allowedRes = await request(testApp)
      .get(`/test/caregiver/patients/${profile1Id}/adherence`)
      .set('Authorization', `Bearer ${cgToken}`);
    expect(allowedRes.status).toBe(200);

    const unpermittedRes = await request(testApp)
      .get(`/test/caregiver/patients/${profile1Id}/alerts`)
      .set('Authorization', `Bearer ${cgToken}`);
    expect(unpermittedRes.status).toBe(403);

    const unrelatedRes = await request(testApp)
      .get(`/test/caregiver/patients/${profile2Id}/adherence`)
      .set('Authorization', `Bearer ${cgToken}`);
    expect(unrelatedRes.status).toBe(403);

    const prescribeRes = await request(testApp)
      .post(`/test/patients/${profile1Id}/medications`)
      .set('Authorization', `Bearer ${cgToken}`);
    expect(prescribeRes.status).toBe(403);
  });

  it('CLINICIAN: requires verified account AND explicit patient authorization', async () => {
    const testApp = buildTestRouterApp();
    const verifiedToken = signAccessToken(users[3]);
    const unverifiedToken = signAccessToken(users[4]);

    const unverifiedRes = await request(testApp)
      .get(`/test/clinician/patients/${profile1Id}/alerts`)
      .set('Authorization', `Bearer ${unverifiedToken}`);
    expect(unverifiedRes.status).toBe(403);

    const unauthorizedPatientRes = await request(testApp)
      .get(`/test/clinician/patients/${profile2Id}/alerts`)
      .set('Authorization', `Bearer ${verifiedToken}`);
    expect(unauthorizedPatientRes.status).toBe(403);

    const authorizedRes = await request(testApp)
      .get(`/test/clinician/patients/${profile1Id}/alerts`)
      .set('Authorization', `Bearer ${verifiedToken}`);
    expect(authorizedRes.status).toBe(200);
  });

  it('ADMIN: allows audited admin actions, denies non-admins, and denies unrestricted patient PHI access', async () => {
    const testApp = buildTestRouterApp();
    const adminToken = signAccessToken(users[5]);
    const patientToken = signAccessToken(users[0]);

    const nonAdminRes = await request(testApp)
      .post(`/test/admin/rules/${oid()}/publish`)
      .set('Authorization', `Bearer ${patientToken}`);
    expect(nonAdminRes.status).toBe(403);

    const ruleId = oid();
    const adminRes = await request(testApp)
      .post(`/test/admin/rules/${ruleId}/publish`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(200);
    expect(auditLogs.length).toBe(1);
    expect(String(auditLogs[0].actorId)).toBe(String(adminUserId));

    const adminPhiRes = await request(testApp)
      .get(`/test/patients/${profile1Id}/medications`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminPhiRes.status).toBe(403);
  });
});
