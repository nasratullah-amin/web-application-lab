import { Router } from 'express';
import { reportController } from '../controllers/report.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validateParams } from '../middleware/validate.middleware';
import { uuidParamSchema } from '../validators';

const router = Router();

router.get('/:id', requireAuth, validateParams(uuidParamSchema), (req, res, next) =>
  reportController.getById(req, res, next)
);

export const reportRoutes = router;
