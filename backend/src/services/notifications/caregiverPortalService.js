import mongoose from 'mongoose';
import { Caregiver } from '../../models/Caregiver.js';
import { PatientProfile } from '../../models/PatientProfile.js';
import { SafetyAlert } from '../../models/SafetyAlert.js';
import { Notification } from '../../models/Notification.js';
import { listPatientMedications } from '../medication/medicationService.js';
import { listDoseLogs, getAdherenceReport } from '../adherence/doseService.js';

const todayString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const currentHHmm = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
};

const weekdayFromDate = (dateStr) =>
  new Date(`${dateStr}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' });

const paginate = (items, page = 1, limit = 20) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const start = (safePage - 1) * safeLimit;
  return {
    items: items.slice(start, start + safeLimit),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
};

const computeDailyDoseBuckets = (meds, logs, dateStr, nowTime) => {
  const dayName = weekdayFromDate(dateStr);
  const activeToday = meds.filter(
    (m) => !m.paused && (!m.days?.length || m.days.includes(dayName))
  );

  const taken = [];
  const missed = [];
  const pending = [];

  for (const med of activeToday) {
    const times = med.timings?.length ? med.timings : [med.time];
    for (const scheduledTime of times) {
      const log = logs.find(
        (l) =>
          l.medicineId === med.id &&
          l.date === dateStr &&
          l.scheduledTime === scheduledTime
      );

      const entry = {
        medicationId: med.id,
        medId: med.medId,
        medicationName: med.name,
        dosage: med.dose,
        scheduledDate: dateStr,
        scheduledTime,
        status: log?.status || (scheduledTime < nowTime ? 'missed' : 'pending'),
        confirmedAt: log?.confirmedAt || null,
      };

      if (entry.status === 'taken') {
        taken.push(entry);
      } else if (entry.status === 'missed') {
        missed.push(entry);
      } else {
        pending.push(entry);
      }
    }
  }

  return { taken, missed, pending };
};

export const getDashboardSummary = async (caregiverUserId) => {
  const todayStr = todayString();
  const nowTime = currentHHmm();

  const [relationships, unreadNotifications] = await Promise.all([
    Caregiver.find({
      caregiverUserId,
      invitationStatus: 'accepted',
      active: true,
    }).populate({
      path: 'patientId',
      select: 'userId',
      populate: { path: 'userId', select: 'name' },
    }),
    Notification.countDocuments({
      recipientId: caregiverUserId,
      deliveryStatus: { $ne: 'read' },
    }),
  ]);

  let upcomingDoses = 0;
  let missedDoses = 0;
  let takenDoses = 0;
  const patients = [];

  for (const rel of relationships) {
    const pProfile = rel.patientId;
    const patientId = pProfile?._id ? String(pProfile._id) : String(rel.patientId);
    const patientName = pProfile?.userId?.name || 'Patient';
    const perms = rel.permissions || {};

    let patientTaken = null;
    let patientMissed = null;
    let patientUpcoming = null;

    if (perms.viewDoseStatus || perms.viewMedicationSchedule || perms.receiveMissedDoseNotifications) {
      const [meds, logs] = await Promise.all([
        listPatientMedications(patientId),
        listDoseLogs(patientId, { date: todayStr }),
      ]);
      const buckets = computeDailyDoseBuckets(meds, logs, todayStr, nowTime);

      if (perms.viewDoseStatus) {
        patientTaken = buckets.taken.length;
        takenDoses += patientTaken;
      }
      if (perms.viewDoseStatus || perms.receiveMissedDoseNotifications) {
        patientMissed = buckets.missed.length;
        missedDoses += patientMissed;
      }
      if (perms.viewDoseStatus || perms.viewMedicationSchedule) {
        patientUpcoming = buckets.pending.length;
        upcomingDoses += patientUpcoming;
      }
    }

    patients.push({
      relationshipId: String(rel._id),
      patientId,
      patientName,
      relationship: rel.relationship,
      permissions: perms,
      todaySummary: {
        taken: patientTaken,
        missed: patientMissed,
        upcoming: patientUpcoming,
      },
    });
  }

  return {
    connectedPatients: relationships.length,
    upcomingDoses,
    missedDoses,
    takenDoses,
    unreadNotifications,
    patients,
  };
};

export const getConnectedPatientOverview = async (caregiverAccess) => {
  const patientId = caregiverAccess.patientId;
  const perms = caregiverAccess.permissions || {};

  const profile = await PatientProfile.findById(patientId)
    .select('userId timezone')
    .populate({ path: 'userId', select: 'name' });

  const patientName = profile?.userId?.name || 'Patient';

  let medicationCount = null;
  let nextScheduledDose = null;
  let adherenceSummary = null;

  if (perms.viewMedicationList || perms.viewMedicationSchedule) {
    const meds = await listPatientMedications(patientId);
    medicationCount = meds.filter((m) => !m.paused).length;

    if (perms.viewMedicationSchedule && perms.viewDoseStatus) {
      const todayStr = todayString();
      const nowTime = currentHHmm();
      const logs = await listDoseLogs(patientId, { date: todayStr });
      const buckets = computeDailyDoseBuckets(meds, logs, todayStr, nowTime);
      const sortedPending = [...buckets.pending].sort((a, b) =>
        a.scheduledTime.localeCompare(b.scheduledTime)
      );
      nextScheduledDose = sortedPending[0] || null;
    }
  }

  if (perms.viewAdherenceReports) {
    const report = await getAdherenceReport(patientId, 7);
    adherenceSummary = {
      rangeDays: 7,
      adherence: report.total > 0 ? report.adherence : null,
      taken: report.taken,
      missed: report.missed,
      total: report.total,
      unavailable: report.total === 0,
    };
  }

  return {
    patientId: String(patientId),
    patientName,
    relationship: caregiverAccess.relationship,
    timezone: profile?.timezone || 'UTC',
    permissions: perms,
    medicationCount,
    nextScheduledDose,
    adherenceSummary,
  };
};

export const getPatientMedicationsForCaregiver = async (patientId, { page, limit } = {}) => {
  const meds = await listPatientMedications(patientId);
  const formatted = meds.map((m) => ({
    id: m.id,
    medId: m.medId,
    name: m.name,
    dosage: m.dose,
    scheduledTime: m.time,
    timings: m.timings,
    days: m.days,
    frequency: m.frequency,
    startDate: m.startDate,
    endDate: m.endDate,
    status: m.paused ? 'paused' : 'active',
  }));

  const paged = paginate(formatted, page, limit);
  return {
    medications: paged.items,
    pagination: paged.pagination,
  };
};

export const getPatientDosesForCaregiver = async (patientId, { date, page, limit } = {}) => {
  const targetDate = date || todayString();
  const nowTime = currentHHmm();

  const [meds, allLogs] = await Promise.all([
    listPatientMedications(patientId),
    listDoseLogs(patientId),
  ]);

  const dateLogs = allLogs.filter((l) => l.date === targetDate);
  const buckets = computeDailyDoseBuckets(meds, dateLogs, targetDate, nowTime);

  const medNameById = Object.fromEntries(meds.map((m) => [m.id, m.name]));
  const enrichedHistory = allLogs.map((log) => ({
    id: log.id,
    medicationId: log.medicineId,
    medicationName: medNameById[log.medicineId] || 'Medication',
    scheduledDate: log.date,
    scheduledTime: log.scheduledTime,
    status: log.status,
    confirmedAt: log.confirmedAt,
    recordedAt: log.recordedAt,
  }));

  const pagedHistory = paginate(enrichedHistory, page, limit);

  return {
    date: targetDate,
    taken: buckets.taken,
    pending: buckets.pending,
    missed: buckets.missed,
    history: pagedHistory.items,
    pagination: pagedHistory.pagination,
  };
};

export const getPatientSafetyAlertsForCaregiver = async (patientId, { page, limit } = {}) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const [alerts, total] = await Promise.all([
    SafetyAlert.find({ patientId })
      .populate({
        path: 'patientMedicationIds',
        populate: { path: 'medicationId', select: 'genericName canonicalId' },
      })
      .populate({
        path: 'safetyRuleId',
        select: 'ruleType evidenceSources',
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit),
    SafetyAlert.countDocuments({ patientId }),
  ]);

  const formatted = alerts.map((a) => ({
    id: String(a._id),
    category: a.safetyRuleId?.ruleType || 'safety',
    matchedRuleCode: a.matchedRuleCode,
    severity: a.severity,
    involvedMedications: (a.patientMedicationIds || [])
      .map((pm) => pm?.medicationId?.genericName || pm?.medicationId?.canonicalId)
      .filter(Boolean),
    explanation: a.explanation,
    status: a.status,
    sources: a.safetyRuleId?.evidenceSources || [],
    createdAt: a.createdAt,
  }));

  return {
    alerts: formatted,
    unavailable: formatted.length === 0,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
};

export const getPatientAdherenceForCaregiver = async (patientId) => {
  const [daily, weekly, monthly] = await Promise.all([
    getAdherenceReport(patientId, 1),
    getAdherenceReport(patientId, 7),
    getAdherenceReport(patientId, 30),
  ]);

  const formatPeriod = (r) => ({
    rangeDays: r.range,
    adherence: r.total > 0 ? r.adherence : null,
    taken: r.taken,
    missed: r.missed,
    eligibleScheduledDoses: r.total,
    unavailable: r.total === 0,
  });

  return {
    daily: formatPeriod(daily),
    weekly: formatPeriod(weekly),
    monthly: formatPeriod(monthly),
    medicineSummary: monthly.medicineSummary,
  };
};

export const listCaregiverNotifications = async (caregiverUserId, { page, limit } = {}) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const [items, total] = await Promise.all([
    Notification.find({ recipientId: caregiverUserId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit),
    Notification.countDocuments({ recipientId: caregiverUserId }),
  ]);

  return {
    notifications: items.map((n) => ({
      id: String(n._id),
      patientId: String(n.patientId),
      type: n.type,
      message: n.message,
      channel: n.channel || 'in_app',
      deliveryStatus: n.deliveryStatus,
      deliveryAttempts: n.deliveryAttempts ?? 0,
      scheduledDate: n.scheduledDate || null,
      scheduledTime: n.scheduledTime || null,
      deliveredAt: n.deliveredAt || null,
      readAt: n.readAt || null,
      createdAt: n.createdAt,
    })),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
};

export const markNotificationRead = async (notificationId, caregiverUserId) => {
  if (!mongoose.Types.ObjectId.isValid(notificationId)) {
    const err = new Error('Invalid notification ID');
    err.statusCode = 400;
    throw err;
  }

  const doc = await Notification.findOneAndUpdate(
    { _id: notificationId, recipientId: caregiverUserId },
    { $set: { deliveryStatus: 'read', readAt: new Date() } },
    { new: true }
  );

  if (!doc) {
    const err = new Error('Notification not found');
    err.statusCode = 404;
    throw err;
  }

  return {
    id: String(doc._id),
    deliveryStatus: doc.deliveryStatus,
    readAt: doc.readAt,
  };
};
