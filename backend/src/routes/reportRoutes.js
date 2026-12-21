import { Router } from 'express';
import * as doseController from '../controllers/doseController.js';
import { authenticateUser, requirePatientOwnership } from '../middleware/rbacMiddleware.js';

const router = Router();

router.use(authenticateUser, requirePatientOwnership);

router.get('/adherence', doseController.getAdherenceReport);

export default router;
