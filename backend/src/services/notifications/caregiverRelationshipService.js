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

/**
 * Formats a Caregiver relationship without exposing any patient medical data (PHI).
 */
const formatRelationship = (doc, patientUserMap = {}) => {
  const obj = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  const patientProfile =
    obj.patientId && typeof obj.patientId === 'object' ? obj.patientId : null;
  const patientId = patientProfile ? String(patientProfile._id) : String(obj.patientId);
  const patientUserId = patientProfile?.userId ? String(patientProfile.userId) : null;
  const patientUser =
    patientProfile?.userId && typeof patientProfile.userId === 'object'
      ? patientProfile.userId
      : patientUserMap[patientUserId] || null;

  return {
    id: String(obj._id),
    patientId,
    patientName: patientUser?.name || undefined,
    caregiverUserId: obj.caregiverUserId ? String(obj.caregiverUserId) : null,
    name: obj.name,
    email: obj.email,
    relationship: obj.relationship,
    invitationStatus: obj.invitationStatus,
    active: obj.active !== false,
    permissions: obj.permissions || {},
    notificationPreferences: obj.notificationPreferences || {},
    invitedAt: obj.invitedAt,
    acceptedAt: obj.acceptedAt,
    revokedAt: obj.revokedAt,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
};

export const inviteCaregiver = async ({ patientProfile, actorUser, payload }) => {
  const email = payload.email.trim().toLowerCase();

  if (email === String(actorUser.email || '').trim().toLowerCase()) {
    throw createError('You cannot invite yourself as a caregiver', 400);
  }

  const caregiverUser = await User.findOne({ email, role: 'caregiver' });
  if (!caregiverUser) {
    throw createError('No registered caregiver account found with this email', 404);
  }

  const existing = await Caregiver.findOne({
    patientId: patientProfile._id,
    email,
    invitationStatus: { $in: ['pending', 'accepted'] },
  });

  if (existing) {
    throw createError('An active or pending invitation already exists for this caregiver', 409);
  }

  const relationship = normalizeRelationship(payload.relationship);
  const perms = payload.permissions || {};

  const doc = await Caregiver.create({
    patientId: patientProfile._id,
    caregiverUserId: caregiverUser._id,
    name: payload.name || caregiverUser.name,
    email,
    relationship,
    invitationStatus: 'pending',
    active: true,
    invitedAt: new Date(),
    permissions: {
      viewMedicationList: perms.viewMedicationList ?? true,
      viewMedicationSchedule: perms.viewMedicationSchedule ?? true,
      viewDoseStatus: perms.viewDoseStatus ?? true,
      viewSafetyAlerts: perms.viewSafetyAlerts ?? false,
      viewAdherenceReports: perms.viewAdherenceReports ?? true,
      receiveUpcomingDoseNotifications: perms.receiveUpcomingDoseNotifications ?? true,
      receiveMissedDoseNotifications: perms.receiveMissedDoseNotifications ?? true,
    },
    notificationPreferences: {
      enabled: true,
      notifyAfterMinutes: payload.notifyAfterMinutes ?? 30,
    },
  });

  await Notification.create({
    recipientId: caregiverUser._id,
    patientId: patientProfile._id,
    type: 'caregiver_invite',
    message: `${actorUser.name} invited you as a caregiver (${relationship}).`,
    deliveryStatus: 'pending',
  }).catch(() => {});

  await logAuditEvent({
    actorId: actorUser._id,
    action: 'CAREGIVER_INVITED',
    resourceType: 'Caregiver',
    resourceId: doc._id,
    metadata: { patientId: patientProfile._id, caregiverUserId: caregiverUser._id },
  });

  return formatRelationship(doc);
};

export const listPatientInvitations = async (patientProfileId) => {
  const docs = await Caregiver.find({ patientId: patientProfileId }).sort({ createdAt: -1 });
  return docs.map((d) => formatRelationship(d));
};

export const listCaregiverInvitations = async (caregiverUser) => {
  const normalizedEmail = String(caregiverUser.email || '').trim().toLowerCase();
  const docs = await Caregiver.find({
    $or: [{ caregiverUserId: caregiverUser._id }, { email: normalizedEmail }],
  })
    .populate({
      path: 'patientId',
      select: 'userId',
      populate: { path: 'userId', select: 'name' },
    })
    .sort({ createdAt: -1 });

  return docs.map((d) => formatRelationship(d));
};

const findCaregiverInvitationForUser = async (relationshipId, caregiverUser) => {
  if (!mongoose.Types.ObjectId.isValid(relationshipId)) {
    throw createError('Invalid invitation ID', 400);
  }

  const doc = await Caregiver.findById(relationshipId);
  if (!doc) {
    throw createError('Invitation not found', 404);
  }

  const matchesUserId =
    doc.caregiverUserId && String(doc.caregiverUserId) === String(caregiverUser._id);
  const matchesEmail =
    doc.email &&
    String(doc.email).toLowerCase() === String(caregiverUser.email || '').toLowerCase();

  if (!matchesUserId && !matchesEmail) {
    throw createError('Access denied: this invitation belongs to another caregiver', 403);
  }

  return doc;
};

export const acceptInvitation = async (relationshipId, caregiverUser) => {
  const doc = await findCaregiverInvitationForUser(relationshipId, caregiverUser);

  if (doc.invitationStatus === 'revoked') {
    throw createError('This invitation has been revoked and cannot be accepted', 400);
  }
  if (doc.invitationStatus === 'rejected') {
    throw createError('This invitation was already rejected', 400);
  }
  if (doc.invitationStatus === 'accepted') {
    throw createError('This invitation has already been accepted', 400);
  }

  doc.caregiverUserId = caregiverUser._id;
  doc.invitationStatus = 'accepted';
  doc.active = true;
  doc.acceptedAt = new Date();
  doc.revokedAt = null;
  await doc.save();

  await logAuditEvent({
    actorId: caregiverUser._id,
    action: 'CAREGIVER_INVITATION_ACCEPTED',
    resourceType: 'Caregiver',
    resourceId: doc._id,
  });

  return formatRelationship(doc);
};

export const rejectInvitation = async (relationshipId, caregiverUser) => {
  const doc = await findCaregiverInvitationForUser(relationshipId, caregiverUser);

  if (doc.invitationStatus === 'revoked') {
    throw createError('This invitation has already been revoked', 400);
  }
  if (doc.invitationStatus === 'accepted') {
    throw createError('Accepted relationships must be disconnected rather than rejected', 400);
  }

  doc.caregiverUserId = caregiverUser._id;
  doc.invitationStatus = 'rejected';
  doc.active = false;
  await doc.save();

  await logAuditEvent({
    actorId: caregiverUser._id,
    action: 'CAREGIVER_INVITATION_REJECTED',
    resourceType: 'Caregiver',
    resourceId: doc._id,
  });

  return formatRelationship(doc);
};

export const listConnectedPatients = async (caregiverUser) => {
  const docs = await Caregiver.find({
    caregiverUserId: caregiverUser._id,
    invitationStatus: 'accepted',
    active: true,
  })
    .populate({
      path: 'patientId',
      select: 'userId',
      populate: { path: 'userId', select: 'name' },
    })
    .sort({ acceptedAt: -1 });

  return docs.map((d) => formatRelationship(d));
};

export const updateRelationshipPermissions = async ({
  relationshipId,
  patientProfile,
  actorUserId,
  payload,
}) => {
  if (!mongoose.Types.ObjectId.isValid(relationshipId)) {
    throw createError('Invalid relationship ID', 400);
  }

  const doc = await Caregiver.findById(relationshipId);
  if (!doc) {
    throw createError('Caregiver relationship not found', 404);
  }

  if (String(doc.patientId) !== String(patientProfile._id)) {
    throw createError('Access denied: you do not own this caregiver relationship', 403);
  }

  if (doc.invitationStatus === 'revoked' || doc.invitationStatus === 'rejected') {
    throw createError('Cannot update permissions for a revoked or rejected relationship', 400);
  }

  const permissionKeys = [
    'viewMedicationList',
    'viewMedicationSchedule',
    'viewDoseStatus',
    'viewSafetyAlerts',
    'viewAdherenceReports',
    'receiveUpcomingDoseNotifications',
    'receiveMissedDoseNotifications',
  ];

  const incomingPerms = payload.permissions || {};
  const nextPermissions = { ...(doc.permissions?.toObject?.() || doc.permissions || {}) };

  for (const key of permissionKeys) {
    if (incomingPerms[key] !== undefined) {
      nextPermissions[key] = incomingPerms[key];
    } else if (payload[key] !== undefined) {
      nextPermissions[key] = payload[key];
    }
  }
  doc.permissions = nextPermissions;

  if (payload.notifyAfterMinutes !== undefined) {
    doc.notificationPreferences = {
      ...(doc.notificationPreferences?.toObject?.() || doc.notificationPreferences || {}),
      notifyAfterMinutes: payload.notifyAfterMinutes,
    };
  }
  if (payload.active !== undefined) {
    doc.active = payload.active;
  }

  await doc.save();

  await logAuditEvent({
    actorId: actorUserId,
    action: 'CAREGIVER_PERMISSIONS_UPDATED',
    resourceType: 'Caregiver',
    resourceId: doc._id,
  });

  return formatRelationship(doc);
};

export const revokeOrDisconnectRelationship = async ({ relationshipId, actorUser }) => {
  if (!mongoose.Types.ObjectId.isValid(relationshipId)) {
    throw createError('Invalid relationship ID', 400);
  }

  const doc = await Caregiver.findById(relationshipId);
  if (!doc) {
    throw createError('Caregiver relationship not found', 404);
  }

  const role = String(actorUser.role || '').toLowerCase();

  if (role === 'patient') {
    const profile = await PatientProfile.findOne({ userId: actorUser._id });
    if (!profile || String(doc.patientId) !== String(profile._id)) {
      throw createError('Access denied: you do not own this caregiver relationship', 403);
    }
  } else if (role === 'caregiver') {
    const matchesCaregiver =
      doc.caregiverUserId && String(doc.caregiverUserId) === String(actorUser._id);
    if (!matchesCaregiver) {
      throw createError('Access denied: you are not connected to this relationship', 403);
    }
  } else {
    throw createError('Access denied', 403);
  }

  doc.invitationStatus = 'revoked';
  doc.active = false;
  doc.revokedAt = new Date();
  await doc.save();

  await logAuditEvent({
    actorId: actorUser._id,
    action: role === 'patient' ? 'CAREGIVER_REVOKED' : 'CAREGIVER_DISCONNECTED',
    resourceType: 'Caregiver',
    resourceId: doc._id,
  });

  return formatRelationship(doc);
};
