/// <reference types="vite/client" />

declare module 'virtual:blender-renders' {
  export type BlenderRenderPlanId = 'planA' | 'planB' | 'planC';

  export interface BlenderRenderItem {
    id: string;
    planId: BlenderRenderPlanId;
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

  export const BLENDER_RENDERS_BY_PLAN: Record<BlenderRenderPlanId, BlenderRenderItem[]>;
}
