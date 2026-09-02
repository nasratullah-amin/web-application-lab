import { describe, it, expect, beforeEach } from 'vitest';
import path from 'path';
import fs from 'fs';
import { isPathInsideUploadDir, computeFileSha256 } from '../src/files/upload';
import { fileService } from '../src/services/file.service';
import { projectService } from '../src/services/project.service';
import { seedInMemoryDb } from '../src/repositories/store';
import { AuthenticatedUser } from '../src/types';
import { getPermissionsForRole } from '../src/config/roles';
import { Role, UserStatus } from '@prisma/client';

describe('File Upload & Storage Security', () => {
  const aliceUser: AuthenticatedUser = {
    id: 'u-alice-files-0001',
    email: 'alice@lab.internal',
    displayName: 'Alice Lead',
    role: Role.RESEARCHER,
    status: UserStatus.ACTIVE,
    permissions: getPermissionsForRole(Role.RESEARCHER),
  };

  const bobUser: AuthenticatedUser = {
    id: 'u-bob-files-0002',
    email: 'bob@lab.internal',
    displayName: 'Bob Researcher',
    role: Role.RESEARCHER,
    status: UserStatus.ACTIVE,
    permissions: getPermissionsForRole(Role.RESEARCHER),
  };

  beforeEach(() => {
    seedInMemoryDb();
  });

  describe('Path Traversal & Directory Containment', () => {
    it('detects and blocks path traversal sequences attempting to escape upload root', () => {
      const cwd = process.cwd();
      const validUploadFile = path.resolve(cwd, 'uploads', 'valid-evidence.png');
      expect(isPathInsideUploadDir(validUploadFile)).toBe(true);

      const maliciousEscapes = [
        path.resolve(cwd, 'uploads', '..', '..', 'etc', 'passwd'),
        path.resolve(cwd, 'uploads', '..', 'server.ts'),
        path.resolve(cwd, 'uploads', '..', '.env'),
        path.resolve('/etc/shadow'),
      ];

      for (const escapePath of maliciousEscapes) {
        expect(isPathInsideUploadDir(escapePath)).toBe(false);
      }
    });

    it('computes cryptographically secure SHA-256 integrity hash for evidence', async () => {
      const tempFilePath = path.resolve(process.cwd(), 'uploads', 'test-sha256-evidence.txt');
      fs.mkdirSync(path.dirname(tempFilePath), { recursive: true });
      fs.writeFileSync(tempFilePath, 'Evidence data integrity test content', 'utf8');

      try {
        const hash = await computeFileSha256(tempFilePath);
        expect(hash).toHaveLength(64);
        expect(hash).toMatch(/^[a-f0-9]{64}$/);
      } finally {
        if (fs.existsSync(tempFilePath)) {
          fs.unlinkSync(tempFilePath);
        }
      }
    });
  });

  describe('File Asset Access Control (IDOR / BOLA Prevention)', () => {
    it('prevents unauthorized users from downloading file assets from other projects', async () => {
      const aliceProject = await projectService.createProject(aliceUser, {
        name: "Alice's Secret Evidence Scope",
      });

      // Create a temporary mock file on disk
      const tempStorageKey = 'mock-asset-key-12345.png';
      const tempPath = path.resolve(process.cwd(), 'uploads', tempStorageKey);
      fs.mkdirSync(path.dirname(tempPath), { recursive: true });
      fs.writeFileSync(tempPath, 'fake PNG content');

      const fileRepo = (await import('../src/repositories/file.repository')).fileRepository;
      const asset = await fileRepo.create({
        projectId: aliceProject.id,
        uploadedById: aliceUser.id,
        originalFilename: 'secret-poc.png',
        storageKey: tempStorageKey,
        mimeType: 'image/png',
        sizeBytes: 16,
        sha256Hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      });

      try {
        // Alice can access her project file
        const aliceAccess = await fileService.getFileAsset(aliceUser, asset.id);
        expect(aliceAccess.asset.id).toBe(asset.id);

        // Bob cannot access Alice's file (BOLA prevented)
        await expect(fileService.getFileAsset(bobUser, asset.id)).rejects.toThrow(
          'FORBIDDEN_PROJECT_ACCESS'
        );
      } finally {
        if (fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      }
    });
  });
});
