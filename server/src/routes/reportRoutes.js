import { Router } from 'express';
import {
  dailyReport,
  monthToDateReport,
  previousMonthReport,
} from '../controllers/reportController.js';

const router = Router();

router.get('/daily', dailyReport);
router.get('/month-to-date', monthToDateReport);
router.get('/previous-month', previousMonthReport);

export default router;
