import { Router } from 'express';
import * as controller from '../controllers/caregiverPortalController.js';
import {
  ROLES,
  authenticateUser,
  authorizeRoles,
  requireCaregiverPermission,
} from '../middleware/rbacMiddleware.js';

const router = Router();

router.use(authenticateUser, authorizeRoles(ROLES.CAREGIVER));

router.get('/dashboard', controller.getDashboard);

router.get(
  '/patients/:patientId/overview',
  requireCaregiverPermission(),
  controller.getPatientOverview
);

router.get(
  '/patients/:patientId/medications',
  requireCaregiverPermission('viewMedicationList'),
  controller.getPatientMedications
);

router.get(
  '/patients/:patientId/schedule',
  requireCaregiverPermission('viewMedicationSchedule'),
  controller.getPatientMedications
);

router.get(
  '/patients/:patientId/doses',
  requireCaregiverPermission('viewDoseStatus'),
  controller.getPatientDoses
);

router.get(
  '/patients/:patientId/safety-alerts',
  requireCaregiverPermission('viewSafetyAlerts'),
  controller.getPatientSafetyAlerts
);

router.get(
  '/patients/:patientId/adherence',
  requireCaregiverPermission('viewAdherenceReports'),
  controller.getPatientAdherence
);

router.get('/notifications', controller.getNotifications);
router.patch('/notifications/:id/read', controller.readNotification);

export default router;
