import { Router } from 'express';
import * as doseController from '../controllers/doseController.js';
import { validate } from '../middleware/validate.js';
import { authenticateUser, requirePatientOwnership } from '../middleware/rbacMiddleware.js';
import { recordDoseSchema, checkMissedSchema } from '../validators/doseValidator.js';

const router = Router();

router.use(authenticateUser, requirePatientOwnership);

router.get('/', doseController.listDoses);
router.post('/', validate(recordDoseSchema), doseController.recordDose);
router.post('/check-missed', validate(checkMissedSchema), doseController.checkMissedDoses);

export default router;
