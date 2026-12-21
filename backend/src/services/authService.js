import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { PatientProfile } from '../models/PatientProfile.js';
import { RefreshSession } from '../models/RefreshSession.js';
import { AuditLog } from '../models/AuditLog.js';
import { env } from '../config/env.js';
import {
  generateOpaqueToken,
  hashToken,
  parseDurationMs,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokenUtils.js';
import {
  sendPasswordResetEmail,
  sendVerificationEmail,
} from './notifications/emailService.js';

const BCRYPT_ROUNDS = env.nodeEnv === 'test' ? 4 : 12;
const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;

const createError = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const recordAudit = async ({ actorId, action, resourceType, resourceId, metadata }) => {
  try {
    await AuditLog.create({ actorId, action, resourceType, resourceId, metadata });
  } catch {
    // Audit logging must not break primary auth flow
  }
};

const sanitizeUser = (user) => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: user.role,
  accountStatus: user.accountStatus,
  emailVerified: user.emailVerified,
  createdAt: user.createdAt,
});

const issueSessionTokens = async (user, { ip = '', userAgent = '' } = {}) => {
  const jti = generateOpaqueToken(24);
  const refreshToken = signRefreshToken(user, jti);
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + parseDurationMs(env.jwtRefreshExpiresIn));

  await RefreshSession.create({
    userId: user._id,
    tokenHash,
    expiresAt,
    createdByIp: ip,
    userAgent,
  });

  const accessToken = signAccessToken(user);
  return { accessToken, refreshToken };
};

export const registerUser = async ({ name, email, password, role }, context = {}) => {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw createError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const rawVerifyToken = generateOpaqueToken(32);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: role || 'patient',
    emailVerified: false,
    emailVerificationTokenHash: hashToken(rawVerifyToken),
    emailVerificationExpiresAt: new Date(Date.now() + EMAIL_VERIFY_TTL_MS),
  });

  if (user.role === 'patient') {
    await PatientProfile.create({ userId: user._id });
  }

  const { accessToken, refreshToken } = await issueSessionTokens(user, context);

  await sendVerificationEmail({
    email: user.email,
    name: user.name,
    token: rawVerifyToken,
  });

  await recordAudit({
    actorId: user._id,
    action: 'USER_REGISTERED',
    resourceType: 'User',
    resourceId: user._id,
    metadata: { role: user.role },
  });

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
  };
};

export const loginUser = async ({ email, password }, context = {}) => {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user) {
    throw createError('Invalid email or password', 401);
  }

  if (user.accountStatus !== 'active') {
    throw createError('Account is not active', 403);
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw createError('Invalid email or password', 401);
  }

  if (user.role === 'patient') {
    const existingProfile = await PatientProfile.findOne({ userId: user._id });
    if (!existingProfile) {
      await PatientProfile.create({ userId: user._id });
    }
  }

  const { accessToken, refreshToken } = await issueSessionTokens(user, context);

  await recordAudit({
    actorId: user._id,
    action: 'USER_LOGIN',
    resourceType: 'User',
    resourceId: user._id,
  });

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
  };
};

export const refreshUserSession = async (rawRefreshToken, context = {}) => {
  if (!rawRefreshToken) {
    throw createError('Refresh token missing', 401);
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw createError('Invalid or expired refresh token', 401);
  }

  const tokenHash = hashToken(rawRefreshToken);
  const existingSession = await RefreshSession.findOne({ tokenHash });

  if (!existingSession) {
    throw createError('Refresh session not found', 401);
  }

  // Reuse detection: if a rotated/revoked token is replayed, revoke all user sessions
  if (existingSession.revokedAt) {
    await RefreshSession.updateMany(
      { userId: existingSession.userId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    throw createError('Refresh token reuse detected. All sessions revoked.', 401);
  }

  if (existingSession.expiresAt <= new Date()) {
    throw createError('Refresh token expired', 401);
  }

  const user = await User.findById(decoded.sub);
  if (!user || user.accountStatus !== 'active') {
    throw createError('User account unavailable', 401);
  }

  const jti = generateOpaqueToken(24);
  const newRefreshToken = signRefreshToken(user, jti);
  const newTokenHash = hashToken(newRefreshToken);

  existingSession.revokedAt = new Date();
  existingSession.replacedByTokenHash = newTokenHash;
  await existingSession.save();

  await RefreshSession.create({
    userId: user._id,
    tokenHash: newTokenHash,
    expiresAt: new Date(Date.now() + parseDurationMs(env.jwtRefreshExpiresIn)),
    createdByIp: context.ip || '',
    userAgent: context.userAgent || '',
  });

  const accessToken = signAccessToken(user);

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken: newRefreshToken,
  };
};

export const logoutUser = async (rawRefreshToken) => {
  if (!rawRefreshToken) return;

  const tokenHash = hashToken(rawRefreshToken);
  const session = await RefreshSession.findOne({ tokenHash });
  if (session && !session.revokedAt) {
    session.revokedAt = new Date();
    await session.save();

    await recordAudit({
      actorId: session.userId,
      action: 'USER_LOGOUT',
      resourceType: 'RefreshSession',
      resourceId: session._id,
    });
  }
};

export const getCurrentUser = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw createError('User not found', 404);
  }
  return sanitizeUser(user);
};

export const changeUserPassword = async ({ userId, currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw createError('User not found', 404);
  }

  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    throw createError('Current password is incorrect', 401);
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.passwordChangedAt = new Date();
  await user.save();

  await RefreshSession.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  await recordAudit({
    actorId: user._id,
    action: 'PASSWORD_CHANGED',
    resourceType: 'User',
    resourceId: user._id,
  });
};

export const requestPasswordReset = async ({ email }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user || user.accountStatus !== 'active') {
    return;
  }

  const rawResetToken = generateOpaqueToken(32);
  user.passwordResetTokenHash = hashToken(rawResetToken);
  user.passwordResetExpiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
  await user.save();

  await sendPasswordResetEmail({
    email: user.email,
    name: user.name,
    token: rawResetToken,
  });

  await recordAudit({
    actorId: user._id,
    action: 'PASSWORD_RESET_REQUESTED',
    resourceType: 'User',
    resourceId: user._id,
  });
};

export const resetUserPassword = async ({ token, password }) => {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpiresAt');

  if (!user) {
    throw createError('Invalid or expired password reset token', 400);
  }

  user.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  user.passwordChangedAt = new Date();
  await user.save();

  await RefreshSession.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  await recordAudit({
    actorId: user._id,
    action: 'PASSWORD_RESET_COMPLETED',
    resourceType: 'User',
    resourceId: user._id,
  });
};

export const verifyUserEmail = async ({ token }) => {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpiresAt: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpiresAt');

  if (!user) {
    throw createError('Invalid or expired email verification token', 400);
  }

  user.emailVerified = true;
  user.emailVerificationTokenHash = null;
  user.emailVerificationExpiresAt = null;
  await user.save();

  await recordAudit({
    actorId: user._id,
    action: 'EMAIL_VERIFIED',
    resourceType: 'User',
    resourceId: user._id,
  });

  return sanitizeUser(user);
};
