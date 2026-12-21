import { jest } from '@jest/globals';
import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';

import { env } from '../src/config/env.js';

env.jwtAccessSecret = env.jwtAccessSecret || 'test-access-secret-only';
env.jwtRefreshSecret = env.jwtRefreshSecret || 'test-refresh-secret-only';
env.nodeEnv = 'test';

import app from '../src/app.js';
import { signAccessToken } from '../src/utils/tokenUtils.js';
import { authenticateUser, requireCaregiverPermission } from '../src/middleware/rbacMiddleware.js';
import { User } from '../src/models/User.js';
import { PatientProfile } from '../src/models/PatientProfile.js';
import { Caregiver } from '../src/models/Caregiver.js';
import { Notification } from '../src/models/Notification.js';
import { AuditLog } from '../src/models/AuditLog.js';

const oid = () => new mongoose.Types.ObjectId();

describe('Caregiver Invitation & Permission Management API (/api/caregivers)', () => {
  let users = [];
  let profiles = [];
  let relationships = [];

  const patient1UserId = oid();
  const patient2UserId = oid();
  const caregiver1UserId = oid();
  const caregiver2UserId = oid();

  const patient1ProfileId = oid();
  const patient2ProfileId = oid();

  const wrapDoc = (store, doc) => ({
    ...doc,
    toJSON() {
      const copy = { ...this };
      delete copy.save;
      delete copy.toJSON;
      return copy;
    },
    save: async function save() {
      const idx = store.findIndex((item) => String(item._id) === String(this._id));
      if (idx >= 0) store[idx] = this;
      return this;
    },
  });

  const makeChain = (items) => ({
    populate: () => ({
      sort: async () => items,
    }),
    sort: async () => items,
    then: (r) => r(items),
  });

  beforeEach(() => {
    users = [
      { _id: patient1UserId, name: 'Aarav', email: 'aarav@example.com', role: 'patient', accountStatus: 'active' },
      { _id: patient2UserId, name: 'Priya', email: 'priya@example.com', role: 'patient', accountStatus: 'active' },
      { _id: caregiver1UserId, name: 'Neha', email: 'neha@example.com', role: 'caregiver', accountStatus: 'active' },
      { _id: caregiver2UserId, name: 'Rohan', email: 'rohan@example.com', role: 'caregiver', accountStatus: 'active' },
    ];

    profiles = [
      {
        _id: patient1ProfileId,
        userId: patient1UserId,
        allergies: [{ substanceId: 'penicillin' }],
        medicalConditions: [{ conditionId: 'diabetes', name: 'Type 2 Diabetes' }],
      },
      {
        _id: patient2ProfileId,
        userId: patient2UserId,
        allergies: [],
        medicalConditions: [],
      },
    ];

    relationships = [];

    jest.spyOn(User, 'findById').mockImplementation((id) => {
      const u = users.find((x) => String(x._id) === String(id)) || null;
      return { select: async () => u, then: (r) => r(u) };
    });

    jest.spyOn(User, 'findOne').mockImplementation(async (q) =>
      users.find(
        (x) =>
          (!q.email || x.email === q.email) &&
          (!q.role || x.role === q.role)
      ) || null
    );

    jest.spyOn(PatientProfile, 'findOne').mockImplementation(async (q) =>
      profiles.find((p) => String(p.userId) === String(q.userId)) || null
    );

    jest.spyOn(PatientProfile, 'findById').mockImplementation(async (id) =>
      profiles.find((p) => String(p._id) === String(id)) || null
    );

    jest.spyOn(Caregiver, 'findOne').mockImplementation(async (q) => {
      const match = relationships.find((r) => {
        if (q.patientId && String(r.patientId) !== String(q.patientId)) return false;
        if (q.email && r.email !== q.email) return false;
        if (q.caregiverUserId && String(r.caregiverUserId) !== String(q.caregiverUserId)) return false;
        if (typeof q.invitationStatus === 'string' && r.invitationStatus !== q.invitationStatus) return false;
        if (q.invitationStatus?.$in && !q.invitationStatus.$in.includes(r.invitationStatus)) return false;
        return true;
      });
      return match ? wrapDoc(relationships, match) : null;
    });

    jest.spyOn(Caregiver, 'findById').mockImplementation(async (id) => {
      const match = relationships.find((r) => String(r._id) === String(id));
      return match ? wrapDoc(relationships, match) : null;
    });

    jest.spyOn(Caregiver, 'find').mockImplementation((q) => {
      const list = relationships
        .filter((r) => {
          if (q.patientId && String(r.patientId) !== String(q.patientId)) return false;
          if (q.caregiverUserId && String(r.caregiverUserId) !== String(q.caregiverUserId)) return false;
          if (q.invitationStatus && r.invitationStatus !== q.invitationStatus) return false;
          if (q.active !== undefined && r.active !== q.active) return false;
          if (q.$or) {
            const ok = q.$or.some(
              (cond) =>
                (cond.caregiverUserId && String(r.caregiverUserId) === String(cond.caregiverUserId)) ||
                (cond.email && r.email === cond.email)
            );
            if (!ok) return false;
          }
          return true;
        })
        .map((r) => {
          const p = profiles.find((pf) => String(pf._id) === String(r.patientId));
          const u = users.find((usr) => String(usr._id) === String(p?.userId));
          return wrapDoc(relationships, {
            ...r,
            patientId: { _id: r.patientId, userId: { _id: u?._id, name: u?.name } },
          });
        });
      return makeChain(list);
    });

    jest.spyOn(Caregiver, 'create').mockImplementation(async (data) => {
      const doc = wrapDoc(relationships, {
        _id: oid(),
        createdAt: new Date(),
        updatedAt: new Date(),
        ...data,
      });
      relationships.push(doc);
      return doc;
    });

    jest.spyOn(Notification, 'create').mockImplementation(async (d) => d);
    jest.spyOn(AuditLog, 'create').mockImplementation(async (d) => d);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('creates a pending invitation, hides PHI, and does not grant access before acceptance', async () => {
    const patientToken = signAccessToken(users[0]);
    const cgToken = signAccessToken(users[2]);

    const inviteRes = await request(app)
      .post('/api/caregivers/invite')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        email: 'neha@example.com',
        relationship: 'child',
        permissions: { viewMedicationList: true, viewSafetyAlerts: false },
      });

    expect(inviteRes.status).toBe(201);
    expect(inviteRes.body.data.relationship.invitationStatus).toBe('pending');
    expect(inviteRes.body.data.relationship.allergies).toBeUndefined();
    expect(inviteRes.body.data.relationship.medicalConditions).toBeUndefined();

    // Before acceptance, connected-patients is empty
    const connectedBefore = await request(app)
      .get('/api/caregivers/connected-patients')
      .set('Authorization', `Bearer ${cgToken}`);
    expect(connectedBefore.status).toBe(200);
    expect(connectedBefore.body.data.patients).toHaveLength(0);

    // Before acceptance, RBAC middleware denies access
    const gatedApp = express();
    gatedApp.get(
      '/gated/:patientId',
      authenticateUser,
      requireCaregiverPermission('viewMedicationList'),
      (_req, res) => res.json({ ok: true })
    );
    const deniedRes = await request(gatedApp)
      .get(`/gated/${patient1ProfileId}`)
      .set('Authorization', `Bearer ${cgToken}`);
    expect(deniedRes.status).toBe(403);
  });

  it('rejects invalid invitations (unregistered email, self-invite, duplicate active, invalid role)', async () => {
    const patientToken = signAccessToken(users[0]);
    const cgToken = signAccessToken(users[2]);

    // Caregiver cannot invite
    const cgInvite = await request(app)
      .post('/api/caregivers/invite')
      .set('Authorization', `Bearer ${cgToken}`)
      .send({ email: 'rohan@example.com', relationship: 'child' });
    expect(cgInvite.status).toBe(403);

    // Self-invite blocked
    const selfInvite = await request(app)
      .post('/api/caregivers/invite')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ email: 'aarav@example.com', relationship: 'other' });
    expect(selfInvite.status).toBe(400);

    // Unregistered email
    const missingUser = await request(app)
      .post('/api/caregivers/invite')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ email: 'unknown@example.com', relationship: 'child' });
    expect(missingUser.status).toBe(404);

    // Duplicate invite blocked
    await request(app)
      .post('/api/caregivers/invite')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ email: 'neha@example.com', relationship: 'child' })
      .expect(201);

    const dupInvite = await request(app)
      .post('/api/caregivers/invite')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ email: 'neha@example.com', relationship: 'child' });
    expect(dupInvite.status).toBe(409);
  });

  it('allows intended caregiver to accept/reject and blocks other users from accepting', async () => {
    const patientToken = signAccessToken(users[0]);
    const cg1Token = signAccessToken(users[2]);
    const cg2Token = signAccessToken(users[3]);

    const inviteRes = await request(app)
      .post('/api/caregivers/invite')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ email: 'neha@example.com', relationship: 'child' });

    const relId = inviteRes.body.data.relationship.id;

    // Another caregiver cannot accept
    const wrongCgAccept = await request(app)
      .patch(`/api/caregivers/invitations/${relId}/accept`)
      .set('Authorization', `Bearer ${cg2Token}`);
    expect(wrongCgAccept.status).toBe(403);

    // Patient cannot accept
    const patientAccept = await request(app)
      .patch(`/api/caregivers/invitations/${relId}/accept`)
      .set('Authorization', `Bearer ${patientToken}`);
    expect(patientAccept.status).toBe(403);

    // Intended caregiver accepts
    const acceptRes = await request(app)
      .patch(`/api/caregivers/invitations/${relId}/accept`)
      .set('Authorization', `Bearer ${cg1Token}`);
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.relationship.invitationStatus).toBe('accepted');

    // Connected patients lists Patient 1 (without PHI)
    const connected = await request(app)
      .get('/api/caregivers/connected-patients')
      .set('Authorization', `Bearer ${cg1Token}`);
    expect(connected.status).toBe(200);
    expect(connected.body.data.patients).toHaveLength(1);
    expect(connected.body.data.patients[0].patientName).toBe('Aarav');
    expect(connected.body.data.patients[0].allergies).toBeUndefined();
  });

  it('allows owning patient to update permissions & revoke access, immediately blocking caregiver', async () => {
    const patient1Token = signAccessToken(users[0]);
    const patient2Token = signAccessToken(users[1]);
    const cg1Token = signAccessToken(users[2]);

    const inviteRes = await request(app)
      .post('/api/caregivers/invite')
      .set('Authorization', `Bearer ${patient1Token}`)
      .send({
        email: 'neha@example.com',
        relationship: 'child',
        permissions: { viewSafetyAlerts: false, viewMedicationList: true },
      });
    const relId = inviteRes.body.data.relationship.id;

    await request(app)
      .patch(`/api/caregivers/invitations/${relId}/accept`)
      .set('Authorization', `Bearer ${cg1Token}`)
      .expect(200);

    // Another patient cannot update permissions or revoke
    await request(app)
      .patch(`/api/caregivers/relationships/${relId}/permissions`)
      .set('Authorization', `Bearer ${patient2Token}`)
      .send({ viewSafetyAlerts: true })
      .expect(403);

    await request(app)
      .delete(`/api/caregivers/relationships/${relId}`)
      .set('Authorization', `Bearer ${patient2Token}`)
      .expect(403);

    // Owning patient updates permissions
    const permRes = await request(app)
      .patch(`/api/caregivers/relationships/${relId}/permissions`)
      .set('Authorization', `Bearer ${patient1Token}`)
      .send({ viewSafetyAlerts: true, viewMedicationList: false });

    expect(permRes.status).toBe(200);
    expect(permRes.body.data.relationship.permissions.viewSafetyAlerts).toBe(true);
    expect(permRes.body.data.relationship.permissions.viewMedicationList).toBe(false);

    // Owning patient revokes relationship
    const revokeRes = await request(app)
      .delete(`/api/caregivers/relationships/${relId}`)
      .set('Authorization', `Bearer ${patient1Token}`);
    expect(revokeRes.status).toBe(200);
    expect(revokeRes.body.data.relationship.invitationStatus).toBe('revoked');

    // Subsequent gated caregiver access is immediately denied
    const gatedApp = express();
    gatedApp.get(
      '/gated/:patientId',
      authenticateUser,
      requireCaregiverPermission('viewSafetyAlerts'),
      (_req, res) => res.json({ ok: true })
    );
    const deniedAfterRevoke = await request(gatedApp)
      .get(`/gated/${patient1ProfileId}`)
      .set('Authorization', `Bearer ${cg1Token}`);
    expect(deniedAfterRevoke.status).toBe(403);
  });
});
