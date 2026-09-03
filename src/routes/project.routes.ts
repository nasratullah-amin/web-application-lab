import { Router } from 'express';
import { projectController } from '../controllers/project.controller';
import { targetController } from '../controllers/target.controller';
import { testRunController } from '../controllers/test-run.controller';
import { findingController } from '../controllers/finding.controller';
import { reportController } from '../controllers/report.controller';
import { fileController } from '../controllers/file.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { csrfProtectionMiddleware } from '../auth/csrf';
import { evidenceUploadMiddleware } from '../files/upload';
import {
  validateBody,
  validateQuery,
  validateParams,
} from '../middleware/validate.middleware';
import {
  createProjectSchema,
  updateProjectSchema,
  paginationSchema,
  uuidParamSchema,
  createTargetSchema,
  createTestRunSchema,
  listFindingsQuerySchema,
  createFindingSchema,
  createReportSchema,
} from '../validators';

const router = Router();

// Project CRUD
router.get('/', requireAuth, validateQuery(paginationSchema), (req, res, next) =>
  projectController.list(req, res, next)
);

router.post(
  '/',
  requireAuth,
  csrfProtectionMiddleware,
  validateBody(createProjectSchema),
  (req, res, next) => projectController.create(req, res, next)
);

router.get('/:id', requireAuth, validateParams(uuidParamSchema), (req, res, next) =>
  projectController.getById(req, res, next)
);

router.patch(
  '/:id',
  requireAuth,
  csrfProtectionMiddleware,
  validateParams(uuidParamSchema),
  validateBody(updateProjectSchema),
  (req, res, next) => projectController.update(req, res, next)
);

router.delete(
  '/:id',
  requireAuth,
  csrfProtectionMiddleware,
  validateParams(uuidParamSchema),
  (req, res, next) => projectController.delete(req, res, next)
);

// Nested Targets in Project
router.get('/:projectId/targets', requireAuth, (req, res, next) =>
  targetController.list(req, res, next)
);

router.post(
  '/:projectId/targets',
  requireAuth,
  csrfProtectionMiddleware,
  validateBody(createTargetSchema),
  (req, res, next) => targetController.create(req, res, next)
);

// Nested Test Runs in Project
router.get('/:projectId/test-runs', requireAuth, (req, res, next) =>
  testRunController.list(req, res, next)
);

router.post(
  '/:projectId/test-runs',
  requireAuth,
  csrfProtectionMiddleware,
  validateBody(createTestRunSchema),
  (req, res, next) => testRunController.create(req, res, next)
);

// Nested Findings in Project
router.get(
  '/:projectId/findings',
  requireAuth,
  validateQuery(listFindingsQuerySchema),
  (req, res, next) => findingController.list(req, res, next)
);

router.post(
  '/:projectId/findings',
  requireAuth,
  csrfProtectionMiddleware,
  validateBody(createFindingSchema),
  (req, res, next) => findingController.create(req, res, next)
);

// Nested Reports in Project
router.get('/:projectId/reports', requireAuth, (req, res, next) =>
  reportController.list(req, res, next)
);

router.post(
  '/:projectId/reports',
  requireAuth,
  csrfProtectionMiddleware,
  validateBody(createReportSchema),
  (req, res, next) => reportController.create(req, res, next)
);

// Nested Files in Project
router.get('/:projectId/files', requireAuth, (req, res, next) =>
  fileController.list(req, res, next)
);

router.post(
  '/:projectId/files',
  requireAuth,
  csrfProtectionMiddleware,
  evidenceUploadMiddleware.single('file') as any,
  (req, res, next) => fileController.upload(req, res, next)
);

export const projectRoutes = router;
