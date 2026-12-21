import cron from 'node-cron';
import { processCaregiverNotifications } from '../services/notifications/caregiverNotificationService.js';

let scheduledTask = null;
let isRunning = false;

export const runCaregiverNotificationTick = async (options = {}) => {
  if (isRunning) {
    return { skipped: true, reason: 'already_running' };
  }
  isRunning = true;
  try {
    return await processCaregiverNotifications(options);
  } catch (error) {
    console.error('[CaregiverNotificationJob] Tick failed:', error.message);
    return { error: error.message };
  } finally {
    isRunning = false;
  }
};

export const startCaregiverNotificationJob = (schedule = '*/5 * * * *') => {
  if (scheduledTask) return scheduledTask;

  scheduledTask = cron.schedule(schedule, () => {
    runCaregiverNotificationTick();
  });

  console.log(`[CaregiverNotificationJob] Scheduled with pattern "${schedule}"`);
  return scheduledTask;
};

export const stopCaregiverNotificationJob = () => {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
};
