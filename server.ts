import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isValidPassId, OneTimePassStore, validateCreatePassInput } from './src/utils/passesStore.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const passStore = new OneTimePassStore();

// Simple per-IP sliding-window rate limiter to protect pass creation & claiming
const rateBuckets = new Map<string, number[]>();
function isRateLimited(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return false;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Create a new one-time / expiring 2FA pass (secret stays strictly on server)
  app.post('/api/passes', (req, res) => {
    const ip = req.ip || 'unknown';
    if (isRateLimited(`create:${ip}`, 30, 60_000)) {
      res.status(429).json({ error: 'Too many links created recently. Please wait a minute.' });
      return;
    }

    const validated = validateCreatePassInput(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const { pass, ownerToken } = passStore.create(validated.data);
    res.status(201).json({
      pass,
      ownerToken,
    });
  });

  // Read public metadata for a pass (does NOT consume a use, so chat link previews stay safe)
  app.get('/api/passes/:id', (req, res) => {
    const { id } = req.params;
    if (!isValidPassId(id)) {
      res.status(404).json({ error: 'One-time 2FA link not found.' });
      return;
    }
    const info = passStore.getPublicInfo(id);
    if (!info) {
      res.status(404).json({ error: 'One-time 2FA link not found or expired.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json({ pass: info });
  });

  // Claim a one-time 2FA code (consumes 1 use and returns ONLY the current 6/8-digit code)
  app.post('/api/passes/:id/claim', async (req, res) => {
    const ip = req.ip || 'unknown';
    if (isRateLimited(`claim:${ip}`, 30, 60_000)) {
      res.status(429).json({ error: 'Too many code requests. Please wait a moment.' });
      return;
    }

    const { id } = req.params;
    const result = await passStore.claim(id);
    res.setHeader('Cache-Control', 'no-store');

    if (!result.ok) {
      const status = result.code === 'not_found' ? 404 : 410;
      res.status(status).json({ code: result.code, error: result.message });
      return;
    }

    res.json({ claimed: result.data });
  });

  // Revoke a pass using the creator's Bearer ownerToken
  app.delete('/api/passes/:id', (req, res) => {
    const authHeader = req.headers.authorization ?? '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const result = passStore.revoke(req.params.id, token);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ revoked: true });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Keypulse server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
