import { Router } from 'express';
import { verifyToken, authorize, validate, patientScope } from '../../../common/index.js';
import { createPatientSchema, updatePatientSchema } from '../validators/patientValidator.js';
import * as patientController from '../controllers/patientController.js';

const router = Router();

// all patient routes need login
router.use(verifyToken);

// only staff can create/update/delete patients
router.post('/', authorize('admin', 'receptionist', 'doctor'), validate(createPatientSchema), patientController.createPatient);
// patients can only read their own record (patientScope filters it)
router.get('/', patientScope, patientController.getPatients);
router.get('/:id', patientScope, patientController.getPatient);
router.put('/:id', authorize('admin', 'receptionist', 'doctor'), validate(updatePatientSchema), patientController.updatePatient);
router.delete('/:id', authorize('admin'), patientController.deletePatient);

export default router;
