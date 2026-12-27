/**
 * Physically accurate 3D solar ray-casting engine for Wui Hei Court (匯熙苑)
 * Block A, 4/F Flat 15 (22.43° N, 114.07° E, HKT UTC+8, main facade ESE 120°).
 *
 * Uses the exact site polygons, roof plants, and Flat 15 facade elements from
 * `src/data/wuiHeiSite.ts` and `src/data/flat15.ts` to calculate direct-sunlight
 * intervals for each month of the year (sampled on the 21st at 2-minute steps).
 */

import { EXTERIOR_FEATURES, WALL_BOXES } from '../data/flat15';
import {
  BLOCK_A_NORTH_RES_POLY,
  BLOCK_A_NORTH_ROOF_PLANTS,
  BLOCK_A_PODIUM_POLY,
  BLOCK_A_SW_4F_RES_POLY,
  BLOCK_A_SW_RES_POLY,
  BLOCK_A_SW_ROOF_PLANTS,
  BLOCK_B_PODIUM_POLY,
  BLOCK_B_RES_POLY,
  BLOCK_B_ROOF_PLANTS,
  COURTYARD_RETAIL_POLY,
  SITE_ELEVATIONS_M,
  type Pt2M,
  type RoofPlantBox,
} from '../data/wuiHeiSite';

export type OccluderTag = 'block_b' | 'block_a' | 'flat15_self';

export type SolarSlotState =
  | 'night'
  | 'direct_full'
  | 'direct_partial'
  | 'blocked_block_b'
  | 'blocked_block_a'
  | 'behind_facade';

export interface SolarTimeInterval {
  startHour: number;
  endHour: number;
  durationMin: number;
}

export interface MonthlySolarSlot {
  hour: number;
  state: SolarSlotState;
  altitudeDeg: number;
  azimuthDeg: number;
  br3Lit: boolean;
  br2Lit: boolean;
  br1Lit: boolean;
}

export interface MonthlySolarReport {
  monthIndex: number; // 0..11
  monthShort: string; // 'JAN'..'DEC'
  monthName: string;
  dayOfYear: number;
  badge?: string;
  sunriseHour: number;
  sunsetHour: number;
  peakAltitudeDeg: number;
  intervals: SolarTimeInterval[];
  br3Intervals: SolarTimeInterval[];
  br2Intervals: SolarTimeInterval[];
  br1Intervals: SolarTimeInterval[];
  totalDirectMin: number;
  br3Min: number;
  br2Min: number;
  br1Min: number;
  blockedBlockBMin: number;
  blockedBlockAMin: number;
  behindFacadeMin: number;
  primaryBlocker: 'Block B' | 'Block A' | 'Self / Hood' | 'None';
  slots: MonthlySolarSlot[];
}

export interface AnnualFlat15SolarReport {
  months: MonthlySolarReport[];
  windowStartHour: number;
  windowEndHour: number;
  stepMin: number;
  annualAvgDailyMin: number;
  totalAnnualDirectHours: number;
  peakMonth: MonthlySolarReport;
  lowestMonth: MonthlySolarReport;
  br3AvgDailyMin: number;
  br2AvgDailyMin: number;
  br1AvgDailyMin: number;
}

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const LAT_RAD = 22.43 * DEG2RAD;
const LON_OFFSET_MIN = (114.07 - 120.0) * 4.0; // -23.72 min vs HKT UTC+8 meridian

const MONTH_META: Array<{ short: string; name: string; dayOfYear: number; badge?: string }> = [
  { short: 'JAN', name: 'January', dayOfYear: 21 },
  { short: 'FEB', name: 'February', dayOfYear: 52 },
  { short: 'MAR', name: 'March', dayOfYear: 80, badge: 'Vernal Eq.' },
  { short: 'APR', name: 'April', dayOfYear: 111 },
  { short: 'MAY', name: 'May', dayOfYear: 141 },
  { short: 'JUN', name: 'June', dayOfYear: 172, badge: 'Summer Sol.' },
  { short: 'JUL', name: 'July', dayOfYear: 202 },
  { short: 'AUG', name: 'August', dayOfYear: 233 },
  { short: 'SEP', name: 'September', dayOfYear: 264, badge: 'Autumn Eq.' },
  { short: 'OCT', name: 'October', dayOfYear: 294 },
  { short: 'NOV', name: 'November', dayOfYear: 325 },
  { short: 'DEC', name: 'December', dayOfYear: 355, badge: 'Winter Sol.' },
];

