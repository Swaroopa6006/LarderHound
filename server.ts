import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from './server/config/env.ts';
import { initDatabase } from './server/db/store.ts';
import adminRoutes from './server/routes/admin.ts';
import authRoutes from './server/routes/auth.ts';
import dogsRoutes from './server/routes/dogs.ts';
import ordersRoutes from './server/routes/orders.ts';
import plansRoutes from './server/routes/plans.ts';
import recipesRoutes from './server/routes/recipes.ts';
import subscriptionsRoutes from './server/routes/subscriptions.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const dbStatus = await initDatabase();

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  // Security headers + strict origin-matched CORS (for separate Vercel frontend -> Render backend)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    const reqOrigin = typeof req.headers.origin === 'string' ? req.headers.origin.replace(/\/+$/, '') : '';
    if (reqOrigin && env.frontendOrigins.includes(reqOrigin)) {
      res.setHeader('Access-Control-Allow-Origin', reqOrigin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }

    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, database: dbStatus.engine });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/recipes', recipesRoutes);
  app.use('/api/plans', plansRoutes);
  app.use('/api/dogs', dogsRoutes);
  app.use('/api/subscriptions', subscriptionsRoutes);
  app.use('/api/orders', ordersRoutes);

  // Explicit API 404 handler
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Express error boundary
  app.use(
    (
      err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      console.error('Unhandled API error:', err);
      res.status(500).json({ error: 'An unexpected server error occurred.' });
    }
  );

  app.get('/downloads/:filename', (req, res, next) => {
    const safeName = path.basename(req.params.filename || '');
    if (!/^[a-zA-Z0-9._-]+\.(pdf|docx)$/.test(safeName)) {
      next();
      return;
    }
    const candidate = path.resolve(__dirname, 'public', 'downloads', safeName);
    if (fs.existsSync(candidate)) {
      res.download(candidate, safeName);
      return;
    }
    next();
  });

  const distPath = path.resolve(__dirname, 'dist');
  const hasBuiltFrontend = env.serveStatic && fs.existsSync(path.join(distPath, 'index.html'));

  if (env.nodeEnv !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (hasBuiltFrontend) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.json({
        ok: true,
        service: 'Larder & Hound API',
        health: '/api/health',
      });
    });
  }

  app.listen(env.port, '0.0.0.0', () => {
    console.log(`Larder & Hound server running on http://0.0.0.0:${env.port} (${dbStatus.engine})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
