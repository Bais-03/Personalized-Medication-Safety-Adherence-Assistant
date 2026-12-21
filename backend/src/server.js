import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import {
  startCaregiverNotificationJob,
  stopCaregiverNotificationJob,
} from './jobs/caregiverNotificationJob.js';

const startServer = async () => {
  const connected = await connectDB();
  if (connected && env.nodeEnv !== 'test') {
    startCaregiverNotificationJob();
  }

  const server = app.listen(env.port, () => {
    console.log(`MediSync backend listening on port ${env.port} (${env.nodeEnv})`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received. Shutting down gracefully...`);
    stopCaregiverNotificationJob();
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

startServer();
