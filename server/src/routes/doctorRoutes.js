import { Router } from 'express';
import {
  getPatient,
  listPatients,
  patientDailyReport,
  patientMonthToDateReport,
  patientPreviousMonthReport,
} from '../controllers/doctorController.js';
import { requireRole } from '../middleware/authMiddleware.js';

const router = Router();

// Every route below is doctor-only. The patient id in the URL is always
// checked against doctor_patients before any report data is loaded.
router.use(requireRole('doctor'));

router.get('/patients', listPatients);
router.get('/patients/:patientId', getPatient);
router.get('/patients/:patientId/reports/daily', patientDailyReport);
router.get('/patients/:patientId/reports/month-to-date', patientMonthToDateReport);
router.get('/patients/:patientId/reports/previous-month', patientPreviousMonthReport);

export default router;
