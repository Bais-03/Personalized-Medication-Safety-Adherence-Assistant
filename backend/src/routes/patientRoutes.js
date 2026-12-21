import { Router } from 'express';
import * as patientController from '../controllers/patientController.js';
import { validate } from '../middleware/validate.js';
import {
  ROLES,
  authenticateUser,
  authorizeRoles,
  requirePatientOwnership,
  requireClinicianAccess,
} from '../middleware/rbacMiddleware.js';
import {
  updateProfileSchema,
  addConditionSchema,
  addAllergySchema,
  updateAllergySchema,
} from '../validators/patientValidator.js';

const router = Router();

const allowOwnerOrAuthorizedClinician = (req, res, next) => {
  if (req.user?.role === ROLES.CLINICIAN) {
    return requireClinicianAccess(req, res, next);
  }
  return requirePatientOwnership(req, res, next);
};

router.use(authenticateUser);

router.get('/me', authorizeRoles(ROLES.PATIENT), patientController.getMe);
router.put('/me', authorizeRoles(ROLES.PATIENT), validate(updateProfileSchema), patientController.putMe);

router.get('/:patientId', allowOwnerOrAuthorizedClinician, patientController.getById);
router.put('/:patientId', requirePatientOwnership, validate(updateProfileSchema), patientController.updateById);

router.post(
  '/:patientId/conditions',
  requirePatientOwnership,
  validate(addConditionSchema),
  patientController.addCondition
);
router.delete(
  '/:patientId/conditions/:conditionId',
  requirePatientOwnership,
  patientController.removeCondition
);

router.post(
  '/:patientId/allergies',
  requirePatientOwnership,
  validate(addAllergySchema),
  patientController.addAllergy
);
router.put(
  '/:patientId/allergies/:allergyId',
  requirePatientOwnership,
  validate(updateAllergySchema),
  patientController.updateAllergy
);
router.delete(
  '/:patientId/allergies/:allergyId',
  requirePatientOwnership,
  patientController.removeAllergy
);

export default router;
