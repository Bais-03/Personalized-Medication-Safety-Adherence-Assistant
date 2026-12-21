import crypto from 'crypto';
import { env } from '../config/env.js';

export const CSRF_COOKIE_NAME = 'csrfToken';
export const CSRF_HEADER_NAME = 'x-csrf-token';

export const generateCsrfToken = () => crypto.randomBytes(32).toString('hex');

export const setCsrfCookie = (res, token = generateCsrfToken()) => {
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'strict' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return token;
};

/**
 * Protects cookie-based state-changing requests (e.g. /refresh, /logout)
 * using Double-Submit Cookie verification and Origin allowlist checks.
 */
export const verifyCsrf = (req, res, next) => {
  const origin = req.get('origin');
  if (origin) {
    const allowedOrigins = env.corsOrigin.split(',').map((o) => o.trim());
    if (!allowedOrigins.includes(origin)) {
      return res.status(403).json({
        success: false,
        message: 'CSRF check failed: untrusted origin',
      });
    }
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get(CSRF_HEADER_NAME);

  if (!cookieToken || !headerToken) {
    return res.status(403).json({
      success: false,
      message: 'CSRF token missing',
    });
  }

  const cookieBuf = Buffer.from(String(cookieToken));
  const headerBuf = Buffer.from(String(headerToken));
  if (cookieBuf.length !== headerBuf.length || !crypto.timingSafeEqual(cookieBuf, headerBuf)) {
    return res.status(403).json({
      success: false,
      message: 'Invalid CSRF token',
    });
  }

  return next();
};
