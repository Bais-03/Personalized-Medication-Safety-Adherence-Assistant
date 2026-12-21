import { Router } from 'express';
import * as controller from '../controllers/caregiverRelationshipController.js';
import { validate } from '../middleware/validate.js';
import { inviteLimiter } from '../middleware/rateLimiter.js';
import {
  ROLES,
  authenticateUser,
  authorizeRoles,
  requirePatientOwnership,
} from '../middleware/rbacMiddleware.js';
import {
  inviteCaregiverSchema,
  updatePermissionsSchema,
} from '../validators/caregiverInviteValidator.js';

const router = Router();

router.use(authenticateUser);

const attachOwnPatientIfPatient = (req, res, next) => {
  if (String(req.user?.role || '').toLowerCase() === ROLES.PATIENT) {
    return requirePatientOwnership(req, res, next);
  }
  return next();
};

// Patient: invite caregiver
router.post(
  '/invite',
  inviteLimiter,
  authorizeRoles(ROLES.PATIENT),
  requirePatientOwnership,
  validate(inviteCaregiverSchema),
  controller.invite
);

// Patient (sent invitations) & Caregiver (received invitations)
router.get(
  '/invitations',
  authorizeRoles(ROLES.PATIENT, ROLES.CAREGIVER),
  attachOwnPatientIfPatient,
  controller.getInvitations
);

// Caregiver: accept / reject invitation
router.patch(
  '/invitations/:id/accept',
  inviteLimiter,
  authorizeRoles(ROLES.CAREGIVER),
  controller.acceptInvitation
);

router.patch(
  '/invitations/:id/reject',
  inviteLimiter,
  authorizeRoles(ROLES.CAREGIVER),
  controller.rejectInvitation
);

// Caregiver: view connected patients
router.get(
  '/connected-patients',
  authorizeRoles(ROLES.CAREGIVER),
  controller.getConnectedPatients
);

// Patient: update caregiver permissions
router.patch(
  '/relationships/:id/permissions',
  authorizeRoles(ROLES.PATIENT),
  requirePatientOwnership,
  validate(updatePermissionsSchema),
  controller.updatePermissions
);

// Patient (revoke) or Caregiver (disconnect)
router.delete(
  '/relationships/:id',
  authorizeRoles(ROLES.PATIENT, ROLES.CAREGIVER),
  controller.revokeOrDisconnect
);

export default router;
