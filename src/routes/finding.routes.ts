import { Router } from 'express';
import { findingController } from '../controllers/finding.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { csrfProtectionMiddleware } from '../auth/csrf';
import { validateParams, validateBody } from '../middleware/validate.middleware';
import { uuidParamSchema, updateFindingStatusSchema, updateFindingSchema } from '../validators';

const router = Router();

router.get('/:id', requireAuth, validateParams(uuidParamSchema), (req, res, next) =>
  findingController.getById(req, res, next)
);

router.patch(
  '/:id',
  requireAuth,
  csrfProtectionMiddleware,
  validateParams(uuidParamSchema),
  validateBody(updateFindingSchema),
  (req, res, next) => findingController.update(req, res, next)
);

router.patch(
  '/:id/status',
  requireAuth,
  csrfProtectionMiddleware,
  validateParams(uuidParamSchema),
  validateBody(updateFindingStatusSchema),
  (req, res, next) => findingController.updateStatus(req, res, next)
);

router.delete(
  '/:id',
  requireAuth,
  csrfProtectionMiddleware,
  validateParams(uuidParamSchema),
  (req, res, next) => findingController.delete(req, res, next)
);

export const findingRoutes = router;