export const SOLAR_WINDOW_START_HOUR = 5.5;
export const SOLAR_WINDOW_END_HOUR = 19.5;
export const SOLAR_STEP_MIN = 2;

/**
 * Spencer's astronomical declination & equation of time (accuracy < 0.01°)
 * returning solar altitude, compass azimuth, and unit ray direction in Flat 15
 * plan coordinates (+X = ESE 120°, +Y = SSW 210°, +Z = Up).
 */
export function computeSolarDirectionForDay(
  dayOfYear: number,
  hourHkt: number
): { altitudeDeg: number; azimuthDeg: number; dx: number; dy: number; dz: number } {
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1 + (hourHkt - 12) / 24);
  const eqTimeMin =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));
  const declRad =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const solarTime = hourHkt + (LON_OFFSET_MIN + eqTimeMin) / 60.0;
  const hourAngleRad = (solarTime - 12.0) * 15.0 * DEG2RAD;

  const sinAlt =
    Math.sin(LAT_RAD) * Math.sin(declRad) +
    Math.cos(LAT_RAD) * Math.cos(declRad) * Math.cos(hourAngleRad);
  const altRad = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  const altitudeDeg = altRad * RAD2DEG;

  const eastComp = -Math.cos(declRad) * Math.sin(hourAngleRad);
  const northComp =
    Math.sin(declRad) * Math.cos(LAT_RAD) -
    Math.cos(declRad) * Math.sin(LAT_RAD) * Math.cos(hourAngleRad);
  const azimuthDeg = ((Math.atan2(eastComp, northComp) * RAD2DEG) + 360) % 360;

  // Flat 15 +X faces ESE (120°); +Y faces SSW (210°).
  const relAzRad = (azimuthDeg - 120.0) * DEG2RAD;
  const cosAlt = Math.cos(altRad);
  return {
    altitudeDeg,
    azimuthDeg,
    dx: cosAlt * Math.cos(relAzRad),
    dy: cosAlt * Math.sin(relAzRad),
    dz: Math.sin(altRad),
  };
}

interface PrismOccluder {
  kind: 'prism';
  tag: OccluderTag;
  pts: Pt2M[];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  zMin: number;
  zMax: number;
}

interface ObbOccluder {
  kind: 'obb';
  tag: OccluderTag;
  cx: number;
  cy: number;
  cz: number;
  hx: number;
  hy: number;
  hz: number;
  cosR: number;
  sinR: number;
}

