import { Router } from 'express';
import * as medicationController from '../controllers/medicationController.js';
import { validate } from '../middleware/validate.js';
import { authenticateUser, requirePatientOwnership } from '../middleware/rbacMiddleware.js';
import {
  createMedicationSchema,
  updateMedicationSchema,
} from '../validators/medicationValidator.js';

const router = Router();

router.use(authenticateUser, requirePatientOwnership);

router.get('/', medicationController.listMedications);
router.post('/', validate(createMedicationSchema), medicationController.addMedication);
router.put('/:id', validate(updateMedicationSchema), medicationController.updateMedication);
router.patch('/:id', validate(updateMedicationSchema), medicationController.updateMedication);
router.patch('/:id/toggle-pause', medicationController.togglePauseMedication);
router.delete('/:id', medicationController.deleteMedication);

export default router;
