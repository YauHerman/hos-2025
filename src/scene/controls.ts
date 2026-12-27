import * as THREE from 'three';
import { getPlanConfig, type PlanId } from '../data/plans';
import { planToWorld, worldToPlan, type InteractiveDoorHandle } from './buildFlatScene';

export type CameraPresetId =
  | 'dollhouse'
  | 'top'
  | 'entrance'
  | 'living'
  | 'bedroom3'
  | 'bedroom1'
  | 'bedroom2'
  | 'kitchen'
  | 'bathroom';

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: THREE.Vector3;
  target: THREE.Vector3;
  walkPosMm: { x: number; y: number };
  walkYawRad: number;
}

export interface SavedCameraAngle {
  id: string;
  label: string;
  /** Camera position in plan coordinates (mm) */
  posMm: [number, number, number];
  /** Look-at target in plan coordinates (mm) */
  lookMm: [number, number, number];
  /** Perspective FOV in degrees (default 52) */
  fov?: number;
  /** First-person walk spawn point (mm) & orientation */
  walkPosMm: { x: number; y: number };
  walkYawRad: number;
  walkPitchRad?: number;
  /** True for elevated overview angles (e.g. Dollhouse / Top-Down) so selecting switches out of Walk mode */
  isOverview?: boolean;
  /** Whether to include this angle when running the "Update the renders" workflow */
  includeInRender?: boolean;
}

function cameraStorageKey(planId: PlanId): string {
  return `wuihei-flat15-cameras-v2-${planId}`;
}

export function deriveWalkFromPosLook(
  posMm: [number, number, number],
  lookMm: [number, number, number]
): Pick<SavedCameraAngle, 'walkPosMm' | 'walkYawRad' | 'walkPitchRad' | 'isOverview'> {
  const posWorld = planToWorld(posMm[0], posMm[1], posMm[2]);
  const lookWorld = planToWorld(lookMm[0], lookMm[1], lookMm[2]);
  const dir = lookWorld.sub(posWorld);
  if (dir.lengthSq() < 1e-6) {
    dir.set(0, 0, -1);
  } else {
    dir.normalize();
  }
  const walkYawRad = Math.atan2(-dir.x, -dir.z);
  const walkPitchRad = Math.asin(THREE.MathUtils.clamp(dir.y, -0.95, 0.95));
  const isOverview = posMm[2] > 2800;
  return {
    walkPosMm: { x: Math.round(posMm[0]), y: Math.round(posMm[1]) },
    walkYawRad,
    walkPitchRad,
    isOverview,
  };
}

function isValidTriplet(v: unknown): v is [number, number, number] {
  return (
    Array.isArray(v) &&
    v.length === 3 &&
    v.every((n) => typeof n === 'number' && Number.isFinite(n))
  );
}

function isValidCameraAngle(v: unknown): v is SavedCameraAngle {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  if (typeof o.id !== 'string' || !o.id) return false;
  if (typeof o.label !== 'string' || !o.label) return false;
  if (!isValidTriplet(o.posMm) || !isValidTriplet(o.lookMm)) return false;
  if (o.fov !== undefined && (typeof o.fov !== 'number' || !Number.isFinite(o.fov))) return false;
  if (
    !o.walkPosMm ||
    typeof o.walkPosMm !== 'object' ||
    typeof (o.walkPosMm as Record<string, unknown>).x !== 'number' ||
    typeof (o.walkPosMm as Record<string, unknown>).y !== 'number'
  ) {
    return false;
  }
  if (typeof o.walkYawRad !== 'number' || !Number.isFinite(o.walkYawRad)) return false;
  if (
    o.walkPitchRad !== undefined &&
    (typeof o.walkPitchRad !== 'number' || !Number.isFinite(o.walkPitchRad))
  ) {
    return false;
  }
  if (o.includeInRender !== undefined && typeof o.includeInRender !== 'boolean') {
    return false;
  }
  return true;
}

