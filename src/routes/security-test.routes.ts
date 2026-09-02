import { Router } from 'express';
import { securityTestController } from '../controllers/security-test.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.get('/', requireAuth, (req, res, next) =>
  securityTestController.list(req, res, next)
);

router.get('/categories', requireAuth, (req, res) =>
  securityTestController.getCategories(req, res)
);

router.get('/catalog', requireAuth, (req, res) =>
  securityTestController.getCatalog(req, res)
);

router.get('/:id', requireAuth, (req, res, next) =>
  securityTestController.getById(req, res, next)
);

export const securityTestRoutes = router;
