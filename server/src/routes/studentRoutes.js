import { Router } from 'express';
import { createStudent, deleteStudent, listStudents, updateStudent } from '../controllers/studentController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(asyncHandler(requireAuth));
router.get('/', asyncHandler(listStudents));
router.post('/', asyncHandler(createStudent));
router.patch('/:id', asyncHandler(updateStudent));
router.delete('/:id', asyncHandler(deleteStudent));
export default router;
