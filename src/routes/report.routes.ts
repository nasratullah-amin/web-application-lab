import { Router } from 'express';
import { reportController } from '../controllers/report.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { csrfProtectionMiddleware } from '../auth/csrf';
import { validateParams } from '../middleware/validate.middleware';
import { uuidParamSchema } from '../validators';

const router = Router();

router.get('/:id', requireAuth, validateParams(uuidParamSchema), (req, res, next) =>
  reportController.getById(req, res, next)
);

router.delete(
  '/:id',
  requireAuth,
  csrfProtectionMiddleware,
  validateParams(uuidParamSchema),
  (req, res, next) => reportController.delete(req, res, next)
);

export const reportRoutes = router;
