import mongoose from 'mongoose';
import { PatientProfile } from '../models/PatientProfile.js';
import { logAuditEvent } from './auditService.js';

const createError = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

/**
 * Extracts normalized allergy & active condition identifiers for the safety engine.
 * Excludes refuted allergies and resolved conditions.
 */
export const buildSafetyProfileContext = (profile) => {
  const allergyIds = [
    ...new Set(
      (profile.allergies || [])
        .filter((a) => a.verificationStatus !== 'refuted')
        .map((a) => String(a.substanceId || '').trim().toLowerCase())
        .filter(Boolean)
    ),
  ];

  const conditionIds = [
    ...new Set(
      (profile.medicalConditions || [])
        .filter((c) => c.status !== 'resolved')
        .map((c) => String(c.conditionId || c.name || '').trim().toLowerCase())
        .filter(Boolean)
    ),
  ];

  return { allergyIds, conditionIds };
};

const formatProfileResponse = (profile) => {
  const obj = typeof profile.toJSON === 'function' ? profile.toJSON() : { ...profile };
  return {
    ...obj,
    safetyContext: buildSafetyProfileContext(obj),
  };
};

export const getMyProfile = async (userId) => {
  const profile = await PatientProfile.findOne({ userId });
  if (!profile) {
    throw createError('Patient profile not found', 404);
  }
  return formatProfileResponse(profile);
};

export const upsertMyProfile = async (userId, updates) => {
  let profile = await PatientProfile.findOne({ userId });
  const isNew = !profile;

  if (!profile) {
    profile = await PatientProfile.create({
      userId,
      ...updates,
    });
  } else {
    Object.assign(profile, updates);
    await profile.save();
  }

  await logAuditEvent({
    actorId: userId,
    action: isNew ? 'PATIENT_PROFILE_CREATED' : 'PATIENT_PROFILE_UPDATED',
    resourceType: 'PatientProfile',
    resourceId: profile._id,
  });

  return formatProfileResponse(profile);
};

export const getProfileById = async (profile) => formatProfileResponse(profile);

export const updateProfileById = async (profile, actorId, updates) => {
  Object.assign(profile, updates);
  await profile.save();

  await logAuditEvent({
    actorId,
    action: 'PATIENT_PROFILE_UPDATED',
    resourceType: 'PatientProfile',
    resourceId: profile._id,
  });

  return formatProfileResponse(profile);
};

export const addCondition = async (profile, actorId, conditionData) => {
  const normalizedId = conditionData.conditionId
    ? conditionData.conditionId.trim().toLowerCase()
    : null;
  const normalizedName = conditionData.name.trim().toLowerCase();

  const duplicate = (profile.medicalConditions || []).some((c) => {
    if (normalizedId && c.conditionId && c.conditionId === normalizedId) return true;
    return String(c.name || '').trim().toLowerCase() === normalizedName;
  });

  if (duplicate) {
    throw createError('This medical condition is already recorded on the profile', 409);
  }

  profile.medicalConditions.push({
    conditionId: normalizedId,
    name: conditionData.name.trim(),
    diagnosedDate: conditionData.diagnosedDate ? new Date(conditionData.diagnosedDate) : null,
    status: conditionData.status || 'active',
    notes: conditionData.notes || '',
  });

  await profile.save();

  await logAuditEvent({
    actorId,
    action: 'PATIENT_CONDITION_ADDED',
    resourceType: 'PatientProfile',
    resourceId: profile._id,
    metadata: { conditionId: normalizedId || normalizedName },
  });

  return formatProfileResponse(profile);
};

export const removeCondition = async (profile, actorId, conditionSubdocId) => {
  if (!mongoose.Types.ObjectId.isValid(conditionSubdocId)) {
    throw createError('Invalid conditionId', 400);
  }

  const index = (profile.medicalConditions || []).findIndex(
    (c) => String(c._id) === String(conditionSubdocId)
  );

  if (index === -1) {
    throw createError('Medical condition not found', 404);
  }

  profile.medicalConditions.splice(index, 1);
  await profile.save();

  await logAuditEvent({
    actorId,
    action: 'PATIENT_CONDITION_REMOVED',
    resourceType: 'PatientProfile',
    resourceId: profile._id,
    metadata: { conditionSubdocId },
  });

  return formatProfileResponse(profile);
};

export const addAllergy = async (profile, actorId, allergyData) => {
  const substanceId = allergyData.substanceId.trim().toLowerCase();

  const duplicate = (profile.allergies || []).some(
    (a) => a.substanceId === substanceId
  );

  if (duplicate) {
    throw createError('This allergy substance is already recorded on the profile', 409);
  }

  profile.allergies.push({
    substanceId,
    substanceName: allergyData.substanceName || '',
    category: allergyData.category || 'medication',
    reactionDescription: allergyData.reactionDescription || '',
    severity: allergyData.severity || 'unknown',
    recordedAt: allergyData.recordedAt ? new Date(allergyData.recordedAt) : new Date(),
    verificationStatus: allergyData.verificationStatus || 'patient_reported',
    source: allergyData.source || 'patient',
  });

  await profile.save();

  await logAuditEvent({
    actorId,
    action: 'PATIENT_ALLERGY_ADDED',
    resourceType: 'PatientProfile',
    resourceId: profile._id,
    metadata: { substanceId },
  });

  return formatProfileResponse(profile);
};

export const updateAllergy = async (profile, actorId, allergySubdocId, updates) => {
  if (!mongoose.Types.ObjectId.isValid(allergySubdocId)) {
    throw createError('Invalid allergyId', 400);
  }

  const allergy = (profile.allergies || []).find(
    (a) => String(a._id) === String(allergySubdocId)
  );

  if (!allergy) {
    throw createError('Allergy record not found', 404);
  }

  Object.assign(allergy, updates);
  await profile.save();

  await logAuditEvent({
    actorId,
    action: 'PATIENT_ALLERGY_UPDATED',
    resourceType: 'PatientProfile',
    resourceId: profile._id,
    metadata: { allergySubdocId },
  });

  return formatProfileResponse(profile);
};

export const removeAllergy = async (profile, actorId, allergySubdocId) => {
  if (!mongoose.Types.ObjectId.isValid(allergySubdocId)) {
    throw createError('Invalid allergyId', 400);
  }

  const index = (profile.allergies || []).findIndex(
    (a) => String(a._id) === String(allergySubdocId)
  );

  if (index === -1) {
    throw createError('Allergy record not found', 404);
  }

  profile.allergies.splice(index, 1);
  await profile.save();

  await logAuditEvent({
    actorId,
    action: 'PATIENT_ALLERGY_REMOVED',
    resourceType: 'PatientProfile',
    resourceId: profile._id,
    metadata: { allergySubdocId },
  });

  return formatProfileResponse(profile);
};
