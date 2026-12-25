import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';

type PlanId = 'planA' | 'planB' | 'planC';

function parseArgs(): { plan: PlanId; port: number } {
  const args = process.argv.slice(2);
  let plan: PlanId = 'planC';
  let port = 5189;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--plan' && args[i + 1]) {
      const candidate = args[++i];
      if (candidate !== 'planA' && candidate !== 'planB' && candidate !== 'planC') {
        throw new Error(`Invalid --plan '${candidate}'. Expected planA, planB, or planC.`);
      }
      plan = candidate;
    } else if (arg.startsWith('--plan=')) {
      const candidate = arg.slice('--plan='.length);
      if (candidate !== 'planA' && candidate !== 'planB' && candidate !== 'planC') {
        throw new Error(`Invalid --plan '${candidate}'. Expected planA, planB, or planC.`);
      }
      plan = candidate;
    } else if (arg === '--port' && args[i + 1]) {
      const parsed = Number(args[++i]);
      if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 65535) {
        throw new Error(`Invalid --port '${parsed}'.`);
      }
      port = parsed;
    } else if (arg.startsWith('--port=')) {
      const parsed = Number(arg.slice('--port='.length));
      if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 65535) {
        throw new Error(`Invalid --port '${parsed}'.`);
      }
      port = parsed;
    }
  }

  return { plan, port };
}

function findBrowserBinary(): string {
  const envPath = process.env.CHROME_PATH?.trim();
  if (envPath && fs.existsSync(envPath)) {
    return envPath;
  }

  const candidates: string[] = [];
  if (process.platform === 'win32') {
    const programFiles = process.env.ProgramFiles || 'C:\\Program Files';
    const programFilesX86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
    const localAppData = process.env.LOCALAPPDATA || '';
    candidates.push(
      path.join(programFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(programFilesX86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(programFilesX86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(programFiles, 'Microsoft', 'Edge', 'Application', 'msedge.exe')
    );
  } else if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
    );
  } else {
    for (const name of ['google-chrome', 'chromium', 'chromium-browser', 'microsoft-edge']) {
      const probe = spawnSync('which', [name], { encoding: 'utf8' });
      if (probe.status === 0 && probe.stdout.trim()) {
        candidates.push(probe.stdout.trim().split(/\r?\n/)[0]);
      }
    }
    candidates.push('/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser');
  }

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    'Could not find Chrome, Chromium, or Microsoft Edge. Install Chrome or set CHROME_PATH.'
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function checkHttp200(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1500, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForServer(url: string, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await checkHttp200(url)) {
      return;
    }
    await sleep(250);
  }
  throw new Error(`Timed out waiting for Vite dev server at ${url}`);
}

function killProcessTree(proc: ChildProcess | null): void {
  if (!proc || proc.pid === undefined || proc.exitCode !== null) {
    return;
  }
  try {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], {
        stdio: 'ignore',
      });
    } else {
      proc.kill('SIGTERM');
    }
  } catch {
    // Process already exited
  }
}

