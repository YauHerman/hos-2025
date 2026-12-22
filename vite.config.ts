import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const CAMERA_ANGLES_FILE = path.resolve(process.cwd(), 'renders', 'camera-angles.json');

function cameraAnglesSyncPlugin(): Plugin {
  return {
    name: 'camera-angles-sync',
    configureServer(server) {
      server.middlewares.use('/__camera-angles', (req, res, next) => {
        if (req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json');
          try {
            if (fs.existsSync(CAMERA_ANGLES_FILE)) {
              res.end(fs.readFileSync(CAMERA_ANGLES_FILE, 'utf8'));
            } else {
              res.end('{}');
            }
          } catch {
            res.statusCode = 500;
            res.end(JSON.stringify({ ok: false }));
          }
          return;
        }

        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => {
            body += String(chunk);
          });
          req.on('end', () => {
            try {
              const payload = JSON.parse(body) as {
                planId?: string;
                angles?: unknown;
                updatedAt?: string;
              };
              if (
                (payload.planId !== 'planA' &&
                  payload.planId !== 'planB' &&
                  payload.planId !== 'planC') ||
                !Array.isArray(payload.angles)
              ) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ ok: false, error: 'Invalid payload' }));
                return;
              }
              let existing: Record<string, unknown> = {};
              if (fs.existsSync(CAMERA_ANGLES_FILE)) {
                try {
                  existing = JSON.parse(fs.readFileSync(CAMERA_ANGLES_FILE, 'utf8')) ?? {};
                } catch {
                  existing = {};
                }
              }
              existing[payload.planId] = {
                updatedAt: payload.updatedAt ?? new Date().toISOString(),
                angles: payload.angles,
              };
              fs.mkdirSync(path.dirname(CAMERA_ANGLES_FILE), { recursive: true });
              fs.writeFileSync(CAMERA_ANGLES_FILE, JSON.stringify(existing, null, 2), 'utf8');
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ ok: true }));
            } catch {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ ok: false, error: 'Malformed JSON' }));
            }
          });
          return;
        }

        next();
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), cameraAnglesSyncPlugin()],
  server: {
    port: 5173,
    host: '127.0.0.1',
  },
});
