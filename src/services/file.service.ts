import { FileAsset, AuditOutcome } from '@prisma/client';
import path from 'path';
import fs from 'fs';
import { fileRepository } from '../repositories/file.repository';
import { projectService } from './project.service';
import { auditRepository } from '../repositories/audit.repository';
import { computeFileSha256, isPathInsideUploadDir } from '../files/upload';
import { AuthenticatedUser } from '../types';
import { env } from '../config/env';

export class FileService {
  async saveUploadedAsset(
    user: AuthenticatedUser,
    projectId: string,
    file: Express.Multer.File
  ): Promise<FileAsset> {
    const project = await projectService.getProject(user, projectId);

    const fullPath = file.path;
    const sha256 = await computeFileSha256(fullPath);

    const asset = await fileRepository.create({
      projectId: project.id,
      uploadedById: user.id,
      originalFilename: path.basename(file.originalname),
      storageKey: file.filename,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      sha256Hash: sha256,
    });

    await auditRepository.log({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'file:upload',
      resourceType: 'FileAsset',
      resourceId: asset.id,
      outcome: AuditOutcome.SUCCESS,
      metadata: {
        projectId: project.id,
        filename: asset.originalFilename,
        sizeBytes: asset.sizeBytes,
        sha256Hash: asset.sha256Hash,
      },
    });

    return asset;
  }

  async getFileAsset(
    user: AuthenticatedUser,
    assetId: string
  ): Promise<{ asset: FileAsset; absolutePath: string }> {
    const asset = await fileRepository.findById(assetId);
    if (!asset) {
      throw new Error('FILE_NOT_FOUND');
    }

    // Verify project access
    await projectService.getProject(user, asset.projectId);

    const uploadDir = path.resolve(process.cwd(), env.UPLOAD_DIR);
    const absolutePath = path.resolve(uploadDir, asset.storageKey);

    // Path traversal verification
    if (!isPathInsideUploadDir(absolutePath) || !fs.existsSync(absolutePath)) {
      throw new Error('FILE_NOT_FOUND');
    }

    return { asset, absolutePath };
  }

  async listAssets(user: AuthenticatedUser, projectId: string): Promise<FileAsset[]> {
    await projectService.getProject(user, projectId);
    return fileRepository.listByProject(projectId);
  }

  async deleteAsset(user: AuthenticatedUser, assetId: string): Promise<void> {
    const { asset, absolutePath } = await this.getFileAsset(user, assetId);

    // Safely remove from filesystem
    try {
      if (isPathInsideUploadDir(absolutePath) && fs.existsSync(absolutePath)) {
        fs.unlinkSync(absolutePath);
      }
    } catch {}

    await fileRepository.delete(asset.id);

    await auditRepository.log({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'file:delete',
      resourceType: 'FileAsset',
      resourceId: asset.id,
      outcome: AuditOutcome.SUCCESS,
      metadata: {
        projectId: asset.projectId,
        originalFilename: asset.originalFilename,
      },
    });
  }
}

export const fileService = new FileService();
