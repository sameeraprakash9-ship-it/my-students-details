import { Router } from 'express';
import { listAttendance, upsertAttendance } from '../controllers/attendanceController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(asyncHandler(requireAuth));
router.get('/', asyncHandler(listAttendance));
router.put('/', asyncHandler(upsertAttendance));
export default router;
