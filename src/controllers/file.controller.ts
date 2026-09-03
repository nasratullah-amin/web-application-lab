import { Request, Response, NextFunction } from 'express';
import { fileService } from '../services/file.service';
import fs from 'fs';

export class FileController {
  async upload(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.file) {
        res.status(400).json({ error: { code: 'NO_FILE', message: 'No file was uploaded' } });
        return;
      }

      const asset = await fileService.saveUploadedAsset(
        req.user!,
        req.params.projectId,
        req.file
      );

      res.status(201).json({ asset });
    } catch (err) {
      next(err);
    }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const assets = await fileService.listAssets(req.user!, req.params.projectId);
      res.json({ assets });
    } catch (err) {
      next(err);
    }
  }

  async download(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { asset, absolutePath } = await fileService.getFileAsset(req.user!, req.params.id);

      // Safe download headers to prevent inline browser execution of untrusted files
      res.setHeader('Content-Type', asset.mimeType || 'application/octet-stream');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${encodeURIComponent(asset.originalFilename)}"`
      );
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'");

      const fileStream = fs.createReadStream(absolutePath);
      fileStream.pipe(res);
    } catch (err) {
      next(err);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await fileService.deleteAsset(req.user!, req.params.id);
      res.json({ success: true, message: 'Evidence file deleted successfully' });
    } catch (err) {
      next(err);
    }
  }
}

export const fileController = new FileController();
