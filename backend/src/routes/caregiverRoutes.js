import { Router } from 'express';
import * as caregiverController from '../controllers/caregiverController.js';
import { validate } from '../middleware/validate.js';
import { authenticateUser, requirePatientOwnership } from '../middleware/rbacMiddleware.js';
import {
  upsertCaregiverSchema,
  simulateMissedSchema,
} from '../validators/caregiverValidator.js';

const router = Router();

router.use(authenticateUser, requirePatientOwnership);

router.get('/', caregiverController.getCaregiver);
router.put('/', validate(upsertCaregiverSchema), caregiverController.upsertCaregiver);
router.patch('/toggle', caregiverController.toggleCaregiver);
router.delete('/', caregiverController.deleteCaregiver);
router.post('/simulate-missed', validate(simulateMissedSchema), caregiverController.simulateMissedCheckIn);

export default router;
