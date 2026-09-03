import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { csrfProtectionMiddleware } from '../auth/csrf';
import { authRateLimiter, passwordChangeRateLimiter } from '../middleware/rate-limit.middleware';
import { validateBody } from '../middleware/validate.middleware';
import {
  registerSchema,
  loginSchema,
  changePasswordSchema,
  updateProfileSchema,
} from '../validators';

const router = Router();

router.post('/register', authRateLimiter, validateBody(registerSchema), (req, res, next) =>
  authController.register(req, res, next)
);

router.post('/login', authRateLimiter, validateBody(loginSchema), (req, res, next) =>
  authController.login(req, res, next)
);

router.post('/logout', requireAuth, csrfProtectionMiddleware, (req, res, next) =>
  authController.logout(req, res, next)
);

router.get('/me', requireAuth, (req, res) => authController.me(req, res));

router.patch(
  '/profile',
  requireAuth,
  csrfProtectionMiddleware,
  validateBody(updateProfileSchema),
  (req, res, next) => authController.updateProfile(req, res, next)
);

router.get('/csrf', (req, res) => authController.getCsrf(req, res));

router.post(
  '/change-password',
  requireAuth,
  csrfProtectionMiddleware,
  passwordChangeRateLimiter,
  validateBody(changePasswordSchema),
  (req, res, next) => authController.changePassword(req, res, next)
);

export const authRoutes = router;
