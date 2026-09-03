import { Router } from 'express';
import { targetController } from '../controllers/target.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { csrfProtectionMiddleware } from '../auth/csrf';
import { validateParams, validateBody } from '../middleware/validate.middleware';
import { uuidParamSchema, updateTargetAuthorizationSchema, updateTargetSchema } from '../validators';

const router = Router();

router.get('/:id', requireAuth, validateParams(uuidParamSchema), (req, res, next) =>
  targetController.getById(req, res, next)
);

router.patch(
  '/:id',
  requireAuth,
  csrfProtectionMiddleware,
  validateParams(uuidParamSchema),
  validateBody(updateTargetSchema),
  (req, res, next) => targetController.update(req, res, next)
);

router.patch(
  '/:id/authorization',
  requireAuth,
  csrfProtectionMiddleware,
  validateParams(uuidParamSchema),
  validateBody(updateTargetAuthorizationSchema),
  (req, res, next) => targetController.updateAuthorization(req, res, next)
);

router.delete('/:id', requireAuth, csrfProtectionMiddleware, validateParams(uuidParamSchema), (req, res, next) =>
  targetController.delete(req, res, next)
);

export const targetRoutes = router;
