import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';

let transporter = null;

const getTransporter = () => {
  if (!env.smtpHost) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      auth: env.smtpUser
        ? { user: env.smtpUser, pass: env.smtpPass }
        : undefined,
    });
  }
  return transporter;
};

export const sendEmail = async ({ to, subject, text, html }) => {
  const transport = getTransporter();
  if (!transport) {
    if (env.nodeEnv === 'development') {
      console.info(`[Email Dev Fallback] To: ${to} | Subject: ${subject}`);
    }
    return { delivered: false, mode: 'noop' };
  }

  const info = await transport.sendMail({
    from: env.smtpFrom,
    to,
    subject,
    text,
    html,
  });
  return { delivered: true, messageId: info.messageId };
};

export const sendVerificationEmail = async ({ email, name, token }) => {
  const verifyUrl = `${env.appUrl}/verify-email?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to: email,
    subject: 'Verify your MediSync email address',
    text: `Hello ${name},\n\nPlease verify your MediSync email using this token or link:\n${verifyUrl}\n\nThis link expires in 24 hours.`,
    html: `<p>Hello ${name},</p><p>Please verify your MediSync email by clicking <a href="${verifyUrl}">Verify Email</a>.</p><p>This link expires in 24 hours.</p>`,
  });
};

export const sendPasswordResetEmail = async ({ email, name, token }) => {
  const resetUrl = `${env.appUrl}/reset-password?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to: email,
    subject: 'MediSync Password Reset Request',
    text: `Hello ${name},\n\nA password reset was requested for your MediSync account. Use this link to reset your password:\n${resetUrl}\n\nThis link expires in 30 minutes. If you did not request this, you can safely ignore this email.`,
    html: `<p>Hello ${name},</p><p>A password reset was requested for your MediSync account. Click <a href="${resetUrl}">Reset Password</a>.</p><p>This link expires in 30 minutes.</p>`,
  });
};
