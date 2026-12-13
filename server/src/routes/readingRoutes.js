import { Router } from 'express';
import {
  createReading,
  deleteReading,
  getReading,
  getReadings,
  updateReading,
} from '../controllers/readingController.js';

const router = Router();

router.post('/', createReading);
router.get('/', getReadings);
router.get('/:id', getReading);
router.put('/:id', updateReading);
router.delete('/:id', deleteReading);

export default router;
