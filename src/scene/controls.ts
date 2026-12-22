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

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPreset> = {
  dollhouse: {
    id: 'dollhouse',
    label: 'Dollhouse',
    position: new THREE.Vector3(3.8, 7.8, 7.6),
    target: new THREE.Vector3(0.0, 0.7, 0.2),
    walkPosMm: { x: 1100, y: 3345 },
    walkYawRad: -Math.PI * 0.35,
  },
  top: {
    id: 'top',
    label: 'Top-Down',
    position: new THREE.Vector3(0.0, 9.6, 0.25),
    target: new THREE.Vector3(0.0, 0.0, 0.25),
    walkPosMm: { x: 3500, y: 1500 },
    walkYawRad: 0,
  },
  entrance: {
    id: 'entrance',
    label: 'Entrance',
    position: planToWorld(700, 3150, 1650),
    target: planToWorld(2600, 1100, 1200),
    walkPosMm: { x: 850, y: 3150 },
    walkYawRad: -Math.PI * 0.38,
  },
  living: {
    id: 'living',
    label: 'Living / TV',
    position: planToWorld(3150, 950, 1650),
    target: planToWorld(3250, 2550, 1000),
    walkPosMm: { x: 3250, y: 1550 },
    walkYawRad: Math.PI,
  },
  bedroom3: {
    id: 'bedroom3',
    label: 'BR 3',
    position: planToWorld(3800, 1750, 1750),
    target: planToWorld(5200, 1100, 1150),
    walkPosMm: { x: 5250, y: 1850 },
    walkYawRad: -Math.PI * 0.35,
  },
  bedroom1: {
    id: 'bedroom1',
    label: 'BR 1 (Loft)',
    position: planToWorld(4300, 2800, 1750),
    target: planToWorld(4550, 4250, 1100),
    walkPosMm: { x: 4250, y: 3350 },
    walkYawRad: Math.PI,
  },
  bedroom2: {
    id: 'bedroom2',
    label: 'BR 2',
    position: planToWorld(4500, 2600, 1650),
    target: planToWorld(5950, 3450, 800),
    walkPosMm: { x: 5150, y: 3150 },
    walkYawRad: -Math.PI * 0.6,
  },
  kitchen: {
    id: 'kitchen',
    label: 'Kitchen',
    position: planToWorld(1060, 4150, 1650),
    target: planToWorld(1200, 5850, 1000),
    walkPosMm: { x: 1060, y: 4450 },
    walkYawRad: Math.PI,
  },
  bathroom: {
    id: 'bathroom',
    label: 'Bathroom',
    position: planToWorld(1700, 3260, 1650),
    target: planToWorld(3050, 4150, 1050),
    walkPosMm: { x: 2250, y: 3260 },
    walkYawRad: -Math.PI * 0.65,
  },
};

export function getCameraPresets(planId: PlanId): Record<CameraPresetId, CameraPreset> {
  if (planId === 'planA') return CAMERA_PRESETS;
  return {
    ...CAMERA_PRESETS,
    living: {
      id: 'living',
      label: 'Living / TV',
      position: planToWorld(3050, 950, 1650),
      target: planToWorld(3050, 2550, 1050),
      walkPosMm: { x: 2950, y: 1450 },
      walkYawRad: Math.PI,
    },
    bedroom3: {
      id: 'bedroom3',
      label: 'BR 3',
      position: planToWorld(4250, 1550, 1650),
      target: planToWorld(5650, 1150, 800),
      walkPosMm: { x: 4900, y: 1480 },
      walkYawRad: -Math.PI * 0.35,
    },
    bedroom1: {
      id: 'bedroom1',
      label: 'BR 1 (Loft)',
      position: planToWorld(4650, 2850, 1750),
      target: planToWorld(4100, 4050, 1100),
      walkPosMm: { x: 4650, y: 3500 },
      walkYawRad: Math.PI * 0.68,
    },
    bedroom2: {
      id: 'bedroom2',
      label: 'BR 2',
      position: planToWorld(4650, 2600, 1650),
      target: planToWorld(5850, 3550, 800),
      walkPosMm: { x: 5280, y: 2620 },
      walkYawRad: -Math.PI * 0.65,
    },
  };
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
    planId === 'planA' &&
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
