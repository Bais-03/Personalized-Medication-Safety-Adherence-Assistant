import { Caregiver } from '../../models/Caregiver.js';
import { PatientProfile } from '../../models/PatientProfile.js';
import { Notification } from '../../models/Notification.js';
import { User } from '../../models/User.js';
import { listPatientMedications } from '../medication/medicationService.js';
import { checkMissedDoses } from '../adherence/doseService.js';
import { sendCaregiverAlertEmail } from './emailService.js';

const DEFAULT_UPCOMING_WINDOW_MINUTES = 15;
const DEFAULT_MAX_RETRIES = 3;

/**
 * Converts a reference Date into local date, HH:mm time, weekday, and minutes since midnight
 * inside the given IANA timezone. Falls back safely to UTC if the timezone string is invalid.
 */
export const getNowInTimezone = (timezone = 'UTC', referenceDate = new Date()) => {
  let tz = timezone || 'UTC';
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
  } catch {
    tz = 'UTC';
  }

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hour12: false,
  }).formatToParts(referenceDate);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = map.hour === '24' ? '00' : map.hour;
  const minute = map.minute;
  const dateStr = `${map.year}-${map.month}-${map.day}`;
  const timeStr = `${hour}:${minute}`;
  const minutesSinceMidnight = Number(hour) * 60 + Number(minute);

  return {
    timezone: tz,
    dateStr,
    timeStr,
    weekday: map.weekday,
    minutesSinceMidnight,
  };
};

