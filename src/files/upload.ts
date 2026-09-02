import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { Request } from 'express';
import { env } from '../config/env';

const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/gif': '.gif',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
  'text/plain': '.txt',
  'application/json': '.json',
};

// Ensure uploads folder exists safely
const uploadDirectory = path.resolve(process.cwd(), env.UPLOAD_DIR);
if (!fs.existsSync(uploadDirectory)) {
  try {
    fs.mkdirSync(uploadDirectory, { recursive: true });
  } catch {}
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },
  filename: (req, file, cb) => {
    // Never trust client filename! Generate random UUID storage key
    const ext = ALLOWED_MIME_TYPES[file.mimetype] || '.bin';
    const storageKey = `${crypto.randomUUID()}${ext}`;
    cb(null, storageKey);
  },
});

function fileFilter(req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) {
  // Disallow executable extensions or unknown MIME types
  const lowerMime = file.mimetype.toLowerCase();
  if (!ALLOWED_MIME_TYPES[lowerMime]) {
    return cb(
      new Error(`Prohibited file type: ${file.mimetype}. Allowed types are images, PDF, plain text, and JSON.`)
    );
  }

  // Double check file extension from original name does not contain traversal
  const rawExt = path.extname(file.originalname).toLowerCase();
  const dangerousExts = ['.exe', '.sh', '.bat', '.cmd', '.php', '.phtml', '.py', '.js', '.ts', '.vbs', '.dll'];
  if (dangerousExts.includes(rawExt)) {
    return cb(new Error(`Executable or script files are strictly prohibited.`));
  }

  cb(null, true);
}

export const evidenceUploadMiddleware = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 1,
  },
  fileFilter: fileFilter as any,
});

export function computeFileSha256(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (data) => hash.update(data));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', (err) => reject(err));
  });
}

export function isPathInsideUploadDir(targetPath: string): boolean {
  const safeDir = path.resolve(uploadDirectory);
  const resolved = path.resolve(targetPath);
  return resolved.startsWith(safeDir);
}