interface AabbOccluder {
  kind: 'aabb';
  tag: OccluderTag;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

type Occluder = PrismOccluder | ObbOccluder | AabbOccluder;

function makePrism(pts: Pt2M[], zMin: number, zMax: number, tag: OccluderTag): PrismOccluder {
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { kind: 'prism', tag, pts, minX, maxX, minY, maxY, zMin, zMax };
}

function makeObb(box: RoofPlantBox, baseZ: number, tag: OccluderTag): ObbOccluder {
  return {
    kind: 'obb',
    tag,
    cx: box.centerX,
    cy: box.centerY,
    cz: baseZ + box.height * 0.5,
    hx: box.width * 0.5,
    hy: box.depth * 0.5,
    hz: box.height * 0.5,
    // Matches buildSiteContext.ts: mesh.rotation.y = -pl.rotRad in Three.js world (x, z) -> plan (x, y)
    cosR: Math.cos(-box.rotRad),
    sinR: Math.sin(-box.rotRad),
  };
}

function pointInPoly2D(px: number, py: number, pts: Pt2M[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function rayHitsAabbBounds(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
  tMin: number
): boolean {
  let t0 = tMin;
  let t1 = Infinity;

  const slabs: Array<[number, number, number, number]> = [
    [ox, dx, minX, maxX],
    [oy, dy, minY, maxY],
    [oz, dz, minZ, maxZ],
  ];
  for (const [o, d, lo, hi] of slabs) {
    if (Math.abs(d) < 1e-9) {
      if (o < lo || o > hi) return false;
    } else {
      const inv = 1 / d;
      let s0 = (lo - o) * inv;
      let s1 = (hi - o) * inv;
      if (s0 > s1) {
        const tmp = s0;
        s0 = s1;
        s1 = tmp;
      }
      if (s0 > t0) t0 = s0;
      if (s1 < t1) t1 = s1;
      if (t0 > t1) return false;
    }
  }
  return t1 >= tMin;
}

function rayHitsPrism(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  p: PrismOccluder,
  tMin: number
): boolean {
  if (!rayHitsAabbBounds(ox, oy, oz, dx, dy, dz, p.minX, p.maxX, p.minY, p.maxY, p.zMin, p.zMax, tMin)) {
    return false;
  }

  // Test horizontal top/bottom caps
  if (Math.abs(dz) > 1e-9) {
    for (const zCap of [p.zMin, p.zMax]) {
      const t = (zCap - oz) / dz;
      if (t >= tMin) {
        const hx = ox + dx * t;
        const hy = oy + dy * t;
        if (hx >= p.minX && hx <= p.maxX && hy >= p.minY && hy <= p.maxY && pointInPoly2D(hx, hy, p.pts)) {
          return true;
        }
      }
    }
  }

  // Test vertical extruded wall segments
  const pts = p.pts;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % n];
    const sx = x2 - x1;
    const sy = y2 - y1;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-10) continue;
    const qx = x1 - ox;
    const qy = y1 - oy;
    const t = (qx * sy - qy * sx) / denom;
    if (t < tMin) continue;
    const u = (qx * dy - qy * dx) / denom;
    if (u < -1e-6 || u > 1 + 1e-6) continue;
    const hz = oz + dz * t;
    if (hz >= p.zMin - 1e-5 && hz <= p.zMax + 1e-5) {
      return true;
    }
  }
  return false;
}

function rayHitsObb(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  b: ObbOccluder,
  tMin: number
): boolean {
  const rx = ox - b.cx;
  const ry = oy - b.cy;
  const rz = oz - b.cz;
  // Rotate ray into OBB local frame
  const lx = rx * b.cosR + ry * b.sinR;
  const ly = -rx * b.sinR + ry * b.cosR;
  const ldx = dx * b.cosR + dy * b.sinR;
  const ldy = -dx * b.sinR + dy * b.cosR;
  return rayHitsAabbBounds(lx, ly, rz, ldx, ldy, dz, -b.hx, b.hx, -b.hy, b.hy, -b.hz, b.hz, tMin);
}

function buildOccluders(): Occluder[] {
  const E = SITE_ELEVATIONS_M;
  const list: Occluder[] = [
    makePrism(BLOCK_B_RES_POLY, E.transferTop2F, E.parapetTop, 'block_b'),
    makePrism(BLOCK_B_PODIUM_POLY, E.street, E.transferTop2F + 0.35, 'block_b'),
    makePrism(COURTYARD_RETAIL_POLY, E.street, E.courtyardBlockTop + 0.45, 'block_b'),
    makePrism(BLOCK_A_NORTH_RES_POLY, E.transferTop2F, E.parapetTop, 'block_a'),
    makePrism(BLOCK_A_PODIUM_POLY, E.street, E.transferTop2F + 0.35, 'block_a'),
    makePrism(BLOCK_A_SW_4F_RES_POLY, -0.2, 2.75, 'block_a'),
    makePrism(BLOCK_A_SW_RES_POLY, 2.75, E.parapetTop, 'block_a'),
  ];

  for (const pl of BLOCK_B_ROOF_PLANTS) list.push(makeObb(pl, E.roofSlab, 'block_b'));
  for (const pl of BLOCK_A_NORTH_ROOF_PLANTS) list.push(makeObb(pl, E.roofSlab, 'block_a'));
  for (const pl of BLOCK_A_SW_ROOF_PLANTS) list.push(makeObb(pl, E.roofSlab, 'block_a'));

  // Flat 15 own facade fins & A/C hoods (mm -> m)
  for (const ext of EXTERIOR_FEATURES) {
    list.push({
      kind: 'aabb',
      tag: 'flat15_self',
      minX: ext.x1 / 1000,
      maxX: ext.x2 / 1000,
      minY: ext.y1 / 1000,
      maxY: ext.y2 / 1000,
      minZ: ext.zBottom / 1000,
      maxZ: ext.zTop / 1000,
    });
  }
  // Middle architectural cornice frame
  list.push(
    { kind: 'aabb', tag: 'flat15_self', minX: 6.615, maxX: 6.99, minY: 1.15, maxY: 3.83, minZ: 2.49, maxZ: 2.55 },
    { kind: 'aabb', tag: 'flat15_self', minX: 6.955, maxX: 6.99, minY: 2.61, maxY: 2.87, minZ: 0.06, maxZ: 2.49 }
  );

  // Structural east & south facade piers/lintels/sills/spandrels from WALL_BOXES
  for (const wb of WALL_BOXES) {
    if (wb.id.startsWith('w-right-') || wb.id.startsWith('w-bot-')) {
      list.push({
        kind: 'aabb',
        tag: 'flat15_self',
        minX: wb.x1 / 1000,
        maxX: wb.x2 / 1000,
        minY: wb.y1 / 1000,
        maxY: wb.y2 / 1000,
        minZ: wb.zBottom / 1000,
        maxZ: wb.zTop / 1000,
      });
    }
  }

  return list;
}