const LEGACY_EN_TO_ZH_LABEL: Record<string, string> = {
  Dollhouse: '全景模型',
  'Top-Down': '俯視平面',
  'Living / Dining': '客／飯廳',
  'Living / TV': '客／飯廳',
  'Foyer / Entrance': '玄關／入口',
  Entrance: '玄關／入口',
  'Bedroom 3': '睡房 3',
  'BR 3': '睡房 3',
  'Bedroom 1 (Loft)': '睡房 1（高架床）',
  'BR 1 (Loft)': '睡房 1（高架床）',
  Kitchen: '廚房',
  Bathroom: '浴室',
  'Bedroom 2': '睡房 2',
  'BR 2': '睡房 2',
  'Living to Display': '客廳望飾櫃',
};

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPreset> = {
  dollhouse: {
    id: 'dollhouse',
    label: '全景模型',
    position: new THREE.Vector3(3.8, 7.8, 7.6),
    target: new THREE.Vector3(0.0, 0.7, 0.2),
    walkPosMm: { x: 1100, y: 3345 },
    walkYawRad: -Math.PI * 0.35,
  },
  top: {
    id: 'top',
    label: '俯視平面',
    position: new THREE.Vector3(0.0, 9.6, 0.25),
    target: new THREE.Vector3(0.0, 0.0, 0.25),
    walkPosMm: { x: 3500, y: 1500 },
    walkYawRad: 0,
  },
  entrance: {
    id: 'entrance',
    label: '玄關／入口',
    position: planToWorld(700, 3150, 1650),
    target: planToWorld(2600, 1100, 1200),
    walkPosMm: { x: 850, y: 3150 },
    walkYawRad: -Math.PI * 0.38,
  },
  living: {
    id: 'living',
    label: '客／飯廳',
    position: planToWorld(3150, 950, 1650),
    target: planToWorld(3250, 2550, 1000),
    walkPosMm: { x: 3250, y: 1550 },
    walkYawRad: Math.PI,
  },
  bedroom3: {
    id: 'bedroom3',
    label: '睡房 3',
    position: planToWorld(3800, 1750, 1750),
    target: planToWorld(5200, 1100, 1150),
    walkPosMm: { x: 5250, y: 1850 },
    walkYawRad: -Math.PI * 0.35,
  },
  bedroom1: {
    id: 'bedroom1',
    label: '睡房 1（高架床）',
    position: planToWorld(4300, 2800, 1750),
    target: planToWorld(4550, 4250, 1100),
    walkPosMm: { x: 4250, y: 3350 },
    walkYawRad: Math.PI,
  },
  bedroom2: {
    id: 'bedroom2',
    label: '睡房 2',
    position: planToWorld(4500, 2600, 1650),
    target: planToWorld(5950, 3450, 800),
    walkPosMm: { x: 5150, y: 3150 },
    walkYawRad: -Math.PI * 0.6,
  },
  kitchen: {
    id: 'kitchen',
    label: '廚房',
    position: planToWorld(1060, 4150, 1650),
    target: planToWorld(1200, 5850, 1000),
    walkPosMm: { x: 1060, y: 4450 },
    walkYawRad: Math.PI,
  },
  bathroom: {
    id: 'bathroom',
    label: '浴室',
    position: planToWorld(1700, 3260, 1650),
    target: planToWorld(3050, 4150, 1050),
    walkPosMm: { x: 2250, y: 3260 },
    walkYawRad: -Math.PI * 0.65,
  },
};

export function getCameraPresets(planId: PlanId): Record<CameraPresetId, CameraPreset> {
  if (planId === 'planA' || planId === 'planC') return CAMERA_PRESETS;
  return {
    ...CAMERA_PRESETS,
    living: {
      id: 'living',
      label: '客／飯廳',
      position: planToWorld(3050, 950, 1650),
      target: planToWorld(3050, 2550, 1050),
      walkPosMm: { x: 2950, y: 1450 },
      walkYawRad: Math.PI,
    },
    bedroom3: {
      id: 'bedroom3',
      label: '睡房 3',
      position: planToWorld(4250, 1550, 1650),
      target: planToWorld(5650, 1150, 800),
      walkPosMm: { x: 4900, y: 1480 },
      walkYawRad: -Math.PI * 0.35,
    },
    bedroom1: {
      id: 'bedroom1',
      label: '睡房 1（高架床）',
      position: planToWorld(4650, 2850, 1750),
      target: planToWorld(4100, 4050, 1100),
      walkPosMm: { x: 4650, y: 3500 },
      walkYawRad: Math.PI * 0.68,
    },
    bedroom2: {
      id: 'bedroom2',
      label: '睡房 2',
      position: planToWorld(4650, 2600, 1650),
      target: planToWorld(5850, 3550, 800),
      walkPosMm: { x: 5280, y: 2620 },
      walkYawRad: -Math.PI * 0.65,
    },
  };
}

const SHOWCASE_DEFAULT_ANGLES: Record<
  PlanId,
  Array<{ id: string; label: string; posMm: [number, number, number]; lookMm: [number, number, number]; fov: number }>
