import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { login, me, register, requestPasswordReset, resetPassword } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many password reset requests. Try again later.' },
});
router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', passwordResetLimiter, requestPasswordReset);
router.post('/reset-password/:token', resetPassword);
router.get('/me', requireAuth, me);
export default router;
