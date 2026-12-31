import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { FLAT_METADATA } from '../data/flat15';
import type { PlanId } from '../data/plans';
import type { BuiltFlatScene } from './buildFlatScene';
import type { SavedCameraAngle } from './controls';

export interface BlenderCamerasPayload {
  planId: PlanId;
  exportedAt: string;
  timeOfDay: number;
  boundsMm: typeof FLAT_METADATA.boundsMm;
  clearCeilingMm: number;
  angles: SavedCameraAngle[];
}

export interface DevServerExportResult {
  savedToDisk: boolean;
  glbPath?: string;
  camerasPath?: string;
}

/**
 * Exports the active flat scene as a clean binary glTF (.glb) at 1:1 scale (1 unit = 1 meter).
 * Forces the ceiling on, hides dimension callouts, sprites, lines, and synthetic Three.js lights
 * so Blender Cycles imports clean geometry with semantic `mat_*` material names.
 */
export async function exportBuiltFlatToGlb(built: BuiltFlatScene): Promise<ArrayBuffer> {
  const savedVisibility = new Map<THREE.Object3D, boolean>();
  const hideTemporarily = (obj: THREE.Object3D) => {
    if (!savedVisibility.has(obj)) {
      savedVisibility.set(obj, obj.visible);
    }
    obj.visible = false;
  };
  const showTemporarily = (obj: THREE.Object3D) => {
    if (!savedVisibility.has(obj)) {
      savedVisibility.set(obj, obj.visible);
    }
    obj.visible = true;
  };

  showTemporarily(built.ceilingGroup);
  if (built.exteriorGroup.visible) {
    showTemporarily(built.exteriorUpperSwGroup);
    hideTemporarily(built.fallbackGround);
  }
  hideTemporarily(built.dimensionsGroup);
  hideTemporarily(built.sunVisualGroup);
  for (const mirror of built.planarMirrors) {
    hideTemporarily(mirror);
  }

  built.root.traverse((obj) => {
    if (obj instanceof THREE.Light || obj instanceof THREE.Sprite || obj instanceof THREE.Line) {
      hideTemporarily(obj);
    }
  });

  built.root.updateMatrixWorld(true);

  try {
    const exporter = new GLTFExporter();
    const result = await new Promise<ArrayBuffer>((resolve, reject) => {
      exporter.parse(
        built.root,
        (output) => {
          if (output instanceof ArrayBuffer) {
            resolve(output);
          } else {
            const jsonText = JSON.stringify(output);
            resolve(new TextEncoder().encode(jsonText).buffer);
          }
        },
        (error) => reject(error),
        {
          binary: true,
          onlyVisible: true,
        }
      );
    });
    return result;
  } finally {
    for (const [obj, wasVisible] of savedVisibility.entries()) {
      obj.visible = wasVisible;
    }
    built.root.updateMatrixWorld(true);
  }
}

export function buildBlenderCamerasPayload(
  planId: PlanId,
  angles: SavedCameraAngle[],
  timeOfDay: number
): BlenderCamerasPayload {
  return {
    planId,
    exportedAt: new Date().toISOString(),
    timeOfDay,
    boundsMm: FLAT_METADATA.boundsMm,
    clearCeilingMm: FLAT_METADATA.clearCeilingMm,
    angles,
  };
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function syncExportToDevServer(
  planId: PlanId,
  glbBuffer: ArrayBuffer,
  camerasPayload: BlenderCamerasPayload
): Promise<DevServerExportResult> {
  try {
    const [glbRes, camRes] = await Promise.all([
      fetch(`/__export-glb?plan=${encodeURIComponent(planId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: glbBuffer,
      }),
      fetch(`/__export-cameras?plan=${encodeURIComponent(planId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(camerasPayload, null, 2),
      }),
    ]);

    if (!glbRes.ok || !camRes.ok) {
      return { savedToDisk: false };
    }

    const glbJson = (await glbRes.json()) as { ok?: boolean; path?: string };
    const camJson = (await camRes.json()) as { ok?: boolean; path?: string };
    if (!glbJson.ok || !camJson.ok) {
      return { savedToDisk: false };
    }

    return {
      savedToDisk: true,
      glbPath: glbJson.path,
      camerasPath: camJson.path,
    };
  } catch {
    return { savedToDisk: false };
  }
}
