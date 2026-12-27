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

const RENDERS_CYCLES_DIR = path.resolve(process.cwd(), 'renders', 'cycles');
const VIRTUAL_BLENDER_RENDERS_ID = 'virtual:blender-renders';
const RESOLVED_VIRTUAL_BLENDER_RENDERS_ID = '\0virtual:blender-renders';

const KNOWN_CYCLE_RENDERS: Record<
  string,
  { id: string; zhLabel: string; enLabel: string; order: number }
> = {
  'render-01-living-dining.png': {
    id: 'living',
    zhLabel: '客／飯廳',
    enLabel: 'Living / Dining',
    order: 1,
  },
  'render-02-foyer-entrance.png': {
    id: 'entrance',
    zhLabel: '玄關／入口',
    enLabel: 'Foyer / Entrance',
    order: 2,
  },
  'render-03-bedroom3-master.png': {
    id: 'bedroom3',
    zhLabel: '睡房 3',
    enLabel: 'Bedroom 3',
    order: 3,
  },
  'render-04-bedroom1-loft.png': {
    id: 'bedroom1',
    zhLabel: '睡房 1（高架床）',
    enLabel: 'Bedroom 1 (Loft)',
    order: 4,
  },
  'render-05-kitchen.png': {
    id: 'kitchen',
    zhLabel: '廚房',
    enLabel: 'Kitchen',
    order: 5,
  },
  'render-06-bathroom.png': {
    id: 'bathroom',
    zhLabel: '浴室',
    enLabel: 'Bathroom',
    order: 6,
  },
  'render-07-bedroom2.png': {
    id: 'bedroom2',
    zhLabel: '睡房 2',
    enLabel: 'Bedroom 2',
    order: 7,
  },
  'render-08-living-to-display.png': {
    id: 'living-to-display',
    zhLabel: '客廳望飾櫃',
    enLabel: 'Living to Display',
    order: 8,
  },
};

const EN_TO_ZH_RENDER_LABEL: Record<string, string> = {
  'Living / Dining': '客／飯廳',
  'Foyer / Entrance': '玄關／入口',
  'Bedroom 3': '睡房 3',
  'Bedroom 1 (Loft)': '睡房 1（高架床）',
  Kitchen: '廚房',
  Bathroom: '浴室',
  'Bedroom 2': '睡房 2',
  'Living to Display': '客廳望飾櫃',
  'Bedroom 2 Bed': '睡房 2 床位',
  'Bedroom 3 Bed': '睡房 3 床位',
};

function slugifyAngleId(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'view'
  );
}

function readPngDimensions(filePath: string): { width?: number; height?: number } {
  let fd: number | undefined;
  try {
    fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(24);
    const bytesRead = fs.readSync(fd, buf, 0, 24, 0);
    if (bytesRead < 24) return {};
    // Verify PNG signature and IHDR chunk
    const isPng =
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a;
    if (!isPng || buf.toString('ascii', 12, 16) !== 'IHDR') return {};
    return {
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
    };
  } catch {
    return {};
  } finally {
    if (fd !== undefined) {
      try {
        fs.closeSync(fd);
      } catch {
        // Ignore close errors
      }
    }
  }
}

interface ScannedCameraAngle {
  id?: string;
  label?: string;
  posMm?: [number, number, number];
  lookMm?: [number, number, number];
  fov?: number;
}

interface ScannedBlenderRenderItem {
  id: string;
  planId: 'planA' | 'planB' | 'planC';
  filename: string;
  relativePath: string;
  label: string;
  enLabel: string;
  order: number;
  width?: number;
  height?: number;
  sizeBytes: number;
  updatedAt: string;
  posMm?: [number, number, number];
  lookMm?: [number, number, number];
  fov?: number;
}

function isTriplet(v: unknown): v is [number, number, number] {
  return (
    Array.isArray(v) &&
    v.length === 3 &&
    v.every((n) => typeof n === 'number' && Number.isFinite(n))
  );
}

