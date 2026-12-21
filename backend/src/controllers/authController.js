import * as authService from '../services/authService.js';
import {
  REFRESH_COOKIE_NAME,
  getRefreshCookieOptions,
} from '../utils/tokenUtils.js';
import { CSRF_COOKIE_NAME, setCsrfCookie } from '../middleware/csrfMiddleware.js';

const getRequestContext = (req) => ({
  ip: req.ip || '',
  userAgent: req.get('user-agent') || '',
});

const clearAuthCookies = (res) => {
  const refreshOpts = getRefreshCookieOptions();
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: refreshOpts.httpOnly,
    secure: refreshOpts.secure,
    sameSite: refreshOpts.sameSite,
    path: refreshOpts.path,
  });
  res.clearCookie(CSRF_COOKIE_NAME, { path: '/' });
};

export const register = async (req, res, next) => {
  try {
    const result = await authService.registerUser(req.body, getRequestContext(req));
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
    const csrfToken = setCsrfCookie(res);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully. Please verify your email.',
      data: {
        user: result.user,
        accessToken: result.accessToken,
        csrfToken,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const result = await authService.loginUser(req.body, getRequestContext(req));
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
    const csrfToken = setCsrfCookie(res);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      data: {
        user: result.user,
        accessToken: result.accessToken,
        csrfToken,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
    await authService.logoutUser(rawRefreshToken);
    clearAuthCookies(res);

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    return next(error);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
    const result = await authService.refreshUserSession(
      rawRefreshToken,
      getRequestContext(req)
    );

    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
    const csrfToken = setCsrfCookie(res);

    return res.status(200).json({
      success: true,
      message: 'Token refreshed',
      data: {
        user: result.user,
        accessToken: result.accessToken,
        csrfToken,
      },
    });
  } catch (error) {
    clearAuthCookies(res);
    return next(error);
  }
};

export const me = async (req, res, next) => {
  try {
    const user = await authService.getCurrentUser(req.user._id);
    return res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    await authService.changeUserPassword({
      userId: req.user._id,
      currentPassword: req.body.currentPassword,
      newPassword: req.body.newPassword,
    });
    clearAuthCookies(res);

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully. Please log in again.',
    });
  } catch (error) {
    return next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    await authService.requestPasswordReset({ email: req.body.email });
    return res.status(200).json({
      success: true,
      message: 'If an account with that email exists, a password reset link has been sent.',
    });
  } catch (error) {
    return next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    await authService.resetUserPassword({
      token: req.body.token,
      password: req.body.password,
    });
    clearAuthCookies(res);

    return res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. Please log in.',
    });
  } catch (error) {
    return next(error);
  }
};

export const verifyEmail = async (req, res, next) => {
  try {
    const user = await authService.verifyUserEmail({ token: req.body.token });
    return res.status(200).json({
      success: true,
      message: 'Email verified successfully',
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};
