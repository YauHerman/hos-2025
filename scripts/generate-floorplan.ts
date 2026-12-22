import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildFloorPlanSvg } from '../src/utils/floorplanSvg';
import type { PlanId } from '../src/data/plans';

const scratchDir =
  'C:\\Users\\taiko\\.gemini\\antigravity\\brain\\66688123-7b05-425a-a14b-038daa02c46d\\scratch';
const brainDir =
  'C:\\Users\\taiko\\.gemini\\antigravity\\brain\\66688123-7b05-425a-a14b-038daa02c46d';

fs.mkdirSync(scratchDir, { recursive: true });
fs.mkdirSync(path.resolve('public'), { recursive: true });

const chromeExe = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const edgeExe = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browserExe = fs.existsSync(chromeExe) ? chromeExe : edgeExe;

function renderPlan(planId: PlanId, fileSuffix: string): string {
  const svg = buildFloorPlanSvg(planId);
  const htmlPath = path.join(scratchDir, `floorplan-${fileSuffix}.html`);
  const profileDir = path.join(scratchDir, `browser-profile-${fileSuffix}`);
  const pngOutRoot = path.resolve(`flat15-floorplan-${fileSuffix}.png`);
  const pngOutPublic = path.resolve('public', `flat15-floorplan-${fileSuffix}.png`);
  const pngOutBrain = path.join(brainDir, `flat15-floorplan-${fileSuffix}.png`);

  fs.writeFileSync(path.resolve('public', `flat15-floorplan-${fileSuffix}.svg`), svg, 'utf-8');

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  html, body { margin: 0; padding: 0; width: 2400px; height: 1900px; overflow: hidden; background: #faf8f4; }
  svg { display: block; width: 2400px; height: 1900px; }
</style>
</head>
<body>${svg}</body>
</html>`;

  fs.writeFileSync(htmlPath, html, 'utf-8');
  fs.rmSync(pngOutRoot, { force: true });
  const fileUrl = 'file:///' + htmlPath.replace(/\\/g, '/');

  execFileSync(
    browserExe,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      `--user-data-dir=${profileDir}`,
      `--screenshot=${pngOutRoot}`,
      '--window-size=2400,1900',
      '--force-device-scale-factor=1',
      '--hide-scrollbars',
      fileUrl,
    ],
    { stdio: 'inherit' }
  );

  if (!fs.existsSync(pngOutRoot)) {
    throw new Error(`Failed to generate floor plan screenshot at ${pngOutRoot}`);
  }

  fs.copyFileSync(pngOutRoot, pngOutPublic);
  fs.copyFileSync(pngOutRoot, pngOutBrain);
  return pngOutRoot;
}

const planAPath = renderPlan('planA', 'planA');
const planBPath = renderPlan('planB', 'planB');
const planCPath = renderPlan('planC', 'planC');

// Also keep flat15-floorplan.png pointing to latest Plan A (default plan)
fs.copyFileSync(planAPath, path.resolve('flat15-floorplan.png'));
fs.copyFileSync(planAPath, path.resolve('public', 'flat15-floorplan.png'));
fs.copyFileSync(planAPath, path.join(brainDir, 'flat15-floorplan.png'));

console.log('Generated floor plan PNGs:');
console.log(' - Plan A:', planAPath);
console.log(' - Plan B:', planBPath);
console.log(' - Plan C:', planCPath);