export const timeToMinutes = (hhmm) => {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return null;
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/**
 * Verifies in real time that a caregiver relationship is still accepted, active,
 * enabled for notifications, and has the required notification permission.
 */
const isEligibleForNotification = (relationship, permissionKey) => {
  if (!relationship) return false;
  if (relationship.invitationStatus !== 'accepted') return false;
  if (relationship.active !== true) return false;
  if (!relationship.caregiverUserId) return false;
  if (relationship.notificationPreferences?.enabled === false) return false;
  if (permissionKey && relationship.permissions?.[permissionKey] !== true) return false;
  return true;
};

/**
 * Builds a permission-scoped notification message.
 * - Always includes patient display name.
 * - Includes medication name only when viewMedicationList or viewMedicationSchedule is granted.
 * - Includes scheduled time only when viewMedicationSchedule or viewDoseStatus is granted.
 */
export const buildNotificationMessage = ({
  type,
  patientName,
  medicationName,
  scheduledTime,
  permissions = {},
}) => {
  const canSeeMedName = Boolean(
    permissions.viewMedicationList || permissions.viewMedicationSchedule
  );
  const canSeeTime = Boolean(
    permissions.viewMedicationSchedule || permissions.viewDoseStatus
  );

  const medPart = canSeeMedName && medicationName ? ` for ${medicationName}` : '';
  const timePart = canSeeTime && scheduledTime ? ` at ${scheduledTime}` : '';

  if (type === 'dose_reminder') {
    return `Upcoming dose reminder for ${patientName}${medPart}${timePart}.`;
  }
  return `Missed dose alert for ${patientName}${medPart}${timePart}. Please check in calmly.`;
};

/**
 * Executes a delivery provider call with safe bounded retries.
 * Never reports delivery success unless the provider explicitly returns `{ delivered: true }`.
 */
export const deliverWithRetry = async (
  deliverFn,
  { maxRetries = DEFAULT_MAX_RETRIES, logger = console } = {}
) => {
  let attempts = 0;
  let lastError = null;

  while (attempts < maxRetries) {
    attempts += 1;
    try {
      const result = await deliverFn();
      if (result?.delivered === true) {
        return {
          delivered: true,
          attempts,
          lastError: null,
          mode: result.mode || 'provider',
        };
      }
      // Provider explicitly declined delivery (e.g. SMTP unconfigured / noop)
      return {
        delivered: false,
        attempts,
        lastError: null,
        mode: result?.mode || 'noop',
      };
    } catch (error) {
      lastError = error?.message || 'Unknown delivery error';
      logger.warn?.(
        `[CaregiverNotification] Delivery attempt ${attempts}/${maxRetries} failed: ${lastError}`
      );
    }
  }

  return {
    delivered: false,
    attempts,
    lastError,
    mode: 'failed',
  };
};

/**
 * Creates an idempotent notification record (guarded by dedupeKey) and delivers
 * via configured provider channels. Re-checks relationship status before dispatching.
 */
const dispatchCaregiverNotification = async ({
  relationship,
  permissionKey,
  type,
  patientName,
  medication,
  scheduledDate,
  scheduledTime,
  emailSender = sendCaregiverAlertEmail,
  maxRetries = DEFAULT_MAX_RETRIES,
  logger = console,
}) => {
  // Re-verify live relationship and permission immediately before sending
  const liveRelationship = await Caregiver.findById(relationship._id);
  if (!isEligibleForNotification(liveRelationship, permissionKey)) {
    return { skipped: true, reason: 'relationship_not_eligible' };
  }

  const caregiverUserId = liveRelationship.caregiverUserId;
  const patientId = liveRelationship.patientId;
  const dedupeKey = `${type}:${caregiverUserId}:${patientId}:${medication.id}:${scheduledDate}:${scheduledTime}`;

  const existing = await Notification.findOne({ dedupeKey });
  if (existing) {
    return { skipped: true, reason: 'duplicate' };
  }

  const message = buildNotificationMessage({
    type,
    patientName,
    medicationName: medication.name,
    scheduledTime,
    permissions: liveRelationship.permissions,
  });

  const wantsEmail = (liveRelationship.notificationPreferences?.channels || ['in_app']).includes(
    'email'
  );
  const channel = wantsEmail ? 'email' : 'in_app';

  let notification;
  try {
    notification = await Notification.create({
      recipientId: caregiverUserId,
      patientId,
      patientMedicationId: medication.id,
      type,
      message,
      deliveryStatus: 'pending',
      dedupeKey,
      scheduledDate,
      scheduledTime,
      channel,
      deliveryAttempts: 0,
    });
  } catch (error) {
    // MongoDB duplicate-key guard across concurrent workers or restarts
    if (error?.code === 11000) {
      return { skipped: true, reason: 'duplicate' };
    }
    throw error;
  }

  if (channel === 'email') {
    const caregiverUser = await User.findById(caregiverUserId).select('email name');
    const recipientEmail = caregiverUser?.email || liveRelationship.email;
    const recipientName = caregiverUser?.name || liveRelationship.name;

    if (recipientEmail) {
      const delivery = await deliverWithRetry(
        () => emailSender({ email: recipientEmail, caregiverName: recipientName }),
        { maxRetries, logger }
      );

      notification.deliveryAttempts = delivery.attempts;
      if (delivery.delivered) {
        notification.deliveryStatus = 'sent';
        notification.deliveredAt = new Date();
        notification.lastError = null;
      } else if (delivery.lastError) {
        notification.deliveryStatus = 'failed';
        notification.lastError = String(delivery.lastError).slice(0, 500);
        logger.error?.(
          `[CaregiverNotification] Failed to deliver notification ${notification._id}: ${notification.lastError}`
        );
      } else {
        // Provider returned delivered: false (e.g., SMTP not configured). Keep pending.
        notification.deliveryStatus = 'pending';
        notification.lastError = null;
      }
      await notification.save();
    }
  }

  return { skipped: false, notification };
};

/**
 * Scans all active, accepted caregiver relationships and dispatches:
 *   1. Upcoming dose reminders (within upcomingWindowMinutes in the patient's timezone).
 *   2. Missed dose alerts (detected via existing doseService.checkMissedDoses + caregiver grace period).
 */
export const processCaregiverNotifications = async ({
  referenceDate = new Date(),
  upcomingWindowMinutes = DEFAULT_UPCOMING_WINDOW_MINUTES,
  emailSender = sendCaregiverAlertEmail,
  maxRetries = DEFAULT_MAX_RETRIES,
  logger = console,
} = {}) => {
  const stats = {
    relationshipsChecked: 0,
    upcomingSent: 0,
    missedSent: 0,
    duplicatesSkipped: 0,
    ineligibleSkipped: 0,
    failures: 0,
  };

  const relationships = await Caregiver.find({
    invitationStatus: 'accepted',
    active: true,
    caregiverUserId: { $ne: null },
  });

  if (!relationships.length) return stats;

  // Group relationships by patientId to avoid redundant schedule & missed-dose scans
  const byPatient = new Map();
  for (const rel of relationships) {
    const pid = String(rel.patientId);
    if (!byPatient.has(pid)) byPatient.set(pid, []);
    byPatient.get(pid).push(rel);
  }

  for (const [patientId, rels] of byPatient.entries()) {
    const profile = await PatientProfile.findById(patientId)
      .select('userId timezone')
      .populate({ path: 'userId', select: 'name' });

    if (!profile) continue;

    const patientName = profile.userId?.name || 'Patient';
    const tzNow = getNowInTimezone(profile.timezone || 'UTC', referenceDate);

    // Reuse existing medication and dose tracking services (no duplicate scheduling engine)
    const [meds, missedScan] = await Promise.all([
      listPatientMedications(patientId),
      checkMissedDoses(patientId, { date: tzNow.dateStr, currentTime: tzNow.timeStr }),
    ]);

    const activeTodayMeds = meds.filter(
      (m) => !m.paused && (!m.days?.length || m.days.includes(tzNow.weekday))
    );
    const medsById = new Map(activeTodayMeds.map((m) => [m.id, m]));
    const missedLogs = (missedScan?.logs || []).filter((l) => l.status === 'missed');

    for (const rel of rels) {
      stats.relationshipsChecked += 1;

      // 1. Upcoming dose notifications
      if (isEligibleForNotification(rel, 'receiveUpcomingDoseNotifications')) {
        for (const med of activeTodayMeds) {
          const times = med.timings?.length ? med.timings : [med.time];
          for (const scheduledTime of times) {
            const schedMins = timeToMinutes(scheduledTime);
            if (schedMins === null) continue;
            const diff = schedMins - tzNow.minutesSinceMidnight;

            if (diff > 0 && diff <= upcomingWindowMinutes) {
              const res = await dispatchCaregiverNotification({
                relationship: rel,
                permissionKey: 'receiveUpcomingDoseNotifications',
                type: 'dose_reminder',
                patientName,
                medication: med,
                scheduledDate: tzNow.dateStr,
                scheduledTime,
                emailSender,
                maxRetries,
                logger,
              });
              if (res.skipped) {
                if (res.reason === 'duplicate') stats.duplicatesSkipped += 1;
                else stats.ineligibleSkipped += 1;
              } else if (res.notification?.deliveryStatus === 'failed') {
                stats.failures += 1;
              } else {
                stats.upcomingSent += 1;
              }
            }
          }
        }
      }

      // 2. Missed dose notifications (honors caregiver grace period notifyAfterMinutes)
      if (isEligibleForNotification(rel, 'receiveMissedDoseNotifications')) {
        const graceMinutes = rel.notificationPreferences?.notifyAfterMinutes ?? 30;
        for (const log of missedLogs) {
          const schedMins = timeToMinutes(log.scheduledTime);
          if (schedMins === null) continue;
          const overdueMinutes = tzNow.minutesSinceMidnight - schedMins;
          if (overdueMinutes < graceMinutes) continue;

          const med = medsById.get(log.medicineId) || { id: log.medicineId, name: 'Medication' };
          const res = await dispatchCaregiverNotification({
            relationship: rel,
            permissionKey: 'receiveMissedDoseNotifications',
            type: 'missed_dose',
            patientName,
            medication: med,
            scheduledDate: tzNow.dateStr,
            scheduledTime: log.scheduledTime,
            emailSender,
            maxRetries,
            logger,
          });
          if (res.skipped) {
            if (res.reason === 'duplicate') stats.duplicatesSkipped += 1;
            else stats.ineligibleSkipped += 1;
          } else if (res.notification?.deliveryStatus === 'failed') {
            stats.failures += 1;
          } else {
            stats.missedSent += 1;
          }
        }
      }
    }
  }

  return stats;
};