async function main(): Promise<void> {
  const { plan, port } = parseArgs();
  const browserExe = findBrowserBinary();
  const repoRoot = process.cwd();
  const targetGlb = path.resolve(repoRoot, 'blender', 'exports', `wuihei-flat15-${plan}.glb`);
  const profileDir = path.join(os.tmpdir(), 'wuihei-export-glb-profile');
  fs.mkdirSync(path.dirname(targetGlb), { recursive: true });
  fs.mkdirSync(profileDir, { recursive: true });

  const viteJs = path.resolve(repoRoot, 'node_modules', 'vite', 'bin', 'vite.js');
  const viteCmd = fs.existsSync(viteJs)
    ? process.execPath
    : process.platform === 'win32'
      ? 'npx.cmd'
      : 'npx';
  const viteArgs = fs.existsSync(viteJs)
    ? [viteJs, '--port', String(port), '--host', '127.0.0.1', '--strictPort']
    : ['vite', '--port', String(port), '--host', '127.0.0.1', '--strictPort'];

  let viteProc: ChildProcess | null = null;
  let browserProc: ChildProcess | null = null;
  let sawExportOk = false;
  let viteOutput = '';
  let browserOutput = '';

  const baseUrl = `http://127.0.0.1:${port}/`;
  const exportUrl = `${baseUrl}?plan=${encodeURIComponent(plan)}&autoExportGlb=1&hud=0`;
  const startMs = Date.now();

  try {
    console.log(`[export-glb] Starting Vite dev server on ${baseUrl}`);
    viteProc = spawn(viteCmd, viteArgs, {
      cwd: repoRoot,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });

    const onViteChunk = (chunk: Buffer) => {
      const text = chunk.toString('utf8');
      viteOutput += text;
      if (text.includes('[export-glb] OK')) {
        sawExportOk = true;
      }
    };
    viteProc.stdout?.on('data', onViteChunk);
    viteProc.stderr?.on('data', onViteChunk);

    await waitForServer(baseUrl, 20_000);
    console.log(`[export-glb] Launching headless browser (${browserExe}) for ${plan}`);

    browserProc = spawn(
      browserExe,
      [
        '--headless=new',
        '--enable-unsafe-swiftshader',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--no-sandbox',
        '--disable-gpu-sandbox',
        '--window-size=1280,720',
        `--user-data-dir=${profileDir}`,
        '--enable-logging=stderr',
        exportUrl,
      ],
      {
        cwd: repoRoot,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      }
    );

    let browserErrorTitle: string | null = null;
    const onBrowserChunk = (chunk: Buffer) => {
      const text = chunk.toString('utf8');
      browserOutput += text;
      const errMatch = browserOutput.match(/<title>(EXPORT_GLB_ERROR:[^<]+)<\/title>/);
      if (errMatch) {
        browserErrorTitle = errMatch[1];
      }
      const consoleErrMatch = browserOutput.match(/Auto GLB export failed:([^\r\n]+)/);
      if (consoleErrMatch) {
        browserErrorTitle = `EXPORT_GLB_ERROR:${consoleErrMatch[1].trim()}`;
      }
    };
    browserProc.stdout?.on('data', onBrowserChunk);
    browserProc.stderr?.on('data', onBrowserChunk);

    const deadline = Date.now() + 90_000;
    while (Date.now() < deadline) {
      if (browserErrorTitle) {
        throw new Error(`Browser reported ${browserErrorTitle}`);
      }
      if (sawExportOk) {
        break;
      }
      if (fs.existsSync(targetGlb)) {
        const stat = fs.statSync(targetGlb);
        if (stat.mtimeMs >= startMs && stat.size > 100_000) {
          break;
        }
      }
      if (browserProc.exitCode !== null && !sawExportOk) {
        // Give Vite a short grace window to finish writing if the browser closed right after POSTing.
        await sleep(500);
        if (fs.existsSync(targetGlb)) {
          const stat = fs.statSync(targetGlb);
          if (stat.mtimeMs >= startMs && stat.size > 100_000) {
            break;
          }
        }
        throw new Error(
          `Headless browser exited with code ${browserProc.exitCode} before GLB export completed.\nVite log:\n${viteOutput.slice(-1000)}\nBrowser log:\n${browserOutput.slice(-1000)}`
        );
      }
      await sleep(300);
    }

    if (!fs.existsSync(targetGlb)) {
      throw new Error(`Expected GLB file was not created at ${targetGlb}`);
    }
    const finalStat = fs.statSync(targetGlb);
    if (finalStat.mtimeMs < startMs || finalStat.size <= 100_000) {
      throw new Error(
        `Timed out waiting for updated GLB at ${targetGlb} (size=${finalStat.size}, mtime=${new Date(finalStat.mtimeMs).toISOString()}).\nVite log:\n${viteOutput.slice(-1000)}\nBrowser log:\n${browserOutput.slice(-1000)}`
      );
    }

    const sizeMb = (finalStat.size / (1024 * 1024)).toFixed(2);
    console.log(`[export-glb] Exported blender/exports/wuihei-flat15-${plan}.glb (${sizeMb} MB)`);
  } finally {
    killProcessTree(browserProc);
    killProcessTree(viteProc);
    browserProc?.stdout?.destroy();
    browserProc?.stderr?.destroy();
    viteProc?.stdout?.destroy();
    viteProc?.stderr?.destroy();
  }
  process.exit(0);
}

main().catch((err) => {
  console.error('[export-glb] Failed:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
