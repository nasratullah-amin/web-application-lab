import { Router } from 'express';
import { testRunController } from '../controllers/test-run.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validateParams } from '../middleware/validate.middleware';
import { uuidParamSchema } from '../validators';

const router = Router();

router.get('/:id', requireAuth, validateParams(uuidParamSchema), (req, res, next) =>
  testRunController.getById(req, res, next)
);

export const testRunRoutes = router;
