import { Router } from 'express';
import { Role } from '@prisma/client';
import { auditController } from '../controllers/audit.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { validateQuery } from '../middleware/validate.middleware';
import { paginationSchema } from '../validators';

const router = Router();

router.get(
  '/',
  requireAuth,
  requireRole(Role.ADMIN, Role.RESEARCHER),
  validateQuery(paginationSchema),
  (req, res, next) => auditController.list(req, res, next)
);

export const auditRoutes = router;
