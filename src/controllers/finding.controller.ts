import { Request, Response, NextFunction } from 'express';
import { findingService } from '../services/finding.service';
import { SeverityLevel, FindingStatus } from '@prisma/client';

export class FindingController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 25;
      const severity = req.query.severity as SeverityLevel | undefined;
      const status = req.query.status as FindingStatus | undefined;

      const result = await findingService.listFindings(
        req.user!,
        req.params.projectId,
        { severity, status },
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
      const finding = await findingService.getFinding(req.user!, req.params.id);
      res.json({ finding });
    } catch (err) {
      next(err);
    }
  }

  async updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const finding = await findingService.updateFindingStatus(
        req.user!,
        req.params.id,
        req.body.status
      );
      res.json({ finding });
    } catch (err) {
      next(err);
    }
  }
}

export const findingController = new FindingController();
