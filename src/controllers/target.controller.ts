import { Request, Response, NextFunction } from 'express';
import { targetService } from '../services/target.service';

export class TargetController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const target = await targetService.createTarget(
        req.user!,
        req.params.projectId,
        req.body
      );
      res.status(201).json({ target });
    } catch (err) {
      next(err);
    }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 25;
      const result = await targetService.listTargets(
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
      const target = await targetService.getTarget(req.user!, req.params.id);
      res.json({ target });
    } catch (err) {
      next(err);
    }
  }

  async updateAuthorization(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const target = await targetService.updateAuthorization(
        req.user!,
        req.params.id,
        req.body
      );
      res.json({ target });
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const target = await targetService.updateTarget(
        req.user!,
        req.params.id,
        req.body
      );
      res.json({ target });
    } catch (err) {
      next(err);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await targetService.deleteTarget(req.user!, req.params.id);
      res.json({ success: true, message: 'Target removed successfully' });
    } catch (err) {
      next(err);
    }
  }
}

export const targetController = new TargetController();