interface SamplePoint {
  room: 'br3' | 'br2' | 'br1';
  nx: number;
  ny: number;
  x: number;
  y: number;
  z: number;
}

// Exterior glass-plane points strictly inside each open bedroom window cutout (meters)
const SAMPLE_POINTS: SamplePoint[] = [
  // Bedroom 3 East Main (Y: 1.15..2.61, Z: 0.90..2.35) + Lower A/C Glass (Y: 0.45..1.15, Z: 0.90..1.66)
  { room: 'br3', nx: 1, ny: 0, x: 6.625, y: 1.4, z: 1.25 },
  { room: 'br3', nx: 1, ny: 0, x: 6.625, y: 1.88, z: 1.25 },
  { room: 'br3', nx: 1, ny: 0, x: 6.625, y: 2.36, z: 1.25 },
  { room: 'br3', nx: 1, ny: 0, x: 6.625, y: 1.4, z: 1.85 },
  { room: 'br3', nx: 1, ny: 0, x: 6.625, y: 2.36, z: 1.85 },
  { room: 'br3', nx: 1, ny: 0, x: 6.625, y: 0.8, z: 1.28 },
  // Bedroom 2 East Main (Y: 2.87..3.83, Z: 0.90..2.35)
  { room: 'br2', nx: 1, ny: 0, x: 6.625, y: 3.12, z: 1.25 },
  { room: 'br2', nx: 1, ny: 0, x: 6.625, y: 3.58, z: 1.25 },
  { room: 'br2', nx: 1, ny: 0, x: 6.625, y: 3.12, z: 1.85 },
  { room: 'br2', nx: 1, ny: 0, x: 6.625, y: 3.58, z: 1.85 },
  // Bedroom 1 South Lightwell (X: 4.38..4.85, Z: 0.95..2.35)
  { room: 'br1', nx: 0, ny: 1, x: 4.615, y: 5.035, z: 1.3 },
  { room: 'br1', nx: 0, ny: 1, x: 4.615, y: 5.035, z: 1.9 },
];

function findFirstBlocker(
  sp: SamplePoint,
  dx: number,
  dy: number,
  dz: number,
  occluders: Occluder[]
): OccluderTag | null {
  const tMin = 0.02;
  let sawBlockA = false;
  let sawSelf = false;
  for (const occ of occluders) {
    let hit = false;
    if (occ.kind === 'prism') hit = rayHitsPrism(sp.x, sp.y, sp.z, dx, dy, dz, occ, tMin);
    else if (occ.kind === 'obb') hit = rayHitsObb(sp.x, sp.y, sp.z, dx, dy, dz, occ, tMin);
    else hit = rayHitsAabbBounds(sp.x, sp.y, sp.z, dx, dy, dz, occ.minX, occ.maxX, occ.minY, occ.maxY, occ.minZ, occ.maxZ, tMin);
    if (hit) {
      if (occ.tag === 'block_b') return 'block_b';
      if (occ.tag === 'block_a') sawBlockA = true;
      else sawSelf = true;
    }
  }
  if (sawBlockA) return 'block_a';
  if (sawSelf) return 'flat15_self';
  return null;
}

