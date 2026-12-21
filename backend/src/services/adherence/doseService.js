import mongoose from 'mongoose';
import { DoseLog } from '../../models/DoseLog.js';
import { PatientMedication } from '../../models/PatientMedication.js';
import { Notification } from '../../models/Notification.js';

const createError = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const todayString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatHHmm = (dateObj) => {
  if (!dateObj) return null;
  const d = new Date(dateObj);
  if (Number.isNaN(d.getTime())) return null;
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const weekdayFromDate = (dateStr) =>
  new Date(`${dateStr}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' });

const formatDoseLog = (doc) => {
  const obj = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  return {
    id: String(obj._id),
    _id: obj._id,
    patientId: String(obj.patientId),
    medicineId: String(obj.patientMedicationId),
    patientMedicationId: String(obj.patientMedicationId),
    date: obj.scheduledDate,
    scheduledDate: obj.scheduledDate,
    scheduledTime: obj.scheduledTime,
    status: obj.status,
    confirmedAt: obj.status === 'taken' ? formatHHmm(obj.actualTakenTime) : null,
    actualTakenTime: obj.actualTakenTime,
    recordedAt: obj.recordedAt,
  };
};

export const listDoseLogs = async (patientId, { date } = {}) => {
  const filter = { patientId };
  if (date) {
    filter.scheduledDate = date;
  }
  const docs = await DoseLog.find(filter).sort({ scheduledDate: -1, scheduledTime: 1 });
  return docs.map(formatDoseLog);
};

export const recordDose = async (patientId, actorId, { medicineId, date, scheduledTime, status }) => {
  if (!mongoose.Types.ObjectId.isValid(medicineId)) {
    throw createError('Invalid medicineId', 400);
  }

  const med = await PatientMedication.findOne({ _id: medicineId, patientId }).populate('medicationId');
  if (!med) {
    throw createError('Medication record not found for patient', 404);
  }

  const now = new Date();
  const actualTakenTime = status === 'taken' ? now : null;

  const doc = await DoseLog.findOneAndUpdate(
    {
      patientId,
      patientMedicationId: med._id,
      scheduledDate: date,
      scheduledTime,
    },
    {
      $set: {
        status,
        actualTakenTime,
        recordedAt: now,
      },
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  if (status === 'taken') {
    const medName = med.medicationId?.genericName || 'Medicine';
    await Notification.create({
      recipientId: actorId,
      patientId,
      type: 'dose_reminder',
      message: `${medName} confirmed as taken.`,
      deliveryStatus: 'sent',
    }).catch(() => {});
  }

  return formatDoseLog(doc);
};

export const checkMissedDoses = async (patientId, { date, currentTime } = {}) => {
  const targetDate = date || todayString();
  const now = new Date();
  const nowTime =
    currentTime ||
    `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const dayName = weekdayFromDate(targetDate);

  const activeMeds = await PatientMedication.find({
    patientId,
    active: true,
    days: dayName,
  });

  let newlyMissed = 0;

  for (const med of activeMeds) {
    const times = med.timings?.length ? med.timings : [];
    for (const scheduledTime of times) {
      if (targetDate === todayString() && nowTime <= scheduledTime) continue;

      const existing = await DoseLog.findOne({
        patientId,
        patientMedicationId: med._id,
        scheduledDate: targetDate,
        scheduledTime,
      });

      if (existing && (existing.status === 'taken' || existing.status === 'missed')) {
        continue;
      }

      await DoseLog.findOneAndUpdate(
        {
          patientId,
          patientMedicationId: med._id,
          scheduledDate: targetDate,
          scheduledTime,
        },
        {
          $set: {
            status: 'missed',
            actualTakenTime: null,
            recordedAt: new Date(),
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      newlyMissed += 1;
    }
  }

  const logs = await listDoseLogs(patientId, { date: targetDate });
  return { newlyMissed, date: targetDate, logs };
};

export const getAdherenceReport = async (patientId, rangeDays = 30) => {
  const days = [1, 7, 30, 90].includes(Number(rangeDays)) ? Number(rangeDays) : 30;
  const endDateStr = todayString();
  const endDateObj = new Date(`${endDateStr}T12:00:00`);
  const startDateObj = new Date(endDateObj);
  startDateObj.setDate(startDateObj.getDate() - days + 1);
  const startDateStr = `${startDateObj.getFullYear()}-${String(startDateObj.getMonth() + 1).padStart(2, '0')}-${String(startDateObj.getDate()).padStart(2, '0')}`;

  const [medications, logs] = await Promise.all([
    PatientMedication.find({ patientId }).populate('medicationId').sort({ createdAt: 1 }),
    DoseLog.find({
      patientId,
      scheduledDate: { $gte: startDateStr, $lte: endDateStr },
    }).sort({ scheduledDate: -1, scheduledTime: -1 }),
  ]);

  const formattedLogs = logs.map(formatDoseLog);
  const taken = formattedLogs.filter((r) => r.status === 'taken').length;
  const missed = formattedLogs.filter((r) => r.status === 'missed').length;
  const total = taken + missed;
  const adherence = total > 0 ? Math.round((taken / total) * 100) : 0;

  const medicineSummary = medications.map((med) => {
    const medRecords = formattedLogs.filter(
      (r) => r.medicineId === String(med._id)
    );
    const medTaken = medRecords.filter((r) => r.status === 'taken').length;
    const medMissed = medRecords.filter((r) => r.status === 'missed').length;
    const medTotal = medTaken + medMissed;

    return {
      id: String(med._id),
      medId: med.medicationId?.canonicalId || '',
      name: med.medicationId?.genericName || 'Medicine',
      taken: medTaken,
      missed: medMissed,
      adherence: medTotal > 0 ? Math.round((medTaken / medTotal) * 100) : null,
    };
  });

  // 7-day breakdown for dashboard chart
  const weeklyBars = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(endDateObj);
    d.setDate(d.getDate() - i);
    const dStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const dayLogs = formattedLogs.filter((r) => r.date === dStr);
    const dTaken = dayLogs.filter((r) => r.status === 'taken').length;
    const dMissed = dayLogs.filter((r) => r.status === 'missed').length;
    const dTotal = dTaken + dMissed;
    weeklyBars.push({
      date: dStr,
      label: d.toLocaleDateString('en', { weekday: 'short' }),
      pct: dTotal > 0 ? Math.round((dTaken / dTotal) * 100) : 0,
      hasRecords: dTotal > 0,
    });
  }

  return {
    range: days,
    taken,
    missed,
    total,
    adherence,
    medicineSummary,
    records: formattedLogs,
    weeklyBars,
  };
};
