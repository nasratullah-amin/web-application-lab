import express from 'express';
import path from 'path';
import cookieParser from 'cookie-parser';
import { createServer as createViteServer } from 'vite';
import { env } from './src/config/env';
import { corsMiddleware } from './src/middleware/cors.middleware';
import { securityHeadersMiddleware } from './src/middleware/security-headers.middleware';
import { errorHandler } from './src/middleware/error.middleware';
import { apiRouter } from './src/routes';
import { connectDatabase } from './src/database/prisma';

export async function createApp() {
  const app = express();

  // Basic request parsing
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // CORS and Security Headers
  app.use(corsMiddleware);
  app.use(securityHeadersMiddleware);

  // Mount API Endpoints FIRST
  app.use('/api', apiRouter);

  // Centralized Error Handling for API routes
  app.use(errorHandler);

  return app;
}

async function startServer() {
  // Connect database or fallback to memory
  await connectDatabase();

  const app = await createApp();
  const PORT = 3000;

  // Vite middleware in dev, static files in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[WebAppSecLab] Server running on http://0.0.0.0:${PORT}`);
  });
}

// Start if run directly
if (process.env.NODE_ENV !== 'test') {
  startServer().catch((err) => {
    console.error('[Server Boot Failure]:', err);
  });
}
