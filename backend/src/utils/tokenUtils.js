import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const REFRESH_COOKIE_NAME = 'refreshToken';

export const hashToken = (rawToken) =>
  crypto.createHash('sha256').update(String(rawToken)).digest('hex');

export const generateOpaqueToken = (bytes = 32) =>
  crypto.randomBytes(bytes).toString('hex');

export const signAccessToken = (user) => {
  if (!env.jwtAccessSecret) {
    throw new Error('JWT access secret is not configured');
  }
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
    },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn }
  );
};

export const verifyAccessToken = (token) => {
  if (!env.jwtAccessSecret) {
    throw new Error('JWT access secret is not configured');
  }
  return jwt.verify(token, env.jwtAccessSecret);
};

export const signRefreshToken = (user, jti) => {
  if (!env.jwtRefreshSecret) {
    throw new Error('JWT refresh secret is not configured');
  }
  return jwt.sign(
    {
      sub: String(user._id),
      jti,
    },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn }
  );
};

export const verifyRefreshToken = (token) => {
  if (!env.jwtRefreshSecret) {
    throw new Error('JWT refresh secret is not configured');
  }
  return jwt.verify(token, env.jwtRefreshSecret);
};

export const parseDurationMs = (durationStr, fallbackMs = 7 * 24 * 60 * 60 * 1000) => {
  const match = /^(\d+)([smhd])$/.exec(String(durationStr || '').trim());
  if (!match) return fallbackMs;
  const amount = Number(match[1]);
  const unit = match[2];
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return amount * multipliers[unit];
};

export const getRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: env.nodeEnv === 'production' ? 'strict' : 'lax',
  path: '/api/auth',
  maxAge: parseDurationMs(env.jwtRefreshExpiresIn),
});
