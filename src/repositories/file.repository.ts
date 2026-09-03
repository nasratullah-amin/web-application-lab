import { FileAsset } from '@prisma/client';
import { getPrismaClient, isDatabaseConnected } from '../database/prisma';
import { memoryDb } from './store';
import crypto from 'crypto';

export class FileRepository {
  async create(data: {
    projectId: string;
    uploadedById: string;
    originalFilename: string;
    storageKey: string;
    mimeType: string;
    sizeBytes: number;
    sha256Hash: string;
  }): Promise<FileAsset> {
    const id = crypto.randomUUID();
    const asset: FileAsset = {
      id,
      projectId: data.projectId,
      uploadedById: data.uploadedById,
      originalFilename: data.originalFilename,
      storageKey: data.storageKey,
      mimeType: data.mimeType,
      sizeBytes: data.sizeBytes,
      sha256Hash: data.sha256Hash,
      createdAt: new Date(),
    };

    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().fileAsset.create({
          data,
        });
      } catch {
        // Fallback
      }
    }

    memoryDb.fileAssets.set(asset.id, asset);
    return asset;
  }

  async findById(id: string): Promise<FileAsset | null> {
    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().fileAsset.findUnique({
          where: { id },
        });
      } catch {
        // Fallback
      }
    }
    return memoryDb.fileAssets.get(id) || null;
  }

  async findByStorageKey(storageKey: string): Promise<FileAsset | null> {
    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().fileAsset.findUnique({
          where: { storageKey },
        });
      } catch {
        // Fallback
      }
    }
    for (const asset of memoryDb.fileAssets.values()) {
      if (asset.storageKey === storageKey) return asset;
    }
    return null;
  }

  async listByProject(projectId: string): Promise<FileAsset[]> {
    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().fileAsset.findMany({
          where: { projectId },
          orderBy: { createdAt: 'desc' },
        });
      } catch {
        // Fallback
      }
    }
    return Array.from(memoryDb.fileAssets.values())
      .filter((f) => f.projectId === projectId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async delete(id: string): Promise<boolean> {
    if (isDatabaseConnected()) {
      try {
        await getPrismaClient().fileAsset.delete({
          where: { id },
        });
        return true;
      } catch {
        // Fallback
      }
    }
    return memoryDb.fileAssets.delete(id);
  }
}

export const fileRepository = new FileRepository();