function mergeIntervals(hoursLit: boolean[], startHour: number, stepHour: number): SolarTimeInterval[] {
  const intervals: SolarTimeInterval[] = [];
  let inRun = false;
  let runStart = 0;
  for (let i = 0; i < hoursLit.length; i++) {
    const lit = hoursLit[i];
    if (lit && !inRun) {
      inRun = true;
      runStart = startHour + i * stepHour;
    } else if (!lit && inRun) {
      inRun = false;
      const runEnd = startHour + i * stepHour;
      intervals.push({
        startHour: runStart,
        endHour: runEnd,
        durationMin: Math.round((runEnd - runStart) * 60),
      });
    }
  }
  if (inRun) {
    const runEnd = startHour + hoursLit.length * stepHour;
    intervals.push({
      startHour: runStart,
      endHour: runEnd,
      durationMin: Math.round((runEnd - runStart) * 60),
    });
  }
  return intervals;
}

export function formatHourHHMM(hour: number): string {
  const totalMin = Math.round(hour * 60);
  const hh = Math.floor(totalMin / 60) % 24;
  const mm = totalMin % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function formatDurationCompact(minutes: number): string {
  if (minutes <= 0) return '0m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

let cachedReport: AnnualFlat15SolarReport | null = null;

export function computeAnnualFlat15SolarReport(): AnnualFlat15SolarReport {
  if (cachedReport) return cachedReport;

  const occluders = buildOccluders();
  const stepHour = SOLAR_STEP_MIN / 60;
  const slotCount = Math.round((SOLAR_WINDOW_END_HOUR - SOLAR_WINDOW_START_HOUR) / stepHour);
  const months: MonthlySolarReport[] = [];

  for (let m = 0; m < 12; m++) {
    const meta = MONTH_META[m];
    const slots: MonthlySolarSlot[] = [];
    const anyLitArr: boolean[] = [];
    const br3LitArr: boolean[] = [];
    const br2LitArr: boolean[] = [];
    const br1LitArr: boolean[] = [];

    let sunriseHour = 24;
    let sunsetHour = 0;
    let peakAltitudeDeg = 0;
    let blockedBlockBMin = 0;
    let blockedBlockAMin = 0;
    let behindFacadeMin = 0;

    for (let i = 0; i < slotCount; i++) {
      const hour = SOLAR_WINDOW_START_HOUR + i * stepHour;
      const sun = computeSolarDirectionForDay(meta.dayOfYear, hour);

      if (sun.altitudeDeg <= 0.5) {
        slots.push({
          hour,
          state: 'night',
          altitudeDeg: sun.altitudeDeg,
          azimuthDeg: sun.azimuthDeg,
          br3Lit: false,
          br2Lit: false,
          br1Lit: false,
        });
        anyLitArr.push(false);
        br3LitArr.push(false);
        br2LitArr.push(false);
        br1LitArr.push(false);
        continue;
      }

      if (hour < sunriseHour) sunriseHour = hour;
      if (hour > sunsetHour) sunsetHour = hour;
      if (sun.altitudeDeg > peakAltitudeDeg) peakAltitudeDeg = sun.altitudeDeg;

      let br3Lit = false;
      let br2Lit = false;
      let br1Lit = false;
      let eastFacing = false;
      let countB = 0;
      let countA = 0;

      for (const sp of SAMPLE_POINTS) {
        const dot = sp.nx * sun.dx + sp.ny * sun.dy;
        if (dot <= 0.04) continue; // Sun is behind / grazing the window plane
        const isEast = sp.nx > 0.5;
        if (isEast) eastFacing = true;
        const blocker = findFirstBlocker(sp, sun.dx, sun.dy, sun.dz, occluders);
        if (blocker === null) {
          if (sp.room === 'br3') br3Lit = true;
          else if (sp.room === 'br2') br2Lit = true;
          else br1Lit = true;
        } else if (isEast) {
          if (blocker === 'block_b') countB++;
          else countA++;
        }
      }

      let state: SolarSlotState;
      const litRooms = (br3Lit ? 1 : 0) + (br2Lit ? 1 : 0);
      if (litRooms >= 2) {
        state = 'direct_full';
      } else if (litRooms === 1 || br1Lit) {
        state = 'direct_partial';
      } else if (!eastFacing) {
        state = 'behind_facade';
        behindFacadeMin += SOLAR_STEP_MIN;
      } else if (countB >= countA && countB > 0) {
        state = 'blocked_block_b';
        blockedBlockBMin += SOLAR_STEP_MIN;
      } else {
        state = 'blocked_block_a';
        blockedBlockAMin += SOLAR_STEP_MIN;
      }

      slots.push({
        hour,
        state,
        altitudeDeg: sun.altitudeDeg,
        azimuthDeg: sun.azimuthDeg,
        br3Lit,
        br2Lit,
        br1Lit,
      });
      anyLitArr.push(br3Lit || br2Lit || br1Lit);
      br3LitArr.push(br3Lit);
      br2LitArr.push(br2Lit);
      br1LitArr.push(br1Lit);
    }

    const intervals = mergeIntervals(anyLitArr, SOLAR_WINDOW_START_HOUR, stepHour);
    const br3Intervals = mergeIntervals(br3LitArr, SOLAR_WINDOW_START_HOUR, stepHour);
    const br2Intervals = mergeIntervals(br2LitArr, SOLAR_WINDOW_START_HOUR, stepHour);
    const br1Intervals = mergeIntervals(br1LitArr, SOLAR_WINDOW_START_HOUR, stepHour);

    const totalDirectMin = intervals.reduce((s, x) => s + x.durationMin, 0);
    const br3Min = br3Intervals.reduce((s, x) => s + x.durationMin, 0);
    const br2Min = br2Intervals.reduce((s, x) => s + x.durationMin, 0);
    const br1Min = br1Intervals.reduce((s, x) => s + x.durationMin, 0);

    let primaryBlocker: MonthlySolarReport['primaryBlocker'] = 'None';
    if (blockedBlockBMin >= blockedBlockAMin && blockedBlockBMin > 0) {
      primaryBlocker = 'Block B';
    } else if (blockedBlockAMin > 0) {
      primaryBlocker = 'Block A';
    }

    months.push({
      monthIndex: m,
      monthShort: meta.short,
      monthName: meta.name,
      dayOfYear: meta.dayOfYear,
      badge: meta.badge,
      sunriseHour,
      sunsetHour,
      peakAltitudeDeg,
      intervals,
      br3Intervals,
      br2Intervals,
      br1Intervals,
      totalDirectMin,
      br3Min,
      br2Min,
      br1Min,
      blockedBlockBMin,
      blockedBlockAMin,
      behindFacadeMin,
      primaryBlocker,
      slots,
    });
  }

  const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const totalAnnualDirectHours =
    months.reduce((sum, mr, idx) => sum + (mr.totalDirectMin * daysInMonth[idx]) / 60, 0);
  const annualAvgDailyMin = Math.round(
    months.reduce((sum, mr) => sum + mr.totalDirectMin, 0) / 12
  );
  const br3AvgDailyMin = Math.round(months.reduce((sum, mr) => sum + mr.br3Min, 0) / 12);
  const br2AvgDailyMin = Math.round(months.reduce((sum, mr) => sum + mr.br2Min, 0) / 12);
  const br1AvgDailyMin = Math.round(months.reduce((sum, mr) => sum + mr.br1Min, 0) / 12);

  let peakMonth = months[0];
  let lowestMonth = months[0];
  for (const mr of months) {
    if (mr.totalDirectMin > peakMonth.totalDirectMin) peakMonth = mr;
    if (mr.totalDirectMin < lowestMonth.totalDirectMin) lowestMonth = mr;
  }

  cachedReport = {
    months,
    windowStartHour: SOLAR_WINDOW_START_HOUR,
    windowEndHour: SOLAR_WINDOW_END_HOUR,
    stepMin: SOLAR_STEP_MIN,
    annualAvgDailyMin,
    totalAnnualDirectHours,
    peakMonth,
    lowestMonth,
    br3AvgDailyMin,
    br2AvgDailyMin,
    br1AvgDailyMin,
  };
  return cachedReport;
}
