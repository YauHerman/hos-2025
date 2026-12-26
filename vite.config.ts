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

const FLOOR_PLAN_FILES = new Map<string, string>([
  ['flat15-floorplan.png', 'image/png'],
  ['flat15-floorplan.svg', 'image/svg+xml; charset=utf-8'],
  ['flat15-floorplan-planA.png', 'image/png'],
  ['flat15-floorplan-planA.svg', 'image/svg+xml; charset=utf-8'],
  ['flat15-floorplan-planB.png', 'image/png'],
  ['flat15-floorplan-planB.svg', 'image/svg+xml; charset=utf-8'],
  ['flat15-floorplan-planC.png', 'image/png'],
  ['flat15-floorplan-planC.svg', 'image/svg+xml; charset=utf-8'],
  ['flat15-elevation-display-bike.png', 'image/png'],
  ['flat15-elevation-display-bike.svg', 'image/svg+xml; charset=utf-8'],
  ['flat15-elevation-display-bike-planA.png', 'image/png'],
  ['flat15-elevation-display-bike-planA.svg', 'image/svg+xml; charset=utf-8'],
  ['flat15-elevation-display-bike-planC.png', 'image/png'],
  ['flat15-elevation-display-bike-planC.svg', 'image/svg+xml; charset=utf-8'],
  ['flat15-elevation-tv.png', 'image/png'],
  ['flat15-elevation-tv.svg', 'image/svg+xml; charset=utf-8'],
  ['flat15-elevation-tv-planA.png', 'image/png'],
  ['flat15-elevation-tv-planA.svg', 'image/svg+xml; charset=utf-8'],
  ['flat15-elevation-tv-planC.png', 'image/png'],
  ['flat15-elevation-tv-planC.svg', 'image/svg+xml; charset=utf-8'],
  ['flat15-original-overlay.png', 'image/png'],
]);

function attachFloorPlanMiddleware(middlewares: {
  use: (fn: (req: { method?: string; url?: string }, res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b?: Buffer) => void }, next: () => void) => void) => void;
}) {
  middlewares.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }
    const rawPath = (req.url ?? '').split('?')[0];
    const baseName = path.posix.basename(rawPath);
    const contentType = FLOOR_PLAN_FILES.get(baseName);
    if (!contentType) {
      next();
      return;
    }
    const filePath = path.resolve(process.cwd(), 'public', baseName);
    if (!fs.existsSync(filePath)) {
      next();
      return;
    }
    try {
      res.statusCode = 200;
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'no-cache');
      if (req.method === 'HEAD') {
        res.end();
      } else {
        res.end(fs.readFileSync(filePath));
      }
    } catch {
      next();
    }
  });
}

function serveFloorPlansPlugin(): Plugin {
  return {
    name: 'serve-floor-plans',
    configureServer(server) {
      attachFloorPlanMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachFloorPlanMiddleware(server.middlewares);
    },
  };
}

const BLENDER_EXPORTS_DIR = path.resolve(process.cwd(), 'blender', 'exports');

function isValidPlanId(raw: string | null): raw is 'planA' | 'planB' | 'planC' {
  return raw === 'planA' || raw === 'planB' || raw === 'planC';
}

function blenderExportPlugin(): Plugin {
  return {
    name: 'blender-export-sync',
    configureServer(server) {
      server.middlewares.use('/__export-glb', (req, res, next) => {
        if (req.method !== 'POST') {
          next();
          return;
        }
        const parsed = new URL(req.url ?? '', 'http://localhost');
        const plan = parsed.searchParams.get('plan');
        if (!isValidPlanId(plan)) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Invalid plan id' }));
          return;
        }
        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer | string) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });
        req.on('end', () => {
          try {
            const data = Buffer.concat(chunks);
            fs.mkdirSync(BLENDER_EXPORTS_DIR, { recursive: true });
            const filename = `wuihei-flat15-${plan}.glb`;
            const targetPath = path.join(BLENDER_EXPORTS_DIR, filename);
            const tmpPath = `${targetPath}.tmp`;
            fs.writeFileSync(tmpPath, data);
            fs.renameSync(tmpPath, targetPath);
            console.log(`[export-glb] OK blender/exports/${filename} (${data.length} bytes)`);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true, path: `blender/exports/${filename}`, bytes: data.length }));
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, error: String(err) }));
          }
        });
      });

      server.middlewares.use('/__export-cameras', (req, res, next) => {
        if (req.method !== 'POST') {
          next();
          return;
        }
        const parsed = new URL(req.url ?? '', 'http://localhost');
        const plan = parsed.searchParams.get('plan');
        if (!isValidPlanId(plan)) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Invalid plan id' }));
          return;
        }
        let body = '';
        req.on('data', (chunk) => {
          body += String(chunk);
        });
        req.on('end', () => {
          try {
            const jsonObj = JSON.parse(body);
            fs.mkdirSync(BLENDER_EXPORTS_DIR, { recursive: true });
            const filename = `cameras-${plan}.json`;
            fs.writeFileSync(path.join(BLENDER_EXPORTS_DIR, filename), JSON.stringify(jsonObj, null, 2), 'utf8');
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true, path: `blender/exports/${filename}` }));
          } catch (err) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, error: String(err) }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), cameraAnglesSyncPlugin(), serveFloorPlansPlugin(), blenderExportPlugin()],
  server: {
    port: 5173,
    host: true,
    watch: {
      ignored: ['**/blender/**', '**/renders/**'],
    },
  },
  preview: {
    port: 4173,
    host: true,
  },
});
