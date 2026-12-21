import mongoose from 'mongoose';
import { Caregiver } from '../../models/Caregiver.js';
import { PatientProfile } from '../../models/PatientProfile.js';
import { User } from '../../models/User.js';
import { Notification } from '../../models/Notification.js';
import { logAuditEvent } from '../auditService.js';
import { normalizeRelationship } from '../../validators/caregiverValidator.js';

const createError = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const formatCaregiver = (doc) => {
  if (!doc) return null;
  const obj = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  const perms = obj.permissions || {};
  return {
    id: String(obj._id),
    _id: obj._id,
    patientId: String(obj.patientId),
    caregiverUserId: obj.caregiverUserId ? String(obj.caregiverUserId) : null,
    name: obj.name,
    email: obj.email,
    relation: obj.relationship,
    relationship: obj.relationship,
    invitationStatus: obj.invitationStatus,
    active: obj.active !== false,
    enabled:
      obj.invitationStatus !== 'revoked' &&
      obj.invitationStatus !== 'rejected' &&
      obj.active !== false &&
      obj.notificationPreferences?.enabled !== false,
    notifyAfterMinutes: obj.notificationPreferences?.notifyAfterMinutes ?? 30,
    permissions: {
      viewMedicationList: perms.viewMedicationList ?? true,
      viewMedicationSchedule: perms.viewMedicationSchedule ?? true,
      viewDoseStatus: perms.viewDoseStatus ?? true,
      viewSafetyAlerts: perms.viewSafetyAlerts ?? false,
      viewAdherenceReports: perms.viewAdherenceReports ?? true,
      receiveUpcomingDoseNotifications: perms.receiveUpcomingDoseNotifications ?? true,
      receiveMissedDoseNotifications: perms.receiveMissedDoseNotifications ?? true,
    },
    shareMedications: perms.viewMedicationList ?? true,
    shareAdherence: perms.viewAdherenceReports ?? true,
    shareMissedDose: perms.receiveMissedDoseNotifications ?? true,
    shareSafetyAlerts: perms.viewSafetyAlerts ?? false,
    invitedAt: obj.invitedAt,
    acceptedAt: obj.acceptedAt,
    revokedAt: obj.revokedAt,
  };
};

