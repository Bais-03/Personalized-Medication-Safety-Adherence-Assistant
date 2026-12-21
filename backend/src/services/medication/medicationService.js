import mongoose from 'mongoose';
import { Medication } from '../../models/Medication.js';
import { PatientMedication } from '../../models/PatientMedication.js';
import { getCatalogEntry } from '../../data/catalogData.js';
import { logAuditEvent } from '../auditService.js';

const createError = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const formatMedication = (doc) => {
  const obj = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  const medRef = obj.medicationId && typeof obj.medicationId === 'object' ? obj.medicationId : null;
  const medId = medRef?.canonicalId || obj.medId || '';

  return {
    id: String(obj._id),
    _id: obj._id,
    patientId: String(obj.patientId),
    medicationId: medRef ? String(medRef._id) : String(obj.medicationId),
    medId,
    name: medRef?.genericName || medId,
    dose: obj.prescribedDosage,
    frequency: obj.frequency,
    time: Array.isArray(obj.timings) && obj.timings.length > 0 ? obj.timings[0] : '08:00',
    timings: obj.timings || [],
    days: obj.days || [],
    foodNote: obj.foodInstructions || '',
    paused: obj.active === false,
    active: obj.active !== false,
    stockDaysLeft: obj.stockDaysLeft ?? 30,
    refillReminded: Boolean(obj.refillReminded),
    startDate: obj.startDate,
    endDate: obj.endDate,
    createdAt: obj.createdAt,
  };
};

export const resolveCatalogMedication = async (canonicalId) => {
  const normalized = String(canonicalId || '').trim().toLowerCase();
  let med = await Medication.findOne({ canonicalId: normalized });
  if (med) return med;

  const entry = getCatalogEntry(normalized);
  if (!entry) {
    throw createError(`Unknown medication identifier: ${canonicalId}`, 400);
  }

  med = await Medication.create({
    canonicalId: entry.canonicalId,
    genericName: entry.genericName,
    brandName: entry.brandName,
    activeIngredients: entry.activeIngredients,
    therapeuticClasses: entry.therapeuticClasses,
    availableStrengths: entry.availableStrengths,
    strength: entry.availableStrengths[0] || '',
    sourceMetadata: { source: 'catalog', datasetVersion: '1.0.0' },
    reviewStatus: 'approved',
  });
  return med;
};

export const listPatientMedications = async (patientId) => {
  const docs = await PatientMedication.find({ patientId })
    .populate('medicationId')
    .sort({ createdAt: 1 });
  return docs.map(formatMedication);
};

export const addPatientMedication = async (patientId, actorId, payload) => {
  const catalogMed = await resolveCatalogMedication(payload.medId);
  const timings = payload.timings?.length ? payload.timings : [payload.time];

  const created = await PatientMedication.create({
    patientId,
    medicationId: catalogMed._id,
    prescribedDosage: payload.dose,
    frequency: payload.frequency || 'Once daily',
    timings,
    days: payload.days,
    foodInstructions: payload.foodNote || '',
    active: !payload.paused,
    stockDaysLeft: payload.stockDaysLeft ?? 30,
    refillReminded: false,
  });

  const populated = await PatientMedication.findById(created._id).populate('medicationId');

  await logAuditEvent({
    actorId,
    action: 'PATIENT_MEDICATION_ADDED',
    resourceType: 'PatientMedication',
    resourceId: created._id,
    metadata: { medId: catalogMed.canonicalId },
  });

  return formatMedication(populated || created);
};

export const updatePatientMedication = async (patientId, actorId, medicationRecordId, updates) => {
  if (!mongoose.Types.ObjectId.isValid(medicationRecordId)) {
    throw createError('Invalid medication record id', 400);
  }

  const doc = await PatientMedication.findOne({ _id: medicationRecordId, patientId });
  if (!doc) {
    throw createError('Medication record not found', 404);
  }

  if (updates.medId) {
    const catalogMed = await resolveCatalogMedication(updates.medId);
    doc.medicationId = catalogMed._id;
  }
  if (updates.dose !== undefined) doc.prescribedDosage = updates.dose;
  if (updates.timings?.length) {
    doc.timings = updates.timings;
  } else if (updates.time !== undefined) {
    doc.timings = [updates.time];
  }
  if (updates.days !== undefined) doc.days = updates.days;
  if (updates.foodNote !== undefined) doc.foodInstructions = updates.foodNote;
  if (updates.frequency !== undefined) doc.frequency = updates.frequency;
  if (updates.stockDaysLeft !== undefined) doc.stockDaysLeft = updates.stockDaysLeft;
  if (updates.refillReminded !== undefined) doc.refillReminded = updates.refillReminded;
  if (updates.paused !== undefined) doc.active = !updates.paused;

  await doc.save();
  const populated = await PatientMedication.findById(doc._id).populate('medicationId');

  await logAuditEvent({
    actorId,
    action: 'PATIENT_MEDICATION_UPDATED',
    resourceType: 'PatientMedication',
    resourceId: doc._id,
  });

  return formatMedication(populated || doc);
};

export const togglePausePatientMedication = async (patientId, actorId, medicationRecordId) => {
  if (!mongoose.Types.ObjectId.isValid(medicationRecordId)) {
    throw createError('Invalid medication record id', 400);
  }

  const doc = await PatientMedication.findOne({ _id: medicationRecordId, patientId });
  if (!doc) {
    throw createError('Medication record not found', 404);
  }

  doc.active = !doc.active;
  await doc.save();
  const populated = await PatientMedication.findById(doc._id).populate('medicationId');

  await logAuditEvent({
    actorId,
    action: doc.active ? 'PATIENT_MEDICATION_RESUMED' : 'PATIENT_MEDICATION_PAUSED',
    resourceType: 'PatientMedication',
    resourceId: doc._id,
  });

  return formatMedication(populated || doc);
};

export const deletePatientMedication = async (patientId, actorId, medicationRecordId) => {
  if (!mongoose.Types.ObjectId.isValid(medicationRecordId)) {
    throw createError('Invalid medication record id', 400);
  }

  const doc = await PatientMedication.findOneAndDelete({ _id: medicationRecordId, patientId });
  if (!doc) {
    throw createError('Medication record not found', 404);
  }

  await logAuditEvent({
    actorId,
    action: 'PATIENT_MEDICATION_DELETED',
    resourceType: 'PatientMedication',
    resourceId: doc._id,
  });

  return { id: String(doc._id) };
};