function scanBlenderRenders(): Record<'planA' | 'planB' | 'planC', ScannedBlenderRenderItem[]> {
  const result: Record<'planA' | 'planB' | 'planC', ScannedBlenderRenderItem[]> = {
    planA: [],
    planB: [],
    planC: [],
  };

  for (const planId of ['planA', 'planB', 'planC'] as const) {
    const camMetaBySlug = new Map<string, { angle: ScannedCameraAngle; index: number }>();
    const camJsonPath = path.join(BLENDER_EXPORTS_DIR, `cameras-${planId}.json`);
    if (fs.existsSync(camJsonPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(camJsonPath, 'utf8')) as {
          angles?: ScannedCameraAngle[];
        };
        if (Array.isArray(parsed.angles)) {
          parsed.angles.forEach((angle, index) => {
            const slug = slugifyAngleId(String(angle.id || angle.label || ''));
            if (slug) {
              camMetaBySlug.set(slug, { angle, index });
            }
          });
        }
      } catch {
        // Ignore malformed camera json
      }
    }

    const planDir = path.join(RENDERS_CYCLES_DIR, planId);
    if (!fs.existsSync(planDir)) continue;

    const files = fs
      .readdirSync(planDir)
      .filter((f) => /\.png$/i.test(f));

    for (const filename of files) {
      const fullPath = path.join(planDir, filename);
      let stat: fs.Stats;
      try {
        stat = fs.statSync(fullPath);
        if (!stat.isFile()) continue;
      } catch {
        continue;
      }

      const known = KNOWN_CYCLE_RENDERS[filename];
      const customMatch = filename.match(/^render-custom-(.+)\.png$/i);
      const customSlug = customMatch ? slugifyAngleId(customMatch[1]) : undefined;
      const lookupSlug = known ? known.id : customSlug;
      const camMatch = lookupSlug ? camMetaBySlug.get(lookupSlug) : undefined;

      const id =
        known?.id ??
        (camMatch?.angle.id ? String(camMatch.angle.id) : customSlug) ??
        slugifyAngleId(filename.replace(/\.png$/i, ''));
      const enLabel =
        (camMatch?.angle.label ? String(camMatch.angle.label) : undefined) ??
        known?.enLabel ??
        id;
      const label = EN_TO_ZH_RENDER_LABEL[enLabel] ?? known?.zhLabel ?? enLabel;
      const order = known?.order ?? (camMatch !== undefined ? 100 + camMatch.index : 999);
      const dims = readPngDimensions(fullPath);

      const item: ScannedBlenderRenderItem = {
        id,
        planId,
        filename,
        relativePath: `renders/cycles/${planId}/${filename}`,
        label,
        enLabel,
        order,
        width: dims.width,
        height: dims.height,
        sizeBytes: stat.size,
        updatedAt: stat.mtime.toISOString(),
      };

      if (camMatch?.angle) {
        if (isTriplet(camMatch.angle.posMm)) item.posMm = camMatch.angle.posMm;
        if (isTriplet(camMatch.angle.lookMm)) item.lookMm = camMatch.angle.lookMm;
        if (typeof camMatch.angle.fov === 'number' && Number.isFinite(camMatch.angle.fov)) {
          item.fov = camMatch.angle.fov;
        }
      }

      result[planId].push(item);
    }

    result[planId].sort((a, b) => a.order - b.order || a.filename.localeCompare(b.filename));
  }

  return result;
}

function attachBlenderRendersMiddleware(middlewares: {
  use: (
    fn: (
      req: { method?: string; url?: string },
      res: {
        statusCode: number;
        setHeader: (k: string, v: string) => void;
        end: (b?: Buffer) => void;
      },
      next: () => void
    ) => void
  ) => void;
}) {
  middlewares.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }
    const rawPath = (req.url ?? '').split('?')[0];
    const match = rawPath.match(/\/renders\/cycles\/(planA|planB|planC)\/([^/]+\.png)$/i);
    if (!match) {
      next();
      return;
    }
    const planId = match[1];
    let decodedName = match[2];
    try {
      decodedName = decodeURIComponent(match[2]);
    } catch {
      // Keep raw segment if decoding fails
    }
    const baseName = path.posix.basename(decodedName);
    const filePath = path.join(RENDERS_CYCLES_DIR, planId, baseName);
    if (!fs.existsSync(filePath)) {
      next();
      return;
    }
    try {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'image/png');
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

function blenderRendersPlugin(): Plugin {
  return {
    name: 'blender-renders-gallery',
    resolveId(id) {
      if (id === VIRTUAL_BLENDER_RENDERS_ID) {
        return RESOLVED_VIRTUAL_BLENDER_RENDERS_ID;
      }
      return null;
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_BLENDER_RENDERS_ID) {
        const manifest = scanBlenderRenders();
        return `export const BLENDER_RENDERS_BY_PLAN = ${JSON.stringify(manifest, null, 2)};`;
      }
      return null;
    },
    configureServer(server) {
      attachBlenderRendersMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachBlenderRendersMiddleware(server.middlewares);
    },
    writeBundle(options) {
      const outDir = options.dir
        ? path.resolve(options.dir)
        : path.resolve(process.cwd(), 'dist');
      for (const planId of ['planA', 'planB', 'planC'] as const) {
        const srcDir = path.join(RENDERS_CYCLES_DIR, planId);
        if (!fs.existsSync(srcDir)) continue;
        const files = fs.readdirSync(srcDir).filter((f) => /\.png$/i.test(f));
        if (files.length === 0) continue;
        const destDir = path.join(outDir, 'renders', 'cycles', planId);
        fs.mkdirSync(destDir, { recursive: true });
        for (const filename of files) {
          const srcFile = path.join(srcDir, filename);
          if (fs.statSync(srcFile).isFile()) {
            fs.copyFileSync(srcFile, path.join(destDir, filename));
          }
        }
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    cameraAnglesSyncPlugin(),
    serveFloorPlansPlugin(),
    blenderExportPlugin(),
    blenderRendersPlugin(),
  ],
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