const formatNotification = (doc) => {
  const obj = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  const toneMap = {
    missed_dose: 'amber',
    dose_reminder: 'green',
    safety_alert: 'amber',
    caregiver_invite: 'sky',
    refill_reminder: 'sky',
    system: 'sky',
  };
  return {
    id: String(obj._id),
    tone: toneMap[obj.type] || 'sky',
    t: obj.createdAt
      ? new Date(obj.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
      : 'Just now',
    msg: obj.message,
    type: obj.type,
    createdAt: obj.createdAt,
  };
};

export const getCaregiverState = async (patientId) => {
  const [caregiver, notifications] = await Promise.all([
    Caregiver.findOne({ patientId, invitationStatus: { $in: ['pending', 'accepted'] } }),
    Notification.find({ patientId }).sort({ createdAt: -1 }).limit(10),
  ]);

  return {
    caregiver: formatCaregiver(caregiver),
    feed: notifications.map(formatNotification),
  };
};

export const upsertCaregiver = async (patientId, actorId, payload) => {
  if (!mongoose.Types.ObjectId.isValid(patientId)) {
    throw createError('Invalid patientId reference', 400);
  }
  const patientExists = await PatientProfile.findById(patientId);
  if (!patientExists) {
    throw createError('Referenced patient profile not found', 404);
  }

  const relationship = normalizeRelationship(payload.relationship || payload.relation);
  const enabled = payload.enabled !== false;
  const normalizedEmail = payload.email.trim().toLowerCase();

  const linkedUser = await User.findOne({ email: normalizedEmail, role: 'caregiver' });

  const permissions = {
    viewMedicationList: payload.viewMedicationList ?? payload.shareMedications ?? true,
    viewMedicationSchedule: payload.viewMedicationSchedule ?? payload.shareMedications ?? true,
    viewDoseStatus: payload.viewDoseStatus ?? payload.shareAdherence ?? true,
    viewSafetyAlerts: payload.viewSafetyAlerts ?? payload.shareSafetyAlerts ?? false,
    viewAdherenceReports: payload.viewAdherenceReports ?? payload.shareAdherence ?? true,
    receiveUpcomingDoseNotifications: payload.receiveUpcomingDoseNotifications ?? true,
    receiveMissedDoseNotifications: payload.receiveMissedDoseNotifications ?? payload.shareMissedDose ?? true,
  };

  let doc = await Caregiver.findOne({
    patientId,
    invitationStatus: { $in: ['pending', 'accepted'] },
  });

  if (!doc) {
    doc = await Caregiver.create({
      patientId,
      caregiverUserId: linkedUser ? linkedUser._id : null,
      name: payload.name,
      email: normalizedEmail,
      relationship,
      permissions,
      notificationPreferences: {
        enabled,
        notifyAfterMinutes: payload.notifyAfterMinutes ?? 30,
      },
      invitationStatus: 'pending',
      active: enabled,
      invitedAt: new Date(),
    });
  } else {
    doc.name = payload.name;
    doc.email = normalizedEmail;
    doc.caregiverUserId = linkedUser ? linkedUser._id : doc.caregiverUserId;
    doc.relationship = relationship;
    doc.permissions = permissions;
    doc.notificationPreferences = {
      ...(doc.notificationPreferences?.toObject?.() || doc.notificationPreferences || {}),
      enabled,
      notifyAfterMinutes: payload.notifyAfterMinutes ?? 30,
    };
    doc.active = enabled;
    await doc.save();
  }

  await logAuditEvent({
    actorId,
    action: 'CAREGIVER_SAVED',
    resourceType: 'Caregiver',
    resourceId: doc._id,
  });

  return formatCaregiver(doc);
};

export const toggleCaregiverAccess = async (patientId, actorId) => {
  const doc = await Caregiver.findOne({
    patientId,
    invitationStatus: { $in: ['pending', 'accepted'] },
  });
  if (!doc) {
    throw createError('Caregiver not found', 404);
  }

  const nextActive = doc.active === false;
  doc.active = nextActive;
  doc.notificationPreferences.enabled = nextActive;
  await doc.save();

  await logAuditEvent({
    actorId,
    action: nextActive ? 'CAREGIVER_ENABLED' : 'CAREGIVER_PAUSED',
    resourceType: 'Caregiver',
    resourceId: doc._id,
  });

  return formatCaregiver(doc);
};

export const removeCaregiver = async (patientId, actorId) => {
  const doc = await Caregiver.findOne({
    patientId,
    invitationStatus: { $in: ['pending', 'accepted'] },
  });
  if (!doc) {
    throw createError('Caregiver not found', 404);
  }

  doc.invitationStatus = 'revoked';
  doc.active = false;
  doc.revokedAt = new Date();
  await doc.save();

  await logAuditEvent({
    actorId,
    action: 'CAREGIVER_REVOKED',
    resourceType: 'Caregiver',
    resourceId: doc._id,
  });

  return { removed: true };
};

export const recordMissedDoseCheckIn = async (patientId, actorId, { medicineName, graceMinutes }) => {
  const caregiver = await Caregiver.findOne({
    patientId,
    invitationStatus: { $in: ['pending', 'accepted'] },
  });
  const recipientLabel = caregiver?.name || 'your caregiver';
  const msg = `${medicineName} not confirmed after ${graceMinutes} min. ${recipientLabel} got a calm check-in.`;

  await Notification.create({
    recipientId: actorId,
    patientId,
    type: 'missed_dose',
    message: msg,
    deliveryStatus: 'sent',
  });

  return getCaregiverState(patientId);
};
