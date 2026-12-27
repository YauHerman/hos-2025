import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildFloorPlanSvg } from '../src/utils/floorplanSvg';
import { buildDisplayBikeElevationSvg } from '../src/utils/elevationSvg';
import { buildTvCabinetElevationSvg } from '../src/utils/tvElevationSvg';
import { buildSolarInfographicSvg } from '../src/utils/solarInfographicSvg';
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

function renderSvgSheet(svg: string, fileBaseName: string): string {
  const htmlPath = path.join(scratchDir, `${fileBaseName}.html`);
  const profileDir = path.join(scratchDir, `browser-profile-${fileBaseName}`);
  const pngOutRoot = path.resolve(`${fileBaseName}.png`);
  const pngOutPublic = path.resolve('public', `${fileBaseName}.png`);
  const pngOutBrain = path.join(brainDir, `${fileBaseName}.png`);

  fs.writeFileSync(path.resolve('public', `${fileBaseName}.svg`), svg, 'utf-8');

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
    throw new Error(`Failed to generate screenshot at ${pngOutRoot}`);
  }

  fs.copyFileSync(pngOutRoot, pngOutPublic);
  fs.copyFileSync(pngOutRoot, pngOutBrain);
  return pngOutRoot;
}

function renderPlan(planId: PlanId, fileSuffix: string): string {
  return renderSvgSheet(buildFloorPlanSvg(planId), `flat15-floorplan-${fileSuffix}`);
}

const planAPath = renderPlan('planA', 'planA');
const planBPath = renderPlan('planB', 'planB');
const planCPath = renderPlan('planC', 'planC');
const elevationPlanAPath = renderSvgSheet(
  buildDisplayBikeElevationSvg('planA'),
  'flat15-elevation-display-bike-planA'
);
const elevationPlanCPath = renderSvgSheet(
  buildDisplayBikeElevationSvg('planC'),
  'flat15-elevation-display-bike-planC'
);

// Keep default elevation PNG/SVG pointing to latest Plan C
fs.copyFileSync(elevationPlanCPath, path.resolve('flat15-elevation-display-bike.png'));
fs.copyFileSync(elevationPlanCPath, path.resolve('public', 'flat15-elevation-display-bike.png'));
fs.copyFileSync(
  path.resolve('public', 'flat15-elevation-display-bike-planC.svg'),
  path.resolve('public', 'flat15-elevation-display-bike.svg')
);
fs.copyFileSync(elevationPlanCPath, path.join(brainDir, 'flat15-elevation-display-bike.png'));

const tvElevationPlanAPath = renderSvgSheet(
  buildTvCabinetElevationSvg('planA'),
  'flat15-elevation-tv-planA'
);
const tvElevationPlanCPath = renderSvgSheet(
  buildTvCabinetElevationSvg('planC'),
  'flat15-elevation-tv-planC'
);

// Keep default TV elevation PNG/SVG pointing to latest Plan C
fs.copyFileSync(tvElevationPlanCPath, path.resolve('flat15-elevation-tv.png'));
fs.copyFileSync(tvElevationPlanCPath, path.resolve('public', 'flat15-elevation-tv.png'));
fs.copyFileSync(
  path.resolve('public', 'flat15-elevation-tv-planC.svg'),
  path.resolve('public', 'flat15-elevation-tv.svg')
);
fs.copyFileSync(tvElevationPlanCPath, path.join(brainDir, 'flat15-elevation-tv.png'));

// Also keep flat15-floorplan.png pointing to latest Plan A (default plan)
fs.copyFileSync(planAPath, path.resolve('flat15-floorplan.png'));
fs.copyFileSync(planAPath, path.resolve('public', 'flat15-floorplan.png'));
fs.copyFileSync(planAPath, path.join(brainDir, 'flat15-floorplan.png'));

const solarInfographicPath = renderSvgSheet(
  buildSolarInfographicSvg(),
  'flat15-solar-infographic'
);

console.log('Generated floor plan, elevation & sunlight study PNGs:');
console.log(' - Plan A:', planAPath);
console.log(' - Plan B:', planBPath);
console.log(' - Plan C:', planCPath);
console.log(' - Display & Bike Elevation (Plan A):', elevationPlanAPath);
console.log(' - Display & Bike Elevation (Plan C):', elevationPlanCPath);
console.log(' - TV Cabinet Elevation (Plan A):', tvElevationPlanAPath);
console.log(' - TV Cabinet Elevation (Plan C):', tvElevationPlanCPath);
console.log(' - Annual Sunlight Infographic:', solarInfographicPath);
