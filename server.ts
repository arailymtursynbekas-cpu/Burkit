import 'dotenv/config';
import http from 'http';
import path from 'path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { createApiApp } from './server/createApiApp';
import { createFsStorage } from './server/storage';

const PORT = Number(process.env.PORT) || 3000;
const STORE_DIR = path.resolve(process.cwd(), '.data');
const ASSETS_DIR = path.resolve(process.cwd(), 'public', 'assets', 'aistudio');

async function startServer(): Promise<void> {
  const app = createApiApp({
    storage: createFsStorage(STORE_DIR),
    pdfMode: 'fs',
    assetsDir: ASSETS_DIR,
  });

  // Prevent unauthenticated or direct PDF bypass via public static path
  app.use('/assets/aistudio', (req: Request, res: Response, next: NextFunction) => {
    if (req.path.toLowerCase().endsWith('.pdf')) {
      res.status(403).json({ error: 'Direct PDF download is restricted.' });
      return;
    }
    next();
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found' });
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