> = {
  planC: [
    { id: 'living', label: '客／飯廳', posMm: [1120, 1260, 1480], lookMm: [3650, 1750, 1120], fov: 80 },
    { id: 'entrance', label: '玄關／入口', posMm: [1100, 3480, 1480], lookMm: [1050, 1550, 1280], fov: 82 },
    { id: 'bedroom3', label: '睡房 3', posMm: [5450, 2080, 1520], lookMm: [5950, 650, 1020], fov: 84 },
    { id: 'bedroom1', label: '睡房 1（高架床）', posMm: [4420, 3280, 1300], lookMm: [4280, 4320, 1010], fov: 72 },
    { id: 'kitchen', label: '廚房', posMm: [1060, 4180, 1540], lookMm: [1160, 5880, 1020], fov: 80 },
    { id: 'bathroom', label: '浴室', posMm: [2140, 3680, 1480], lookMm: [2980, 4040, 1060], fov: 80 },
    { id: 'bedroom2', label: '睡房 2', posMm: [5980, 4600, 1520], lookMm: [5820, 2650, 980], fov: 86 },
    { id: 'living-to-display', label: '客廳望飾櫃', posMm: [4760, 1520, 1460], lookMm: [620, 1120, 1260], fov: 72 },
  ],
  planA: [
    { id: 'living', label: '客／飯廳', posMm: [1120, 1260, 1480], lookMm: [3650, 1750, 1120], fov: 80 },
    { id: 'entrance', label: '玄關／入口', posMm: [1100, 3480, 1480], lookMm: [1050, 1550, 1280], fov: 82 },
    { id: 'bedroom3', label: '睡房 3', posMm: [5450, 2080, 1520], lookMm: [5950, 650, 1020], fov: 84 },
    { id: 'bedroom1', label: '睡房 1（高架床）', posMm: [4420, 3280, 1300], lookMm: [4280, 4320, 1010], fov: 72 },
    { id: 'kitchen', label: '廚房', posMm: [1060, 4180, 1540], lookMm: [1160, 5880, 1020], fov: 80 },
    { id: 'bathroom', label: '浴室', posMm: [2140, 3680, 1480], lookMm: [2980, 4040, 1060], fov: 80 },
    { id: 'bedroom2', label: '睡房 2', posMm: [5980, 4600, 1520], lookMm: [5820, 2650, 980], fov: 86 },
    { id: 'living-to-display', label: '客廳望飾櫃', posMm: [4760, 1520, 1460], lookMm: [620, 1120, 1260], fov: 72 },
  ],
  planB: [
    { id: 'living', label: '客／飯廳', posMm: [1120, 1260, 1480], lookMm: [3650, 1750, 1120], fov: 80 },
    { id: 'entrance', label: '玄關／入口', posMm: [1100, 3480, 1480], lookMm: [1050, 1550, 1280], fov: 82 },
    { id: 'bedroom3', label: '睡房 3', posMm: [5120, 1920, 1520], lookMm: [5950, 650, 1020], fov: 82 },
    { id: 'bedroom1', label: '睡房 1（高架床）', posMm: [4420, 3280, 1300], lookMm: [4280, 4320, 1010], fov: 72 },
    { id: 'kitchen', label: '廚房', posMm: [1060, 4180, 1540], lookMm: [1160, 5880, 1020], fov: 80 },
    { id: 'bathroom', label: '浴室', posMm: [2140, 3680, 1480], lookMm: [2980, 4040, 1060], fov: 80 },
    { id: 'bedroom2', label: '睡房 2', posMm: [5980, 4600, 1520], lookMm: [5820, 2650, 980], fov: 86 },
    { id: 'living-to-display', label: '客廳望飾櫃', posMm: [4760, 1520, 1460], lookMm: [620, 1120, 1260], fov: 72 },
  ],
};

export function getDefaultCameraAngles(planId: PlanId): SavedCameraAngle[] {
  const presets = getCameraPresets(planId);
  const overviews: SavedCameraAngle[] = (['dollhouse', 'top'] as CameraPresetId[]).map((id) => {
    const p = presets[id];
    const posPlan = worldToPlan(p.position);
    const lookPlan = worldToPlan(p.target);
    return {
      id: p.id,
      label: p.label,
      posMm: [Math.round(posPlan.xMm), Math.round(posPlan.yMm), Math.round(posPlan.zMm)],
      lookMm: [Math.round(lookPlan.xMm), Math.round(lookPlan.yMm), Math.round(lookPlan.zMm)],
      fov: 52,
      walkPosMm: { x: p.walkPosMm.x, y: p.walkPosMm.y },
      walkYawRad: p.walkYawRad,
      walkPitchRad: -0.05,
      isOverview: true,
      includeInRender: false,
    };
  });

  const showcases: SavedCameraAngle[] = SHOWCASE_DEFAULT_ANGLES[planId].map((s) => ({
    id: s.id,
    label: s.label,
    posMm: s.posMm,
    lookMm: s.lookMm,
    fov: s.fov,
    ...deriveWalkFromPosLook(s.posMm, s.lookMm),
    isOverview: false,
    includeInRender: true,
  }));

  return [...overviews, ...showcases];
}

