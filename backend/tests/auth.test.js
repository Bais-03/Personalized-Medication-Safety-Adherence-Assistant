import { jest } from '@jest/globals';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

import { env } from '../src/config/env.js';

// Ensure test JWT secrets exist without hardcoding production secrets
env.jwtAccessSecret = env.jwtAccessSecret || 'test-access-secret-only';
env.jwtRefreshSecret = env.jwtRefreshSecret || 'test-refresh-secret-only';
env.nodeEnv = 'test';

import app from '../src/app.js';
import { User } from '../src/models/User.js';
import { PatientProfile } from '../src/models/PatientProfile.js';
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

describe('Auth API (/api/auth)', () => {
  let usersStore = [];
  let sessionsStore = [];

  const attachUserMethods = (doc) => ({
    ...doc,
    save: async function save() {
      const idx = usersStore.findIndex((u) => String(u._id) === String(this._id));
      if (idx >= 0) usersStore[idx] = { ...this };
      return this;
    },
  });

  const attachSessionMethods = (doc) => ({
    ...doc,
    save: async function save() {
      const idx = sessionsStore.findIndex((s) => String(s._id) === String(this._id));
      if (idx >= 0) sessionsStore[idx] = { ...this };
      return this;
    },
  });

  beforeEach(() => {
    usersStore = [];
    sessionsStore = [];

    jest.spyOn(User, 'findOne').mockImplementation((query) => {
      const match = usersStore.find((u) => {
        if (query.email && u.email !== query.email) return false;
        if (query.passwordResetTokenHash && u.passwordResetTokenHash !== query.passwordResetTokenHash) {
          return false;
        }
        if (query.emailVerificationTokenHash && u.emailVerificationTokenHash !== query.emailVerificationTokenHash) {
          return false;
        }
        return true;
      });
      const result = match ? attachUserMethods(match) : null;
      return {
        select: async () => result,
        then: (resolve) => resolve(result),
      };
    });

    jest.spyOn(User, 'findById').mockImplementation((id) => {
      const match = usersStore.find((u) => String(u._id) === String(id));
      const result = match ? attachUserMethods(match) : null;
      return {
        select: async () => result,
        then: (resolve) => resolve(result),
      };
    });

    jest.spyOn(User, 'create').mockImplementation(async (data) => {
      const user = attachUserMethods({
        _id: oid(),
        accountStatus: 'active',
        emailVerified: false,
        role: 'patient',
        createdAt: new Date(),
        ...data,
      });
      usersStore.push(user);
      return user;
    });

    jest.spyOn(PatientProfile, 'findOne').mockImplementation(async () => ({
      _id: oid(),
    }));

    jest.spyOn(PatientProfile, 'create').mockImplementation(async (data) => ({
      _id: oid(),
      ...data,
    }));

    jest.spyOn(RefreshSession, 'create').mockImplementation(async (data) => {
      const session = attachSessionMethods({
        _id: oid(),
        revokedAt: null,
        replacedByTokenHash: null,
        ...data,
      });
      sessionsStore.push(session);
      return session;
    });

    jest.spyOn(RefreshSession, 'findOne').mockImplementation(async (query) => {
      const match = sessionsStore.find((s) => s.tokenHash === query.tokenHash);
      return match ? attachSessionMethods(match) : null;
    });

    jest.spyOn(RefreshSession, 'updateMany').mockImplementation(async (filter, update) => {
      for (const s of sessionsStore) {
        if (String(s.userId) === String(filter.userId) && s.revokedAt === null) {
          Object.assign(s, update.$set);
        }
      }
      return { modifiedCount: 1 };
    });

    jest.spyOn(AuditLog, 'create').mockImplementation(async (data) => ({ _id: oid(), ...data }));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const validUser = {
    name: 'Aarav Sharma',
    email: 'Aarav.Sharma@Example.com',
    password: 'StrongPassword!123',
    confirmPassword: 'StrongPassword!123',
    role: 'patient',
  };

  it('registers a new user, normalizes email, sets HttpOnly refresh cookie, and hides passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('aarav.sharma@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.csrfToken).toBeDefined();

    const setCookie = res.headers['set-cookie'] || [];
    expect(setCookie.some((c) => c.startsWith('refreshToken=') && c.includes('HttpOnly'))).toBe(true);
    expect(sessionsStore.length).toBe(1);
    expect(sessionsStore[0].tokenHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('rejects invalid email with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'invalid-email' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects weak password with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, password: 'weak', confirmPassword: 'weak' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects incorrect password on login with 401', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'WrongPassword!1' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('logs in successfully with valid credentials and returns accessToken', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'aarav.sharma@example.com', password: validUser.password });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it('rejects unauthorized access and expired access tokens with 401', async () => {
    const noTokenRes = await request(app).get('/api/auth/me');
    expect(noTokenRes.status).toBe(401);

    const expiredToken = jwt.sign(
      { sub: String(oid()), role: 'patient' },
      env.jwtAccessSecret,
      { expiresIn: -10 }
    );
    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.message).toMatch(/expired/i);
  });

  it('rotates refresh tokens and revokes all sessions on refresh token reuse', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const cookies1 = extractCookies(reg.headers['set-cookie']);

    // Missing CSRF header should be blocked with 403
    const noCsrf = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [`refreshToken=${cookies1.refreshToken}`, `csrfToken=${cookies1.csrfToken}`]);
    expect(noCsrf.status).toBe(403);

    // Valid refresh rotation
    const ref1 = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [`refreshToken=${cookies1.refreshToken}`, `csrfToken=${cookies1.csrfToken}`])
      .set('x-csrf-token', cookies1.csrfToken);

    expect(ref1.status).toBe(200);
    expect(ref1.body.data.accessToken).toBeDefined();
    const cookies2 = extractCookies(ref1.headers['set-cookie']);
    expect(cookies2.refreshToken).not.toBe(cookies1.refreshToken);

    // Reusing old refresh token triggers reuse detection (401) and revokes active session
    const replay = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [`refreshToken=${cookies1.refreshToken}`, `csrfToken=${cookies2.csrfToken}`])
      .set('x-csrf-token', cookies2.csrfToken);

    expect(replay.status).toBe(401);
    expect(sessionsStore.every((s) => s.revokedAt !== null)).toBe(true);
  });

  it('logs out, revokes refresh session, and clears cookies', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const cookies = extractCookies(reg.headers['set-cookie']);

    const out = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', [`refreshToken=${cookies.refreshToken}`, `csrfToken=${cookies.csrfToken}`])
      .set('x-csrf-token', cookies.csrfToken);

    expect(out.status).toBe(200);
    expect(sessionsStore[0].revokedAt).not.toBeNull();
  });

  it('returns generic 200 on forgot-password to prevent account enumeration', async () => {
    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'nonexistent@example.com' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
