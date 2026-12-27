import {
  BLENDER_RENDERS_BY_PLAN,
  type BlenderRenderItem,
} from 'virtual:blender-renders';
import type { PlanId } from './plans';

export type { BlenderRenderItem };

const NORMALIZED_BASE_URL = (import.meta.env.BASE_URL || './').replace(/\/?$/, '/');

function slugifyId(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'view'
  );
}

export function getBlenderRenders(planId: PlanId): BlenderRenderItem[] {
  return BLENDER_RENDERS_BY_PLAN[planId] ?? [];
}

export function getAllBlenderRenderCounts(): Record<PlanId, number> {
  return {
    planA: BLENDER_RENDERS_BY_PLAN.planA?.length ?? 0,
    planB: BLENDER_RENDERS_BY_PLAN.planB?.length ?? 0,
    planC: BLENDER_RENDERS_BY_PLAN.planC?.length ?? 0,
  };
}

export function getTotalBlenderRenderCount(): number {
  const counts = getAllBlenderRenderCounts();
  return counts.planA + counts.planB + counts.planC;
}

export function getDefaultRenderPlan(preferredPlan: PlanId): PlanId {
  if (getBlenderRenders(preferredPlan).length > 0) {
    return preferredPlan;
  }
  const fallbackOrder: PlanId[] = ['planC', 'planA', 'planB'];
  for (const pid of fallbackOrder) {
    if (getBlenderRenders(pid).length > 0) {
      return pid;
    }
  }
  return preferredPlan;
}

export function getBlenderRenderUrl(item: BlenderRenderItem): string {
  return `${NORMALIZED_BASE_URL}${item.relativePath}`;
}

export function findBlenderRenderForAngle(
  planId: PlanId,
  angleId: string
): BlenderRenderItem | undefined {
  const list = getBlenderRenders(planId);
  const exact = list.find((item) => item.id === angleId);
  if (exact) return exact;
  const slug = slugifyId(angleId);
  return list.find((item) => slugifyId(item.id) === slug);
}

export function formatFileSizeMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