export function syncCameraAnglesToDevServer(planId: PlanId, angles: SavedCameraAngle[]): void {
  if (!import.meta.env.DEV || typeof window === 'undefined') return;
  try {
    void fetch('/__camera-angles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        planId,
        angles,
        updatedAt: new Date().toISOString(),
      }),
    }).catch(() => {
      // Ignore network errors (e.g. static preview or server restart)
    });
  } catch {
    // Ignore
  }
}

export function loadCameraAngles(planId: PlanId): SavedCameraAngle[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return getDefaultCameraAngles(planId);
    }
    const raw = window.localStorage.getItem(cameraStorageKey(planId));
    if (!raw) return getDefaultCameraAngles(planId);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isValidCameraAngle)) {
      return getDefaultCameraAngles(planId);
    }
    return parsed.map((angle) => ({
      ...angle,
      label: LEGACY_EN_TO_ZH_LABEL[angle.label] ?? angle.label,
    }));
  } catch {
    return getDefaultCameraAngles(planId);
  }
}

export function saveCameraAngles(planId: PlanId, angles: SavedCameraAngle[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(cameraStorageKey(planId), JSON.stringify(angles));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
  syncCameraAnglesToDevServer(planId, angles);
}

export function resetCameraAngles(planId: PlanId): SavedCameraAngle[] {
  const defaults = getDefaultCameraAngles(planId);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(cameraStorageKey(planId));
    }
  } catch {
    // Ignore
  }
  syncCameraAnglesToDevServer(planId, defaults);
  return defaults;
}

/**
 * Checks whether a 2D circle in plan coordinates (mm) collides with any solid wall
 * or any currently closed door.
 */
export function collidesWithFlat(
  xMm: number,
  yMm: number,
  radiusMm: number,
  doors: InteractiveDoorHandle[],
  planId: PlanId = 'planA'
): boolean {
  // Keep inside outer flat envelope
  if (xMm < 250 + radiusMm || xMm > 6465 - radiusMm || yMm < 250 + radiusMm || yMm > 6150 - radiusMm) {
    return true;
  }

  const wallBoxes = getPlanConfig(planId).wallBoxes;
  // Check full-height wall boxes (ignore lintels above eye height)
  for (const wb of wallBoxes) {
    if (wb.zBottom > 1800) continue;
    if (wb.zTop < 500) continue;
    const cx = Math.max(wb.x1, Math.min(xMm, wb.x2));
    const cy = Math.max(wb.y1, Math.min(yMm, wb.y2));
    const dx = xMm - cx;
    const dy = yMm - cy;
    if (dx * dx + dy * dy < radiusMm * radiusMm) {
      return true;
    }
  }

  // Check closed doors
  for (const d of doors) {
    if (d.isOpen) continue;
    const cx = Math.max(d.spec.x1, Math.min(xMm, d.spec.x2));
    const cy = Math.max(d.spec.y1, Math.min(yMm, d.spec.y2));
    const dx = xMm - cx;
    const dy = yMm - cy;
    if (dx * dx + dy * dy < radiusMm * radiusMm) {
      return true;
    }
  }

  return false;
}

export function getWalkEyeHeightMm(planId: PlanId, xMm: number, yMm: number): number {
  if (
    (planId === 'planA' || planId === 'planC') &&
    ((xMm >= 5160 && yMm <= 2165) || (xMm >= 6110 && yMm <= 2780))
  ) {
    return 1650 + 350;
  }
  return 1650;
}

/**
 * Slides a walkthrough movement vector against walls so the user glides smoothly along walls.
 */
export function moveWithCollision(
  curWorld: THREE.Vector3,
  deltaX: number,
  deltaZ: number,
  doors: InteractiveDoorHandle[],
  planId: PlanId = 'planA'
): THREE.Vector3 {
  const curPlan = worldToPlan(curWorld);
  const nextXmm = curPlan.xMm + deltaX * 1000;
  const nextYmm = curPlan.yMm + deltaZ * 1000;
  const rad = 220;

  let finalX = curPlan.xMm;
  let finalY = curPlan.yMm;

  if (!collidesWithFlat(nextXmm, curPlan.yMm, rad, doors, planId)) {
    finalX = nextXmm;
  }
  if (!collidesWithFlat(finalX, nextYmm, rad, doors, planId)) {
    finalY = nextYmm;
  }

  const out = planToWorld(finalX, finalY, getWalkEyeHeightMm(planId, finalX, finalY));
  return out;
}
