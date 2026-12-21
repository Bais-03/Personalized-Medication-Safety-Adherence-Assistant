import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';

import { env } from './config/env.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import patientRoutes from './routes/patientRoutes.js';
import medicationRoutes from './routes/medicationRoutes.js';
import doseRoutes from './routes/doseRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import caregiverRoutes from './routes/caregiverRoutes.js';
import caregiverRelationshipRoutes from './routes/caregiverRelationshipRoutes.js';
import caregiverPortalRoutes from './routes/caregiverPortalRoutes.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

// Security & CORS
app.use(helmet());
app.use(
  cors({
    origin: env.corsOrigin.split(',').map((origin) => origin.trim()),
    credentials: true,
  })
);

// Rate limiting for API routes
const apiLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

// Request parsing & logging
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
if (env.nodeEnv !== 'test') {
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
}

// Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/medications', medicationRoutes);
app.use('/api/doses', doseRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/caregiver', caregiverRoutes);
app.use('/api/caregivers', caregiverRelationshipRoutes);
app.use('/api/caregiver-portal', caregiverPortalRoutes);

// 404 & centralized error handler
app.use(notFound);
app.use(errorHandler);

export default app;
