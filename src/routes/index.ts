import { Router } from 'express';
import { authRoutes } from './auth.routes';
import { projectRoutes } from './project.routes';
import { targetRoutes } from './target.routes';
import { securityTestRoutes } from './security-test.routes';
import { testRunRoutes } from './test-run.routes';
import { findingRoutes } from './finding.routes';
import { reportRoutes } from './report.routes';
import { auditRoutes } from './audit.routes';
import { fileRoutes } from './file.routes';
import { isDatabaseConnected } from '../database/prisma';

const router = Router();

// Health Check Endpoint
router.get('/health', (req, res) => {
  const connected = isDatabaseConnected();
  res.json({
    status: connected ? 'healthy' : (process.env.NODE_ENV === 'production' ? 'unhealthy' : 'degraded'),
    timestamp: new Date().toISOString(),
    database: {
      connected,
      mode: connected ? 'postgresql' : 'in_memory_ephemeral',
      warning: connected ? undefined : 'Running in ephemeral in-memory storage mode (intended for test/dev only)',
    },
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
  });
});

// Mount Subrouters
router.use('/auth', authRoutes);
router.use('/projects', projectRoutes);
router.use('/targets', targetRoutes);
router.use('/security-tests', securityTestRoutes);
router.use('/test-runs', testRunRoutes);
router.use('/findings', findingRoutes);
router.use('/reports', reportRoutes);
router.use('/audit-logs', auditRoutes);
router.use('/files', fileRoutes);

// Safe Lab Target Simulation Endpoint (Designed for ethical lab testing of WSTG checks)
router.all('/lab/target-app*', (req, res) => {
  // Set some intentional lab indicators for security auditing demonstrations
  res.setHeader('Server', 'Apache/2.4.41 (Ubuntu)');
  res.setHeader('X-Powered-By', 'Express/4.18.2');
  res.cookie('lab_session', 'demo_session_token_12345', {
    // Missing HttpOnly on purpose for lab demonstration
    secure: false,
  });

  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'GET, POST, OPTIONS, TRACE');
    res.status(200).send();
    return;
  }

  if (req.method === 'TRACE') {
    res.status(200).send(`TRACE ${req.url} HTTP/1.1\r\nHost: localhost:3000\r\nX-Lab-Trace-Probe: SecurityVerificationToken\r\n\r\n`);
    return;
  }

  if (req.path.includes('.env')) {
    res.status(200).type('text/plain').send('APP_NAME=VulnerableLab\nDB_PASSWORD=secret_insecure_123\n');
    return;
  }

  if (req.path.includes('.git/HEAD')) {
    res.status(200).type('text/plain').send('ref: refs/heads/main\n');
    return;
  }

  // Permissive CORS demonstration on evil origin
  const origin = req.headers.origin;
  if (origin === 'https://evil-attacker.example.com') {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }

  res.json({
    status: 'online',
    message: 'Authorized Web Application Security Lab Target Node',
    receivedMethod: req.method,
    url: req.originalUrl,
  });
});

export const apiRouter = router;
