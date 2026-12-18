import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { login, me, register, registerPrincipal, requestPasswordReset, resetPassword } from '../controllers/authController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many password reset requests. Try again later.' },
});
const principalSetupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many principal setup attempts. Try again later.' },
});
router.post('/register', asyncHandler(register));
router.post('/register-principal', principalSetupLimiter, asyncHandler(registerPrincipal));
router.post('/login', asyncHandler(login));
router.post('/forgot-password', passwordResetLimiter, asyncHandler(requestPasswordReset));
router.post('/reset-password/:token', asyncHandler(resetPassword));
router.get('/me', asyncHandler(requireAuth), me);
export default router;
