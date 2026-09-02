import { Request, Response, NextFunction } from 'express';
import { securityTestService } from '../services/security-test.service';

export class SecurityTestController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const category = req.query.category as string | undefined;
      const tests = await securityTestService.listTests(category);
      res.json({ tests });
    } catch (err) {
      next(err);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const test = await securityTestService.getTest(req.params.id);
      if (!test) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Security test not found' } });
        return;
      }
      res.json({ test });
    } catch (err) {
      next(err);
    }
  }

  async getCategories(req: Request, res: Response): Promise<void> {
    const categories = securityTestService.getCategories();
    res.json({ categories });
  }

  async getCatalog(req: Request, res: Response): Promise<void> {
    const catalog = securityTestService.getCatalog();
    res.json({ catalog });
  }
}

export const securityTestController = new SecurityTestController();
