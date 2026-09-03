import { Router } from 'express';
import { fileController } from '../controllers/file.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { csrfProtectionMiddleware } from '../auth/csrf';
import { validateParams } from '../middleware/validate.middleware';
import { uuidParamSchema } from '../validators';

const router = Router();

router.get('/:id/download', requireAuth, validateParams(uuidParamSchema), (req, res, next) =>
  fileController.download(req, res, next)
);

router.delete(
  '/:id',
  requireAuth,
  csrfProtectionMiddleware,
  validateParams(uuidParamSchema),
  (req, res, next) => fileController.delete(req, res, next)
);

export const fileRoutes = router;
