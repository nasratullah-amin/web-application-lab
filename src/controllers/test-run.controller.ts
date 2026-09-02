import { Request, Response, NextFunction } from 'express';
import { testRunService } from '../services/test-run.service';

export class TestRunController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { targetId, securityTestId } = req.body;
      const { testRun, result } = await testRunService.initiateTestRun(
        req.user!,
        req.params.projectId,
        targetId,
        securityTestId
      );
      res.status(201).json({ testRun, result });
    } catch (err) {
      next(err);
    }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 25;
      const result = await testRunService.listTestRuns(
        req.user!,
        req.params.projectId,
        page,
        limit
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const testRun = await testRunService.getTestRun(req.user!, req.params.id);
      res.json({ testRun });
    } catch (err) {
      next(err);
    }
  }
}

export const testRunController = new TestRunController();
