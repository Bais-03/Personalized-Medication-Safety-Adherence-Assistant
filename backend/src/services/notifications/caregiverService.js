import { Caregiver } from '../../models/Caregiver.js';
import { Notification } from '../../models/Notification.js';
import { logAuditEvent } from '../auditService.js';

const formatCaregiver = (doc) => {
  if (!doc) return null;
  const obj = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  return {
    id: String(obj._id),
    _id: obj._id,
    patientId: String(obj.patientId),
    name: obj.name,
    email: obj.email,
    relation: obj.relationship,
    relationship: obj.relationship,
    enabled:
      obj.invitationStatus !== 'paused' &&
      obj.invitationStatus !== 'revoked' &&
      obj.notificationPreferences?.enabled !== false,
    notifyAfterMinutes: obj.notificationPreferences?.notifyAfterMinutes ?? 30,
    shareMedications: obj.permissions?.shareMedications ?? true,
    shareAdherence: obj.permissions?.shareAdherence ?? true,
    shareMissedDose: obj.permissions?.shareMissedDose ?? true,
    shareSafetyAlerts: obj.permissions?.shareSafetyAlerts ?? false,
    invitationStatus: obj.invitationStatus,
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
    Caregiver.findOne({ patientId }),
    Notification.find({ patientId }).sort({ createdAt: -1 }).limit(10),
  ]);

  return {
    caregiver: formatCaregiver(caregiver),
    feed: notifications.map(formatNotification),
  };
};

export const upsertCaregiver = async (patientId, actorId, payload) => {
  const relationship = (payload.relation || payload.relationship || '').trim();
  const enabled = payload.enabled !== false;

  let doc = await Caregiver.findOne({ patientId });
  if (!doc) {
    doc = await Caregiver.create({
      patientId,
      name: payload.name,
      email: payload.email,
      relationship,
      permissions: {
        shareMedications: payload.shareMedications ?? true,
        shareAdherence: payload.shareAdherence ?? true,
        shareMissedDose: payload.shareMissedDose ?? true,
        shareSafetyAlerts: payload.shareSafetyAlerts ?? false,
      },
      notificationPreferences: {
        enabled,
        notifyAfterMinutes: payload.notifyAfterMinutes ?? 30,
      },
      invitationStatus: enabled ? 'pending' : 'paused',
    });
  } else {
    doc.name = payload.name;
    doc.email = payload.email;
    doc.relationship = relationship;
    doc.permissions = {
      shareMedications: payload.shareMedications ?? true,
      shareAdherence: payload.shareAdherence ?? true,
      shareMissedDose: payload.shareMissedDose ?? true,
      shareSafetyAlerts: payload.shareSafetyAlerts ?? false,
    };
    doc.notificationPreferences = {
      ...(doc.notificationPreferences?.toObject?.() || doc.notificationPreferences || {}),
      enabled,
      notifyAfterMinutes: payload.notifyAfterMinutes ?? 30,
    };
    doc.invitationStatus = enabled ? (doc.invitationStatus === 'accepted' ? 'accepted' : 'pending') : 'paused';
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
  const doc = await Caregiver.findOne({ patientId });
  if (!doc) {
    const err = new Error('Caregiver not found');
    err.statusCode = 404;
    throw err;
  }

  const currentlyEnabled =
    doc.invitationStatus !== 'paused' &&
    doc.notificationPreferences?.enabled !== false;
  const nextEnabled = !currentlyEnabled;

  doc.notificationPreferences.enabled = nextEnabled;
  doc.invitationStatus = nextEnabled ? 'pending' : 'paused';
  await doc.save();

  await logAuditEvent({
    actorId,
    action: nextEnabled ? 'CAREGIVER_ENABLED' : 'CAREGIVER_PAUSED',
    resourceType: 'Caregiver',
    resourceId: doc._id,
  });

  return formatCaregiver(doc);
};

export const removeCaregiver = async (patientId, actorId) => {
  const doc = await Caregiver.findOneAndDelete({ patientId });
  if (!doc) {
    const err = new Error('Caregiver not found');
    err.statusCode = 404;
    throw err;
  }

  await logAuditEvent({
    actorId,
    action: 'CAREGIVER_REMOVED',
    resourceType: 'Caregiver',
    resourceId: doc._id,
  });

  return { removed: true };
};

export const recordMissedDoseCheckIn = async (patientId, actorId, { medicineName, graceMinutes }) => {
  const caregiver = await Caregiver.findOne({ patientId });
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
