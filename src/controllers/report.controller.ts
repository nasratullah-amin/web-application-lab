import { Request, Response, NextFunction } from 'express';
import { reportService } from '../services/report.service';

export class ReportController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { title, methodology, format } = req.body;
      const report = await reportService.generateReport(
        req.user!,
        req.params.projectId,
        title,
        methodology,
        format
      );
      res.status(201).json({ report });
    } catch (err) {
      next(err);
    }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 25;
      const result = await reportService.listReports(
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
      const report = await reportService.getReport(req.user!, req.params.id);
      res.json({ report });
    } catch (err) {
      next(err);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await reportService.deleteReport(req.user!, req.params.id);
      res.json({ success: true, message: 'Report deleted successfully' });
    } catch (err) {
      next(err);
    }
  }
}

export const reportController = new ReportController();
